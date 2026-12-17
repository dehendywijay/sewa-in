"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FilterPills } from "@/components/ui/filter-pills";
import { Icon } from "@/components/ui/icon";
import { RentalCard } from "@/components/ui/rental-card";
import { RentalStoreCard } from "@/components/ui/rental-store-card";
import { SectionPanel } from "@/components/ui/section-panel";
import { apiMessage, requestApi } from "@/lib/api-client";
import { categories, type CatalogBanner, type Category, type RentalCardItem, type RentalStoreListing } from "@/lib/catalog/types";
import { useCatalog } from "./catalog-frame";
import { Hero } from "./hero";
import styles from "./home.module.css";

type CatalogResult = { stores: RentalStoreListing[] } | { items: RentalCardItem[] };

export function Home({ initialStores, banners }: {
  initialStores: RentalStoreListing[];
  banners: readonly CatalogBanner[];
}) {
  const { query, category, setCategory, showCatalog, clearSearch } = useCatalog();
  const searchUrl = query
    ? `/api/barang?${new URLSearchParams({ q: query, category })}`
    : category !== "Semua" ? `/api/toko?${new URLSearchParams({ category })}` : null;

  return (
    <main id="konten" tabIndex={-1}>
      <Hero banners={banners} onExplore={() => showCatalog("Semua")} />
      <div className={`site-shell ${styles.sections}`}>
        <SectionPanel id="promo" title={query ? "Hasil pencarian barang" : "Katalog toko"}>
          <FilterPills label="Kategori barang" options={categories} selected={category} onChange={setCategory} />
          <CatalogResults key={searchUrl ?? "catalog"} initialStores={initialStores} url={searchUrl} query={query} category={category}
            onClearSearch={clearSearch} onReset={() => showCatalog("Semua")} />
        </SectionPanel>
      </div>
    </main>
  );
}

function CatalogResults({ initialStores, url, query, category, onClearSearch, onReset }: {
  initialStores: RentalStoreListing[];
  url: string | null;
  query: string;
  category: Category;
  onClearSearch: () => void;
  onReset: () => void;
}) {
  const [result, setResult] = useState<CatalogResult | { error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    requestApi<CatalogResult>(url, "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult(data); })
      .catch((error) => { if (!controller.signal.aborted) setResult({ error: apiMessage(error) }); });
    return () => controller.abort();
  }, [url, attempt]);

  if (url && !result) return <p className={styles.emptyState} role="status">{query ? "Mencari barang…" : "Memuat toko…"}</p>;
  if (result && "error" in result) {
    return (
      <div className={styles.emptyState}>
        <p role="alert">{result.error}</p>
        <Button variant="outline" onClick={() => { setResult(null); setAttempt((count) => count + 1); }}>Coba lagi</Button>
      </div>
    );
  }

  const matches = result ?? { stores: initialStores };
  const count = "items" in matches ? matches.items.length : matches.stores.length;
  return (
    <>
      <div aria-live="polite" className={query ? styles.searchSummary : "sr-only"}>
        {query ? (
          <><span>{count} barang untuk “{query}”</span><button type="button" onClick={onClearSearch}>Hapus pencarian <Icon name="close" size={15} /></button></>
        ) : category === "Semua" ? `${count} toko rental` : `${count} toko dengan barang kategori ${category}`}
      </div>
      {count ? (
        <ul className={styles.catalogGrid}>
          {"items" in matches
            ? matches.items.map((item) => (
              <li key={item.id}><RentalCard item={item} sizes="(max-width: 540px) 88vw, (max-width: 950px) 45vw, 335px" /></li>
            ))
            : matches.stores.map((store) => <li key={store.id}><RentalStoreCard store={store} /></li>)}
        </ul>
      ) : (
        <div className={styles.emptyState}>
          <Icon name="search" size={32} />
          <h3>{query ? "Barang tidak ditemukan" : url ? "Toko belum ditemukan" : "Belum ada toko dengan barang aktif"}</h3>
          {query ? <p>Coba nama barang atau kategori lain.</p>
            : url && <><p>Coba kategori lain.</p><Button variant="outline" onClick={onReset}>Tampilkan semua toko</Button></>}
        </div>
      )}
    </>
  );
}
