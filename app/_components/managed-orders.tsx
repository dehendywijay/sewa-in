"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiMessage, requestApi } from "@/lib/api-client";
import { rupiah } from "@/lib/catalog/format";
import type { ManagedOrder } from "@/lib/contracts";
import { orderStatusLabels } from "@/lib/order-status";
import styles from "@/app/admin/admin.module.css";
import { ManagementRequestState, useManagementResource } from "./management-resource";

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const eventTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const nextAction = {
  PAID: { label: "Tandai diserahkan", status: "IN_RENTAL" },
  IN_RENTAL: { label: "Tandai dikembalikan", status: "COMPLETED" },
} as const;

type Action = { order: ManagedOrder; target: (typeof nextAction)[keyof typeof nextAction] };

export function ManagedOrders({ scope, storeId }: { scope: "all" | "store"; storeId?: string }) {
  const [page, setPage] = useState(1);
  const loadOrders = useCallback((signal: AbortSignal) => {
    const query = new URLSearchParams({ scope, page: String(page), ...(storeId ? { storeId } : {}) });
    return requestApi<{ orders: ManagedOrder[]; hasMore: boolean }>(`/api/pemesanan?${query}`, "GET", undefined, signal);
  }, [scope, page, storeId]);
  const { data, error: loadError, retry, setData } = useManagementResource(loadOrders);
  const [action, setAction] = useState<Action | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [notice, setNotice] = useState("");

  async function updateStatus() {
    if (!action || pending) return;
    setPending(true);
    setError("");
    try {
      const { order } = await requestApi<{ order: ManagedOrder }>(`/api/pemesanan/${action.order.id}`, "PATCH", {
        status: action.target.status,
      });
      showUpdatedOrder(order);
      setAction(null);
    } catch (failure) {
      setError(apiMessage(failure));
    } finally {
      setPending(false);
    }
  }

  function showUpdatedOrder(order: ManagedOrder) {
    setData((current) => current && ({ ...current, orders: current.orders.map((entry) => entry.id === order.id ? order : entry) }));
    setNotice(`Status ${order.item.name}: ${orderStatusLabels[order.status]}.`);
  }

  async function checkPayment(id: string) {
    if (pending) return;
    setPending(true);
    setPaymentError("");
    setNotice("");
    try {
      const { order } = await requestApi<{ order: ManagedOrder }>(`/api/pemesanan/${id}/pembayaran`, "PATCH", { managed: true });
      showUpdatedOrder(order);
    } catch (failure) {
      setPaymentError(apiMessage(failure));
    } finally {
      setPending(false);
    }
  }

  function changePage(nextPage: number) {
    setData(null);
    setNotice("");
    setPaymentError("");
    setPage(nextPage);
  }

  return (
    <section id={storeId ? "pesanan-toko" : undefined} className={storeId ? styles.panel : undefined} aria-label="Daftar pesanan">
      <div className={storeId ? styles.panelHeading : styles.pageHeading}>
        {storeId ? <h2>Pesanan toko</h2> : <h1>{scope === "all" ? "Pesanan" : "Pesanan toko"}</h1>}
        {data && <Button variant="outline" onClick={() => { setData(null); setPaymentError(""); retry(); }} disabled={pending}>Muat ulang</Button>}
      </div>
      {notice && <p className={styles.success} role="status">{notice}</p>}
      {paymentError && <p className={styles.error} role="alert">{paymentError}</p>}
      {data ? (
        <div className={storeId ? undefined : styles.panel}>
          {data.orders.length ? (
            <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="Tabel pesanan">
              <table className={styles.table}>
                <thead><tr>
                  <th scope="col">Pesanan</th><th scope="col">Penyewa</th><th scope="col">Jadwal</th>
                  <th scope="col">Total</th><th scope="col">Status</th><th scope="col">Aksi</th>
                </tr></thead>
                <tbody>{data.orders.map((order) => {
                  const target = order.status === "PAID" || order.status === "IN_RENTAL" ? nextAction[order.status] : null;
                  return <tr key={order.id}>
                    <th scope="row">
                      {order.item.name}
                      {scope === "all" && !storeId && <Link href={`/admin/toko/${order.store.id}#pesanan-toko`} className={`${styles.rowTitle} ${styles.muted}`}>{order.store.name}</Link>}
                      <span className={styles.muted}>Unit {order.unitNumber}</span>
                      <span className={`${styles.muted} ${styles.orderCode}`}>{order.id}</span>
                    </th>
                    <td>{order.renter.name}</td>
                    <td>{day.format(new Date(order.startDate))} – {day.format(new Date(order.returnDate))}</td>
                    <td>{rupiah.format(order.total)}</td>
                    <td>
                      <span className={styles.status} data-status={order.status}>{orderStatusLabels[order.status]}</span>
                      {order.handedOverAt && <span className={styles.muted}>Diserahkan <time dateTime={order.handedOverAt}>{eventTime.format(new Date(order.handedOverAt))} WIB</time></span>}
                      {order.returnedAt && <span className={styles.muted}>Dikembalikan <time dateTime={order.returnedAt}>{eventTime.format(new Date(order.returnedAt))} WIB</time></span>}
                    </td>
                    <td>
                      {target && <Button variant="outline" disabled={pending} onClick={() => { setError(""); setAction({ order, target }); }}>{target.label}</Button>}
                      {order.status === "PENDING_PAYMENT" && order.hasPaymentSession && (
                        <Button variant="outline" disabled={pending} onClick={() => void checkPayment(order.id)}>Periksa pembayaran</Button>
                      )}
                    </td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
          ) : <p className={styles.empty}>{page === 1 ? "Belum ada pesanan." : "Tidak ada pesanan di halaman ini."}</p>}
          {(page > 1 || data.hasMore) && <nav className={styles.formActions} aria-label="Halaman pesanan">
            <Button variant="outline" disabled={pending || page === 1} onClick={() => changePage(page - 1)}>Sebelumnya</Button>
            <Button variant="outline" disabled={pending || !data.hasMore} onClick={() => changePage(page + 1)}>Berikutnya</Button>
          </nav>}
        </div>
      ) : <ManagementRequestState loading="Memuat pesanan…" error={loadError} onRetry={retry} />}
      {action && <Modal title={action.target.label} onClose={() => { if (!pending) setAction(null); }}>
        <p className={styles.confirmText}>
          Ubah status pesanan {action.order.item.name} (Unit {action.order.unitNumber}) menjadi <strong>{orderStatusLabels[action.target.status]}</strong>?
        </p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.formActions}>
          <Button variant="outline" onClick={() => setAction(null)} disabled={pending}>Kembali</Button>
          <Button onClick={updateStatus} disabled={pending}>{pending ? "Menyimpan…" : "Konfirmasi"}</Button>
        </div>
      </Modal>}
    </section>
  );
}
