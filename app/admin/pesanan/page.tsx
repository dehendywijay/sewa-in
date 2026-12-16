import type { Metadata } from "next";
import { AdminAccessDenied, adminPageUser } from "../_components/admin-access";
import { ManagedOrders } from "@/app/_components/managed-orders";

export const metadata: Metadata = { title: "Pesanan" };

export default async function AdminOrdersPage() {
  const user = await adminPageUser("/admin/pesanan");
  return user ? <ManagedOrders key={user.id} scope="all" /> : <AdminAccessDenied />;
}
