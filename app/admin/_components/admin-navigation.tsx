"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import styles from "../admin-dashboard.module.css";

export function AdminNavigation() {
  const pathname = usePathname();
  const orders = pathname === "/admin/pesanan";
  return (
    <nav className={styles.navigation} aria-label="Navigasi admin">
      <Link href="/admin" aria-current={!orders ? "page" : undefined}><Icon name="bag" size={19} /> Toko rental</Link>
      <Link href="/admin/pesanan" aria-current={orders ? "page" : undefined}><Icon name="calendar" size={19} /> Pesanan</Link>
    </nav>
  );
}
