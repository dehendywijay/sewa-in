"use client";

import Image from "next/image";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { CarouselControls } from "@/components/ui/carousel-controls";
import { CarouselDots } from "@/components/ui/carousel-dots";
import type { CatalogBanner } from "@/lib/catalog/types";
import styles from "./home.module.css";

export function Hero({ banners, onExplore }: { banners: readonly CatalogBanner[]; onExplore: () => void }) {
  const [index, setIndex] = useState(0);
  const selected = index < banners.length ? index : 0;
  const banner = banners[selected];

  function move(amount: number) {
    setIndex((selected + amount + banners.length) % banners.length);
  }

  return (
    <section className={`${styles.hero} ${selected === 0 ? styles.heroFirst : ""}`} aria-label="Sorotan Sewa-in">
      <div className={styles.heroMedia} key={banner.image}>
        <Image src={banner.image} alt="" fill sizes="(max-width: 680px) 100vw, 80vw" preload={selected === 0} />
      </div>
      <div className={`site-shell ${styles.heroInner}`}>
        <div className={styles.heroCopy}>
          <p className={styles.heroLabel}>Marketplace sewa barang</p>
          <h1 aria-live="polite">{banner.title}</h1>
          <p className={styles.heroDescription}>{banner.description}</p>
          {banner.storeId ? (
            <ButtonLink variant="secondary" href={`/toko/${banner.storeId}`}>Lihat toko <Icon name="arrow" size={19} /></ButtonLink>
          ) : (
            <Button variant="secondary" onClick={onExplore}>Jelajahi toko <Icon name="arrow" size={19} /></Button>
          )}
        </div>
      </div>
      {banners.length > 1 && <>
        <CarouselControls label="Banner" variant="glass" onPrevious={() => move(-1)} onNext={() => move(1)} />
        <CarouselDots className={styles.heroDots} label="Pilih banner" slides={banners.map(({ title }) => title)} selected={selected} onChange={setIndex} />
      </>}
    </section>
  );
}
