import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { rentalCheckout } from "@/lib/catalog/content";
import { getRental } from "@/lib/server/catalog";
import { CatalogNotice } from "@/app/_components/catalog-notice";
import { RentalCheckout } from "../../_components/rental-checkout";

export const metadata: Metadata = { title: "Pembayaran sewa | Sewa-in" };

export default async function PaymentPage({ params }: PageProps<"/barang/[id]/pembayaran">) {
  const { id } = await params;
  await connection();
  const item = await getRental(id).catch(() => undefined);
  if (item === undefined) return <CatalogNotice>Formulir sewa sedang tidak tersedia.</CatalogNotice>;
  if (!item) notFound();

  return <RentalCheckout key={item.id} item={item} options={rentalCheckout} />;
}
