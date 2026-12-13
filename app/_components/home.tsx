"use client";

import { Button } from "@/components/ui/button";
import { FilterPills } from "@/components/ui/filter-pills";
import { Icon } from "@/components/ui/icon";
import { MediaCard } from "@/components/ui/media-card";
import { SectionPanel } from "@/components/ui/section-panel";
import { categories, type CatalogBanner, type PopularSearch, type RentalItem } from "@/lib/catalog/types";
import { useCatalog } from "./catalog-frame";
import { Hero } from "./hero";
import { RentalCarousel } from "./rental-carousel";
import styles from "./home.module.css";

export function Home({ rentals, banners, popularSearches }: {
  rentals: readonly RentalItem[];
  banners: readonly CatalogBanner[];
  popularSearches: readonly PopularSearch[];
}) {
  const { query, category, setCategory, showCatalog, clearSearch } = useCatalog();

  const searchTerms = query.toLocaleLowerCase("id-ID").split(/\s+/).filter(Boolean);
  const items = rentals.filter((item) => {
    const searchable = `${item.name} ${item.category} ${item.location} ${item.keywords ?? ""}`.toLocaleLowerCase("id-ID");
    return (category === "Semua" || item.category === category) && searchTerms.every((word) => searchable.includes(word));
  });

  return (
    <main id="konten" tabIndex={-1}>
      <Hero banners={banners} onExplore={showCatalog} />
      <div className={`site-shell ${styles.sections}`}>
        <SectionPanel id="populer" title="Pencarian paling banyak dicari nih!">
          <div className={styles.popularGrid}>
            {popularSearches.map(({ title, image }) => (
              <MediaCard key={title} title={title} image={image} variant="category"
                sizes="(max-width: 520px) 85vw, (max-width: 760px) 42vw, (max-width: 1550px) 29vw, 440px"
                onSelect={() => showCatalog("Semua", title)} />
            ))}
          </div>
        </SectionPanel>
        <SectionPanel id="promo" title="Promo kamu untuk user baru!">
          <FilterPills label="Kategori promo" options={categories} selected={category} onChange={setCategory} />
          <div aria-live="polite" className={query ? styles.searchSummary : "sr-only"}>
            {query ? (
              <><span>{items.length} hasil untuk “{query}”</span><button type="button" onClick={clearSearch}>Hapus pencarian <Icon name="close" size={15} /></button></>
            ) : `${items.length} barang dalam kategori ${category}`}
          </div>
          {items.length ? (
            <RentalCarousel key={`${category}:${query}`} items={items} />
          ) : (
            <div className={styles.emptyState}>
              <Icon name="search" size={32} />
              <h3>Barang belum ditemukan</h3>
              <p>Coba kata kunci atau kategori lain.</p>
              <Button variant="outline" onClick={() => showCatalog("Semua")}>Tampilkan semua barang</Button>
            </div>
          )}
        </SectionPanel>
      </div>
    </main>
  );
}
