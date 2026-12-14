import styles from "./admin.module.css";

export default function LoadingAdmin() {
  return <p className={styles.notice} role="status">Memuat panel admin…</p>;
}
