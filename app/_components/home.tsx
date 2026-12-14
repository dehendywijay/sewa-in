"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FilterPills } from "@/components/ui/filter-pills";
import { Icon } from "@/components/ui/icon";
import { RentalStoreCard } from "@/components/ui/rental-store-card";
import { SectionPanel } from "@/components/ui/section-panel";
import { apiMessage, requestApi } from "@/lib/api-client";
import { categories, type CatalogBanner, type Category, type RentalStoreListing } from "@/lib/catalog/types";
import { useCatalog } from "./catalog-frame";
import { Hero } from "./hero";
import styles from "./home.module.css";

export function Home({ initialStores, banners }: {
  initialStores: RentalStoreListing[];
  banners: readonly CatalogBanner[];
}) {
  const { query, category, setCategory, showCatalog, clearSearch } = useCatalog();
  const searchUrl = query || category !== "Semua"
    ? `/api/toko?${new URLSearchParams({ q: query, category })}`
    : null;

  return (
    <main id="konten" tabIndex={-1}>
      <Hero banners={banners} onExplore={() => showCatalog("Semua")} />
      <div className={`site-shell ${styles.sections}`}>
        <SectionPanel id="promo" title="Katalog toko">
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
  const [result, setResult] = useState<{ stores: RentalStoreListing[] } | { error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    requestApi<{ stores: RentalStoreListing[] }>(url, "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult(data); })
      .catch((error) => { if (!controller.signal.aborted) setResult({ error: apiMessage(error) }); });
    return () => controller.abort();
  }, [url, attempt]);

  if (url && !result) return <p className={styles.emptyState} role="status">Mencari toko…</p>;
  if (url && result && "error" in result) {
    return (
      <div className={styles.emptyState}>
        <p role="alert">{result.error}</p>
        <Button variant="outline" onClick={() => { setResult(null); setAttempt((count) => count + 1); }}>Coba lagi</Button>
      </div>
    );
  }

  const stores = result && "stores" in result ? result.stores : initialStores;
  return (
    <>
      <div aria-live="polite" className={query ? styles.searchSummary : "sr-only"}>
        {query ? (
          <><span>{stores.length} toko untuk “{query}”</span><button type="button" onClick={onClearSearch}>Hapus pencarian <Icon name="close" size={15} /></button></>
        ) : category === "Semua" ? `${stores.length} toko rental` : `${stores.length} toko dengan barang kategori ${category}`}
      </div>
      {stores.length ? (
        <ul className={styles.storeGrid}>
          {stores.map((store) => <li key={store.id}><RentalStoreCard store={store} /></li>)}
        </ul>
      ) : (
        <div className={styles.emptyState}>
          <Icon name="search" size={32} />
          <h3>{url ? "Toko belum ditemukan" : "Belum ada toko dengan barang aktif"}</h3>
          {url && <><p>Coba kata kunci atau kategori lain.</p><Button variant="outline" onClick={onReset}>Tampilkan semua toko</Button></>}
        </div>
      )}
    </>
  );
}
