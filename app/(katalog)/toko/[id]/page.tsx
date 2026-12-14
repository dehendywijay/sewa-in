import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CatalogNotice } from "@/app/_components/catalog-notice";
import { Icon } from "@/components/ui/icon";
import { RentalCard } from "@/components/ui/rental-card";
import { SectionPanel } from "@/components/ui/section-panel";
import { getRentalStore } from "@/lib/server/catalog";
import styles from "./store.module.css";

export async function generateMetadata({ params }: PageProps<"/toko/[id]">): Promise<Metadata> {
  const { id } = await params;
  await connection();
  const store = await getRentalStore(id).catch(() => null);
  return store ? { title: `${store.name} | Sewa-in`, description: store.description ?? undefined } : {};
}

export default async function StorePage({ params }: PageProps<"/toko/[id]">) {
  const { id } = await params;
  await connection();
  const store = await getRentalStore(id).catch(() => undefined);
  if (store === undefined) return <CatalogNotice>Toko sedang tidak tersedia. Coba lagi nanti.</CatalogNotice>;
  if (!store) notFound();

  return (
    <main id="konten" className={`site-shell ${styles.page}`} tabIndex={-1}>
      <Link className={styles.back} href="/#promo"><Icon name="arrowLeft" size={18} /> Kembali ke katalog</Link>
      <header className={styles.profile}>
        <span className={styles.mark} aria-hidden="true"><Icon name="bag" size={30} /></span>
        <div className={styles.details}>
          <h1>{store.name}</h1>
          {store.location && <p className={styles.location}><Icon name="pin" size={17} /> {store.location}</p>}
          {store.openingHours && <p>Jam operasional {store.openingHours}</p>}
          {store.description && <p className={styles.description}>{store.description}</p>}
        </div>
      </header>
      <SectionPanel id="barang-toko" title="Barang sewaan">
        {store.items.length ? (
          <ul className={styles.grid}>
            {store.items.map((item) => (
              <li key={item.id}><RentalCard item={item} sizes="(max-width: 540px) 88vw, (max-width: 800px) 44vw, (max-width: 1200px) 28vw, 270px" /></li>
            ))}
          </ul>
        ) : <p className={styles.empty}>Toko ini belum memiliki barang sewaan aktif.</p>}
      </SectionPanel>
    </main>
  );
}
