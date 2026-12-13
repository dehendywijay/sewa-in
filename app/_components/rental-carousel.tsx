"use client";

import { useEffect, useRef, useState } from "react";
import { CarouselControls } from "@/components/ui/carousel-controls";
import { Icon } from "@/components/ui/icon";
import { MediaCard } from "@/components/ui/media-card";
import { rupiah } from "@/lib/catalog/format";
import type { RentalItem } from "@/lib/catalog/types";
import styles from "./home.module.css";

export function RentalCarousel({ items }: { items: RentalItem[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ previous: false, next: false });

  useEffect(() => {
    const element = track.current;
    if (!element) return;

    const updateEdges = () => {
      const previous = element.scrollLeft > 2;
      const next = element.scrollLeft + element.clientWidth < element.scrollWidth - 2;
      setEdges((old) => old.previous === previous && old.next === next ? old : { previous, next });
    };

    const observer = new ResizeObserver(updateEdges);
    observer.observe(element);
    element.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", updateEdges);
    };
  }, []);

  function move(direction: number) {
    const element = track.current;
    const first = element?.children[0];
    const second = element?.children[1];
    if (!element || !(first instanceof HTMLElement) || !(second instanceof HTMLElement)) return;
    element.scrollBy({ left: (second.offsetLeft - first.offsetLeft) * direction });
  }

  return (
    <div className={styles.rentalCarousel}>
      <div className={styles.rentalTrack} ref={track}>
        {items.map((item) => (
          <MediaCard key={item.id} title={item.name} image={item.image}
            sizes="(max-width: 680px) 72vw, (max-width: 1000px) 41vw, (max-width: 1550px) 22vw, 340px"
            href={`/barang/${item.id}`}>
            <span className={styles.location}><Icon name="pin" size={15} /> {item.location}</span>
            <span className={styles.price}>{rupiah.format(item.price)} <small>/ hari</small></span>
          </MediaCard>
        ))}
      </div>
      {(edges.previous || edges.next) && (
        <CarouselControls label="Produk" onPrevious={() => move(-1)} onNext={() => move(1)}
          previousDisabled={!edges.previous} nextDisabled={!edges.next} />
      )}
    </div>
  );
}
