"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { CarouselControls } from "@/components/ui/carousel-controls";
import { CarouselDots } from "@/components/ui/carousel-dots";
import type { CatalogBanner, Category } from "@/lib/catalog/types";
import styles from "./home.module.css";

export function Hero({ banners, onExplore }: { banners: readonly CatalogBanner[]; onExplore: (category: Category) => void }) {
  const [index, setIndex] = useState(0);
  const banner = banners[index];

  function move(amount: number) {
    setIndex((current) => (current + amount + banners.length) % banners.length);
  }

  return (
    <section className={`${styles.hero} ${index === 0 ? styles.heroFirst : ""}`} aria-label="Sorotan Sewa-in">
      <div className={styles.heroMedia} key={banner.image}>
        <Image src={banner.image} alt="" fill sizes="(max-width: 680px) 100vw, 80vw" preload={index === 0} />
      </div>
      <div className={`site-shell ${styles.heroInner}`}>
        <div className={styles.heroCopy}>
          <p className={styles.heroLabel}>Marketplace sewa barang</p>
          <h1 aria-live="polite">{banner.title}</h1>
          <p className={styles.heroDescription}>{banner.description}</p>
          <Button variant="secondary" onClick={() => onExplore(banner.category)}>Jelajahi barang <Icon name="arrow" size={19} /></Button>
        </div>
      </div>
      {banners.length > 1 && <>
        <CarouselControls label="Banner" variant="glass" onPrevious={() => move(-1)} onNext={() => move(1)} />
        <CarouselDots className={styles.heroDots} label="Pilih banner" slides={banners.map(({ title }) => title)} selected={index} onChange={setIndex} />
      </>}
    </section>
  );
}
