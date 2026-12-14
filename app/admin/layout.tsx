import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { Icon } from "@/components/ui/icon";
import styles from "./admin.module.css";

export const metadata: Metadata = {
  title: { default: "Panel Admin | Sewa-in", template: "%s | Admin Sewa-in" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#admin-content">Lewati ke konten</a>
      <header className={styles.header}>
        <div className={`site-shell ${styles.headerInner}`}>
          <div className={styles.identity}>
            <Brand href="/admin" />
            <span>Panel admin</span>
          </div>
          <Link href="/" className={styles.siteLink}>Lihat situs <Icon name="arrow" size={17} /></Link>
        </div>
      </header>
      <main id="admin-content" tabIndex={-1} className={`site-shell ${styles.main}`}>
        {children}
      </main>
    </div>
  );
}
