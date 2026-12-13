import styles from "../../_components/rental-checkout.module.css";

export default function PaymentLoading() {
  return (
    <main id="konten" className={`site-shell ${styles.page}`} tabIndex={-1} aria-busy="true">
      <h1 className={styles.heading}>Pembayaran sewa</h1>
      <p role="status" className={styles.loading}>Memuat formulir penyewa…</p>
    </main>
  );
}
