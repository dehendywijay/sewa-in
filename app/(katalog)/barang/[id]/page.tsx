import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { defaultRentalPolicies } from "@/lib/catalog/content";
import { getRental } from "@/lib/server/catalog";
import { CatalogNotice } from "@/app/_components/catalog-notice";
import { ProductDetail } from "../_components/product-detail";

export async function generateMetadata({ params }: PageProps<"/barang/[id]">): Promise<Metadata> {
  const { id } = await params;
  await connection();
  const item = await getRental(id).catch(() => null);
  return item ? { title: `${item.name} | Sewa-in`, description: item.description } : {};
}

export default async function ProductPage({ params }: PageProps<"/barang/[id]">) {
  const { id } = await params;
  await connection();
  const item = await getRental(id).catch(() => undefined);
  if (item === undefined) return <CatalogNotice>Detail barang sedang tidak tersedia.</CatalogNotice>;
  if (!item) notFound();

  return <ProductDetail key={item.id} item={item} policies={defaultRentalPolicies} />;
}
