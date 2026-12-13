import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { Icon } from "@/components/ui/icon";
import styles from "./auth.module.css";

export default function AccountLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.page}>
      <div className={styles.brandPanel}>
        <div className={styles.brandContent}>
          <Brand />
          <div className={styles.brandCopy}>
            <p className={styles.tagline}>Sewa untuk <span>setiap rencana.</span></p>
            <p>Dari kamera hingga gadget, temukan barang sewaan untuk kegiatanmu.</p>
          </div>
        </div>
      </div>
      <main className={styles.main}>
        <div className={styles.topbar}>
          <Link className={styles.backLink} href="/"><Icon name="arrowLeft" size={18} /> Kembali ke beranda</Link>
        </div>
        <div className={styles.formArea}>{children}</div>
      </main>
    </div>
  );
}
