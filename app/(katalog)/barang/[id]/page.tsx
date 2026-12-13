import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { defaultRentalPolicies, findRental, rentals } from "@/lib/catalog/data";
import { ProductDetail } from "../_components/product-detail";

export function generateStaticParams() {
  return rentals.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/barang/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = findRental(id);
  return item ? { title: `${item.name} | Sewa-in`, description: item.description } : {};
}

export default async function ProductPage({ params }: PageProps<"/barang/[id]">) {
  const { id } = await params;
  const item = findRental(id);
  if (!item) notFound();

  return <ProductDetail key={item.id} item={item} policies={defaultRentalPolicies} />;
}
