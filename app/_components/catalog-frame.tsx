"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SiteFooter } from "@/components/ui/site-footer";
import { SiteHeader } from "@/components/ui/site-header";
import { categories, type Category, type HelpTopic, type RentalItem } from "@/lib/catalog/types";
import { CatalogDialog, type DialogContent } from "./catalog-dialog";

type CatalogState = {
  query: string;
  category: Category;
  setCategory: (category: Category) => void;
  showCatalog: (category: Category, query?: string) => void;
  clearSearch: () => void;
  addToBasket: (item: RentalItem) => void;
};

const CatalogContext = createContext<CatalogState | null>(null);

export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("Catalog components must be rendered inside CatalogFrame.");
  return catalog;
}

export function CatalogFrame({ children, helpTopics }: { children: ReactNode; helpTopics: readonly HelpTopic[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchValue, setSearchValue] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("Semua");
  const [dialog, setDialog] = useState<DialogContent | null>(null);
  const [basket, setBasket] = useState<RentalItem[]>([]);

  function showCatalog(nextCategory: Category, nextQuery = "") {
    setCategory(nextCategory);
    setQuery(nextQuery);
    setSearchValue(nextQuery);

    if (pathname === "/") document.getElementById("promo")?.scrollIntoView({ block: "start" });
    else router.push("/#promo");
  }

  function clearSearch() {
    setQuery("");
    setSearchValue("");
  }

  function addToBasket(item: RentalItem) {
    setBasket((current) => current.some(({ id }) => id === item.id) ? current : [...current, item]);
    setDialog({ type: "basket" });
  }

  function showHelp(title: string) {
    const topic = helpTopics.find((item) => item.title === title);
    setDialog({ type: "help", title, description: topic?.description ?? `Informasi ${title} akan tersedia saat layanan sewa dibuka.` });
  }

  return (
    <CatalogContext.Provider value={{ query, category, setCategory, showCatalog, clearSearch, addToBasket }}>
      <a className="skip-link" href="#konten">Lewati ke konten</a>
      <SiteHeader searchValue={searchValue} onSearchChange={setSearchValue}
        onSearch={(value) => showCatalog("Semua", value)} basketCount={basket.length}
        onBasket={() => setDialog({ type: "basket" })} />
      {children}
      <SiteFooter productLinks={categories.slice(1)} helpLinks={helpTopics.map(({ title }) => title)}
        onProductSelect={showCatalog} onHelpSelect={showHelp} />
      {dialog && (
        <CatalogDialog content={dialog} basket={basket} onClose={() => setDialog(null)}
          onRemove={(id) => setBasket((current) => current.filter((item) => item.id !== id))} />
      )}
    </CatalogContext.Provider>
  );
}
