"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { SiteFooter } from "@/components/ui/site-footer";
import { SiteHeader } from "@/components/ui/site-header";
import { categories, type Category, type HelpTopic, type RentalItem } from "@/lib/catalog/types";
import { apiMessage, requestApi } from "@/lib/api-client";
import type { Account } from "@/lib/contracts";
import { CatalogDialog, type DialogContent } from "./catalog-dialog";

type CatalogState = {
  query: string;
  category: Category;
  setCategory: (category: Category) => void;
  showCatalog: (category: Category, query?: string) => void;
  clearSearch: () => void;
  user: Account | null;
  addToBasket: (item: RentalItem) => Promise<void>;
  refreshBasket: () => Promise<void>;
  signOut: () => Promise<void>;
};

const CatalogContext = createContext<CatalogState | null>(null);

export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("Catalog components must be rendered inside CatalogFrame.");
  return catalog;
}

export function CatalogFrame({ children, helpTopics }: { children: ReactNode; helpTopics: readonly HelpTopic[] }) {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("Semua");
  const [dialog, setDialog] = useState<DialogContent | null>(null);
  const [basket, setBasket] = useState<RentalItem[]>([]);
  const [user, setUser] = useState<Account | null>(null);
  const [basketError, setBasketError] = useState("");
  const [basketPending, setBasketPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    requestApi<{ user: Account | null }>("/api/auth/session", "GET", undefined, controller.signal).then(({ user: account }) => {
      setUser(account);
      if (account) return requestApi<{ items: RentalItem[] }>("/api/keranjang", "GET", undefined, controller.signal).then(({ items }) => setBasket(items));
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setBasketError(apiMessage(error));
    });
    return () => controller.abort();
  }, []);

  function showCatalog(nextCategory: Category, nextQuery = "") {
    setCategory(nextCategory);
    setQuery(nextQuery);
    setSearchValue(nextQuery);

    if (window.location.pathname === "/") document.getElementById("promo")?.scrollIntoView({ block: "start" });
    else router.push("/#promo");
  }

  function clearSearch() {
    setQuery("");
    setSearchValue("");
  }

  async function refreshBasket() {
    if (!user) return;
    const { items } = await requestApi<{ items: RentalItem[] }>("/api/keranjang");
    setBasket(items);
  }

  async function addToBasket(item: RentalItem) {
    setBasketError("");
    setDialog({ type: "basket" });
    if (!user) {
      setBasket((current) => current.some(({ id }) => id === item.id) ? current : [...current, item]);
      return;
    }
    await changeBasket("POST", item.id);
  }

  async function changeBasket(method: "POST" | "DELETE", rentalItemId: string) {
    if (!user) {
      setBasket((current) => current.filter(({ id }) => id !== rentalItemId));
      return;
    }
    setBasketPending(true);
    setBasketError("");
    try {
      const { items } = await requestApi<{ items: RentalItem[] }>("/api/keranjang", method, { rentalItemId });
      setBasket(items);
    } catch (error) { setBasketError(apiMessage(error)); }
    finally { setBasketPending(false); }
  }

  async function signOut() {
    await requestApi("/api/auth/logout", "POST");
    setUser(null);
    setBasket([]);
    router.replace("/");
  }

  function showHelp(title: string) {
    const topic = helpTopics.find((item) => item.title === title);
    setDialog({ type: "help", title, description: topic?.description ?? `Informasi ${title} akan tersedia saat layanan sewa dibuka.` });
  }

  return (
    <CatalogContext.Provider value={{ query, category, setCategory, showCatalog, clearSearch, user, addToBasket, refreshBasket, signOut }}>
      <a className="skip-link" href="#konten">Lewati ke konten</a>
      <SiteHeader searchValue={searchValue} onSearchChange={setSearchValue}
        onSearch={(value) => showCatalog("Semua", value)} basketCount={basket.length} signedIn={Boolean(user)}
        onBasket={() => setDialog({ type: "basket" })} />
      {children}
      <SiteFooter productLinks={categories.slice(1)} helpLinks={helpTopics.map(({ title }) => title)}
        onProductSelect={showCatalog} onHelpSelect={showHelp} />
      {dialog && (
        <CatalogDialog content={dialog} basket={basket} error={basketError} pending={basketPending} onClose={() => setDialog(null)}
          onRemove={(id) => void changeBasket("DELETE", id)} />
      )}
    </CatalogContext.Provider>
  );
}
