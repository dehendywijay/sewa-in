import { connection } from "next/server";
import { ButtonLink } from "@/components/ui/button";
import { requirePageUser } from "@/lib/server/auth";
import { getPartnerStore } from "@/lib/server/stores";
import styles from "@/app/admin/admin.module.css";

export async function partnerPageStore(path: "/mitra" | "/mitra/pesanan") {
  await connection();
  const user = await requirePageUser(path);
  return getPartnerStore(user.id);
}

export function PartnerAccessDenied() {
  return (
    <section className={styles.notice}>
      <h1>Akun ini belum memiliki toko</h1>
      <ButtonLink href="/akun" variant="outline">Kembali ke akun</ButtonLink>
    </section>
  );
}
