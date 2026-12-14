import { rupiah } from "@/lib/catalog/format";
import type { RentalCardItem } from "@/lib/catalog/types";
import { Icon } from "./icon";
import { MediaCard } from "./media-card";
import styles from "./rental-card.module.css";

export function RentalCard({ item, sizes }: { item: RentalCardItem; sizes: string }) {
  return (
    <MediaCard title={item.name} image={item.image} href={`/barang/${item.id}`} sizes={sizes}>
      <span className={styles.location}><Icon name="pin" size={15} /> {item.location}</span>
      <span className={styles.price}>{rupiah.format(item.price)} <small>/ hari</small></span>
    </MediaCard>
  );
}
