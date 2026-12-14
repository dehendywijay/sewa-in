import { Suspense } from "react";
import { connection } from "next/server";
import { catalogBanners } from "@/lib/catalog/content";
import { listRentalStores } from "@/lib/server/catalog";
import { CatalogNotice } from "../_components/catalog-notice";
import { Home } from "../_components/home";

export default function HomePage() {
  return <Suspense fallback={<CatalogNotice>Memuat katalog toko…</CatalogNotice>}><HomeCatalog /></Suspense>;
}

async function HomeCatalog() {
  await connection();
  const stores = await listRentalStores().catch(() => null);
  if (!stores) return <CatalogNotice>Katalog toko sedang tidak tersedia. Coba lagi nanti.</CatalogNotice>;
  return <Home initialStores={stores} banners={catalogBanners(stores)} />;
}
