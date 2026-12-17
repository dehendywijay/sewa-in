import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/server/auth";
import { paymentReturnOrderId } from "@/lib/validation";
import { AccountDashboard } from "../../_components/account-dashboard";
import { CatalogNotice } from "../../_components/catalog-notice";

export const metadata: Metadata = { title: "Akun | Sewa-in" };

export default function AccountPage({ searchParams }: PageProps<"/akun">) {
  return (
    <Suspense fallback={<CatalogNotice>Memeriksa sesi…</CatalogNotice>}>
      <ProtectedAccount searchParams={searchParams} />
    </Suspense>
  );
}

async function ProtectedAccount({ searchParams }: Pick<PageProps<"/akun">, "searchParams">) {
  const { payment, order_id } = await searchParams;
  const id = paymentReturnOrderId(payment, order_id);
  await requirePageUser(id ? `/akun?payment=${id}` : "/akun");
  return <AccountDashboard />;
}
