import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ButtonLink } from "@/components/ui/button";
import { currentUser } from "@/lib/server/auth";
import styles from "../admin.module.css";

export async function adminPageUser(returnPath: string) {
  await connection();
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnPath)}`);
  return user.role === "ADMIN" ? user : null;
}

export function AdminAccessDenied() {
  return (
    <section className={styles.notice}>
      <h1>Akses admin diperlukan</h1>
      <p>Masuk dengan akun yang memiliki peran admin untuk membuka panel ini.</p>
      <ButtonLink href="/akun" variant="outline">Kembali ke akun</ButtonLink>
    </section>
  );
}
