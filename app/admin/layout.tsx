import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/ui/brand";
import { Icon } from "@/components/ui/icon";
import { AdminNavigation } from "./_components/admin-navigation";
import styles from "./admin.module.css";
import dashboard from "./admin-dashboard.module.css";

export const metadata: Metadata = {
  title: { default: "Panel Admin | Sewa-in", template: "%s | Admin Sewa-in" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className={`${styles.shell} ${dashboard.shell}`}>
      <a className="skip-link" href="#admin-content">Lewati ke konten</a>
      <header className={dashboard.sidebar}>
        <div className={dashboard.identity}>
          <Brand href="/admin" />
          <span>Panel admin</span>
        </div>
        <Suspense><AdminNavigation /></Suspense>
        <nav className={dashboard.sidebarFooter} aria-label="Akun dan situs">
          <Link href="/akun"><Icon name="user" size={18} /> Akun saya</Link>
          <Link href="/"><Icon name="arrow" size={18} /> Lihat situs</Link>
        </nav>
      </header>
      <main id="admin-content" tabIndex={-1} className={dashboard.main}>
        {children}
      </main>
    </div>
  );
}
