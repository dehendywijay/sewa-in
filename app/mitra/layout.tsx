import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import styles from "../admin/admin.module.css";

export const metadata: Metadata = {
  title: { default: "Dashboard Mitra | Sewa-in", template: "%s | Mitra Sewa-in" },
  robots: { index: false, follow: false },
};

export default function PartnerLayout({ children }: LayoutProps<"/mitra">) {
  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#mitra-content">Lewati ke konten</a>
      <header className={styles.header}>
        <div className={`site-shell ${styles.headerInner}`}>
          <div className={styles.identity}><Brand href="/mitra" /><span>Dashboard mitra</span></div>
          <nav className={styles.headerNav} aria-label="Navigasi mitra">
            <Link href="/mitra" className={styles.siteLink}>Stok dan servis</Link>
            <Link href="/mitra/pesanan" className={styles.siteLink}>Pesanan</Link>
            <Link href="/akun" className={styles.siteLink}>Akun saya</Link>
          </nav>
        </div>
      </header>
      <main id="mitra-content" tabIndex={-1} className={`site-shell ${styles.main}`}>{children}</main>
    </div>
  );
}
