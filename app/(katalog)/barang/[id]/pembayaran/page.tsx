import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findRental, rentalCheckout } from "@/lib/catalog/data";
import { RentalCheckout } from "../../_components/rental-checkout";

export const metadata: Metadata = { title: "Pembayaran sewa | Sewa-in" };

export default async function PaymentPage({ params }: PageProps<"/barang/[id]/pembayaran">) {
  const { id } = await params;
  const item = findRental(id);
  if (!item) notFound();

  return <RentalCheckout key={item.id} item={item} options={rentalCheckout} />;
}
