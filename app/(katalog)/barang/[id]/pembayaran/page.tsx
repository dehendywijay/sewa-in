import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { rentalCheckout } from "@/lib/catalog/content";
import { requirePageUser } from "@/lib/server/auth";
import { getRental } from "@/lib/server/catalog";
import { itemIdSchema } from "@/lib/validation";
import { CatalogNotice } from "@/app/_components/catalog-notice";
import { RentalCheckout } from "../../_components/rental-checkout";

export const metadata: Metadata = { title: "Pembayaran sewa | Sewa-in" };

export default async function PaymentPage({ params }: PageProps<"/barang/[id]/pembayaran">) {
  const { id } = await params;
  await connection();
  if (!itemIdSchema.safeParse(id).success) notFound();
  await requirePageUser(`/barang/${id}/pembayaran`);
  const item = await getRental(id).catch(() => undefined);
  if (item === undefined) return <CatalogNotice>Formulir sewa sedang tidak tersedia.</CatalogNotice>;
  if (!item) notFound();

  return <RentalCheckout key={item.id} item={item} options={rentalCheckout} />;
}
