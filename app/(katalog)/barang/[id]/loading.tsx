import styles from "../_components/product-detail.module.css";

export default function ProductLoading() {
  return (
    <main id="konten" className={styles.detail} tabIndex={-1} aria-busy="true">
      <div className={`${styles.tabBar} ${styles.loadingTabs}`} />
      <div className={styles.gallery} />
      <p className={styles.loadingMessage} role="status">Memuat detail barang…</p>
    </main>
  );
}
