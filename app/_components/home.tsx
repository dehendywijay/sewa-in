"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FilterPills } from "@/components/ui/filter-pills";
import { Icon } from "@/components/ui/icon";
import { MediaCard } from "@/components/ui/media-card";
import { SectionPanel } from "@/components/ui/section-panel";
import { apiMessage, requestApi } from "@/lib/api-client";
import { categories, type CatalogBanner, type Category, type RentalItem } from "@/lib/catalog/types";
import { useCatalog } from "./catalog-frame";
import { Hero } from "./hero";
import { RentalCarousel } from "./rental-carousel";
import styles from "./home.module.css";

export function Home({ initialItems, banners, featuredItems }: {
  initialItems: RentalItem[];
  banners: readonly CatalogBanner[];
  featuredItems: readonly RentalItem[];
}) {
  const { query, category, setCategory, showCatalog, clearSearch } = useCatalog();
  const searchUrl = query || category !== "Semua"
    ? `/api/barang?${new URLSearchParams({ q: query, category })}`
    : null;

  return (
    <main id="konten" tabIndex={-1}>
      <Hero banners={banners} onExplore={showCatalog} />
      <div className={`site-shell ${styles.sections}`}>
        {featuredItems.length > 0 && (
          <SectionPanel id="populer" title="Pilihan barang">
            <div className={styles.popularGrid}>
              {featuredItems.map(({ id, name, image }) => (
                <MediaCard key={id} title={name} image={image} variant="category" href={`/barang/${id}`}
                  sizes="(max-width: 520px) 85vw, (max-width: 760px) 42vw, (max-width: 1550px) 29vw, 440px" />
              ))}
            </div>
          </SectionPanel>
        )}
        <SectionPanel id="promo" title="Katalog barang">
          <FilterPills label="Kategori barang" options={categories} selected={category} onChange={setCategory} />
          <CatalogResults key={searchUrl ?? "catalog"} initialItems={initialItems} url={searchUrl} query={query} category={category}
            onClearSearch={clearSearch} onReset={() => showCatalog("Semua")} />
        </SectionPanel>
      </div>
    </main>
  );
}

function CatalogResults({ initialItems, url, query, category, onClearSearch, onReset }: {
  initialItems: RentalItem[];
  url: string | null;
  query: string;
  category: Category;
  onClearSearch: () => void;
  onReset: () => void;
}) {
  const [result, setResult] = useState<{ items: RentalItem[] } | { error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    requestApi<{ items: RentalItem[] }>(url, "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult(data); })
      .catch((error) => { if (!controller.signal.aborted) setResult({ error: apiMessage(error) }); });
    return () => controller.abort();
  }, [url, attempt]);

  if (url && !result) return <p className={styles.emptyState} role="status">Memuat hasil katalog…</p>;
  if (url && result && "error" in result) {
    return (
      <div className={styles.emptyState}>
        <p role="alert">{result.error}</p>
        <Button variant="outline" onClick={() => { setResult(null); setAttempt((count) => count + 1); }}>Coba lagi</Button>
      </div>
    );
  }

  const items = result && "items" in result ? result.items : initialItems;
  return (
    <>
      <div aria-live="polite" className={query ? styles.searchSummary : "sr-only"}>
        {query ? (
          <><span>{items.length} hasil untuk “{query}”</span><button type="button" onClick={onClearSearch}>Hapus pencarian <Icon name="close" size={15} /></button></>
        ) : `${items.length} barang dalam kategori ${category}`}
      </div>
      {items.length ? <RentalCarousel items={items} /> : (
        <div className={styles.emptyState}>
          <Icon name="search" size={32} />
          <h3>{url ? "Barang belum ditemukan" : "Katalog belum berisi barang"}</h3>
          {url && <><p>Coba kata kunci atau kategori lain.</p><Button variant="outline" onClick={onReset}>Tampilkan semua barang</Button></>}
        </div>
      )}
    </>
  );
}
