import type { RentalStoreListing } from "@/lib/catalog/types";
import { Icon } from "./icon";
import { MediaCard } from "./media-card";
import styles from "./rental-store-card.module.css";

export function RentalStoreCard({ store }: { store: RentalStoreListing }) {
  return (
    <MediaCard title={store.name} image={store.image} href={`/toko/${store.id}`}
      sizes="(max-width: 540px) 88vw, (max-width: 950px) 45vw, 335px">
      {store.location && <span className={styles.location}><Icon name="pin" size={15} /> {store.location}</span>}
      <span className={styles.footer}>
        <span>{store.itemCount} barang sewaan</span>
        <span className={styles.action}>Lihat toko <Icon name="arrow" size={16} /></span>
      </span>
    </MediaCard>
  );
}
