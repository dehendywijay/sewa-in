import { Suspense } from "react";
import { connection } from "next/server";
import { catalogHighlights } from "@/lib/catalog/content";
import { listRentals } from "@/lib/server/catalog";
import { CatalogNotice } from "../_components/catalog-notice";
import { Home } from "../_components/home";

export default function HomePage() {
  return <Suspense fallback={<CatalogNotice>Memuat katalog…</CatalogNotice>}><HomeCatalog /></Suspense>;
}

async function HomeCatalog() {
  await connection();
  const items = await listRentals().catch(() => null);
  if (!items) return <CatalogNotice>Katalog sedang tidak tersedia. Coba lagi nanti.</CatalogNotice>;
  return <Home initialItems={items} {...catalogHighlights(items)} />;
}
