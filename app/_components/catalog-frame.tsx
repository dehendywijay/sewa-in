"use client";

import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from "react";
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
  hasRentalStore: boolean;
  sessionPending: boolean;
  sessionError: string;
  retrySession: () => void;
  basketPending: boolean;
  addToBasket: (itemId: string) => Promise<void>;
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
  const [hasRentalStore, setHasRentalStore] = useState(false);
  const [sessionPending, setSessionPending] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [basketError, setBasketError] = useState("");
  const [basketPending, setBasketPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    requestApi<{ user: Account | null; hasRentalStore: boolean }>("/api/auth/session", "GET", undefined, controller.signal).then(({ user: account, hasRentalStore }) => {
      if (controller.signal.aborted) return;
      setSessionPending(false);
      setUser(account);
      setHasRentalStore(hasRentalStore);
      if (!account) return;
      setBasketPending(true);
      requestApi<{ items: RentalItem[] }>("/api/keranjang", "GET", undefined, controller.signal)
        .then(({ items }) => { if (!controller.signal.aborted) setBasket(items); })
        .catch((error) => { if (!controller.signal.aborted) setBasketError(apiMessage(error)); })
        .finally(() => { if (!controller.signal.aborted) setBasketPending(false); });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setSessionError(apiMessage(error));
        setSessionPending(false);
      }
    });
    return () => controller.abort();
  }, [sessionAttempt]);

  function retrySession() {
    setSessionError("");
    setSessionPending(true);
    setSessionAttempt((count) => count + 1);
  }

  function showCatalog(nextCategory: Category, nextQuery = "") {
    setCategory(nextCategory);
    setQuery(nextQuery.trim());
    setSearchValue(nextQuery);

    if (window.location.pathname === "/") document.getElementById("promo")?.scrollIntoView({ block: "start" });
    else router.push("/#promo");
  }

  function clearSearch() {
    setQuery("");
    setSearchValue("");
  }

  function refreshBasket() {
    return syncBasket("GET");
  }

  function addToBasket(itemId: string) {
    setDialog({ type: "basket", returnPath: `/barang/${itemId}/pembayaran` });
    return syncBasket("POST", itemId);
  }

  async function syncBasket(method: "GET" | "POST" | "DELETE", rentalItemId?: string) {
    if (!user || basketPending) return;
    setBasketPending(true);
    setBasketError("");
    try {
      const { items } = await requestApi<{ items: RentalItem[] }>("/api/keranjang", method, rentalItemId ? { rentalItemId } : undefined);
      setBasket(items);
    } catch (error) { setBasketError(apiMessage(error)); }
    finally { setBasketPending(false); }
  }

  async function signOut() {
    await requestApi("/api/auth/logout", "POST");
    setUser(null);
    setHasRentalStore(false);
    setBasket([]);
    setBasketError("");
    setDialog(null);
    window.location.replace("/");
  }

  function showHelp(title: string) {
    const topic = helpTopics.find((item) => item.title === title);
    setDialog({ type: "help", title, description: topic?.description ?? `Informasi ${title} akan tersedia saat layanan sewa dibuka.` });
  }

  return (
    <CatalogContext.Provider value={{ query, category, setCategory, showCatalog, clearSearch, user, hasRentalStore, sessionPending, sessionError, retrySession,
      basketPending, addToBasket, refreshBasket, signOut }}>
      <a className="skip-link" href="#konten">Lewati ke konten</a>
      <SiteHeader searchValue={searchValue} onSearchChange={setSearchValue}
        onSearch={(value) => showCatalog("Semua", value)} basketCount={basket.length} signedIn={Boolean(user)} checkingSession={sessionPending}
        onBrowse={() => showCatalog("Semua")}
        onBasket={() => setDialog({ type: "basket" })} />
      <Fragment key={user?.id ?? "guest"}>{children}</Fragment>
      <SiteFooter productLinks={categories.slice(1)} helpLinks={helpTopics.map(({ title }) => title)}
        onProductSelect={showCatalog} onHelpSelect={showHelp} />
      {dialog && (
        <CatalogDialog content={dialog} basket={basket} error={sessionError || basketError} signedIn={Boolean(user)}
          pending={sessionPending || basketPending} onClose={() => setDialog(null)}
          onRetry={sessionError ? retrySession : () => void refreshBasket()} onRemove={(id) => void syncBasket("DELETE", id)} />
      )}
    </CatalogContext.Provider>
  );
}
