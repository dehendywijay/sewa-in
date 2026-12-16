import type { Metadata } from "next";
import { ManagedOrders } from "@/app/_components/managed-orders";
import { PartnerAccessDenied, partnerPageStore } from "../_components/partner-access";

export const metadata: Metadata = { title: "Pesanan toko" };

export default async function PartnerOrdersPage() {
  const store = await partnerPageStore("/mitra/pesanan");
  return store ? <ManagedOrders key={store.id} scope="store" /> : <PartnerAccessDenied />;
}
