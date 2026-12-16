"use client";

import { useCallback, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormField, FormSelect } from "@/components/ui/form-field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { apiMessage, requestApi } from "@/lib/api-client";
import { rupiah } from "@/lib/catalog/format";
import type { ManagedOrder, OrderOverview } from "@/lib/contracts";
import { orderStatusLabels } from "@/lib/order-status";
import styles from "@/app/admin/admin.module.css";
import dashboard from "@/app/admin/admin-dashboard.module.css";
import { AdminMetrics } from "@/app/admin/_components/admin-metrics";
import { AdminOrderDetails } from "@/app/admin/_components/admin-order-details";
import { ManagementRequestState, useManagementResource } from "./management-resource";

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const eventTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const nextAction = {
  PAID: { label: "Tandai diserahkan", status: "IN_RENTAL" },
  IN_RENTAL: { label: "Tandai dikembalikan", status: "COMPLETED" },
} as const;

type Action = { order: ManagedOrder; target: (typeof nextAction)[keyof typeof nextAction] };
const statusOptions = [
  { value: "all", label: "Semua status" },
  ...Object.entries(orderStatusLabels).map(([value, label]) => ({ value, label })),
];

export function ManagedOrders({ scope, storeId }: { scope: "all" | "store"; storeId?: string }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ query: "", status: "all" });
  const admin = scope === "all";
  const loadOrders = useCallback((signal: AbortSignal) => {
    const query = new URLSearchParams({ scope, page: String(page), ...(storeId ? { storeId } : {}) });
    if (filters.query) query.set("q", filters.query);
    if (filters.status !== "all") query.set("status", filters.status);
    return requestApi<{ orders: ManagedOrder[]; hasMore: boolean; overview?: OrderOverview }>(`/api/pemesanan?${query}`, "GET", undefined, signal);
  }, [scope, page, storeId, filters]);
  const { data, error: loadError, retry, setData } = useManagementResource(loadOrders);
  const [action, setAction] = useState<Action | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [notice, setNotice] = useState("");
  const [detail, setDetail] = useState<ManagedOrder | null>(null);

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
    setNotice(`Pesanan ${order.item.name} berstatus ${orderStatusLabels[order.status].toLocaleLowerCase("id-ID")}.`);
    if (admin) retry();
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

  function filterOrders(query: string, status: string) {
    const trimmed = query.trim();
    if (page === 1 && trimmed === filters.query && status === filters.status) return;
    changePage(1);
    setFilters({ query: trimmed, status });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    filterOrders(search, filters.status);
  }

  return (
    <section id={storeId ? "pesanan-toko" : undefined} className={storeId ? `${styles.panel} ${dashboard.surface}` : undefined} aria-label="Daftar pesanan">
      <div className={storeId ? styles.panelHeading : admin ? dashboard.heading : styles.pageHeading}>
        {storeId ? <h2>Pesanan toko</h2> : <h1>{scope === "all" ? "Pesanan" : "Pesanan toko"}</h1>}
        {data && <Button variant="outline" onClick={() => { setData(null); setPaymentError(""); retry(); }} disabled={pending}>
          {admin && <Icon name="arrow" size={16} />} Muat ulang
        </Button>}
      </div>
      {admin && data?.overview && <AdminMetrics label="Ringkasan pesanan" metrics={[
        { label: "Total pesanan", value: data.overview.total, icon: "calendar" },
        { label: "Siap diserahkan", value: data.overview.ready, icon: "bag", tone: "green" },
        { label: "Sedang disewa", value: data.overview.rented, icon: "basket" },
        { label: "Perlu diperiksa", value: data.overview.review, icon: "info", tone: "amber" },
      ]} />}
      {notice && <p className={styles.success} role="status">{notice}</p>}
      {paymentError && <p className={styles.error} role="alert">{paymentError}</p>}
      <div className={storeId ? undefined : `${styles.panel} ${admin ? dashboard.surface : ""}`}>
        {admin && <form className={dashboard.toolbar} onSubmit={submitSearch}>
          <FormField label="Cari pesanan" name="orderSearch" icon="search" type="search" maxLength={100}
            placeholder="Nomor pesanan, barang, toko, atau penyewa" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
          <FormSelect label="Status pesanan" name="orderStatus" icon="info" options={statusOptions} prompt="Pilih status" value={filters.status}
            disabled={pending} onChange={(event) => filterOrders(search, event.currentTarget.value)} />
          <Button type="submit" variant="outline" disabled={pending}>Cari</Button>
          {(filters.query || filters.status !== "all" || search) && <Button variant="outline" disabled={pending} onClick={() => {
            setSearch("");
            filterOrders("", "all");
          }}>Reset</Button>}
        </form>}
        {data ? (
          <>
          {admin && <p className={dashboard.results} role="status">{data.orders.length} pesanan di halaman ini</p>}
          {data.orders.length ? (
            <div className={`${styles.tableScroll} ${admin ? dashboard.tableWrap : ""}`} tabIndex={0} role="region" aria-label="Tabel pesanan">
              <table className={`${styles.table} ${admin ? dashboard.table : ""}`}>
                <thead><tr>
                  <th scope="col">Pesanan</th><th scope="col">Penyewa</th><th scope="col">Jadwal</th>
                  <th scope="col">Total</th><th scope="col">Status</th><th scope="col">Aksi</th>
                </tr></thead>
                <tbody>{data.orders.map((order) => {
                  const target = order.status === "PAID" || order.status === "IN_RENTAL" ? nextAction[order.status] : null;
                  return <tr key={order.id}>
                    <th scope="row">
                      <div className={admin ? dashboard.itemTitle : undefined}>
                        {admin && order.item.image && (
                          <Image className={styles.thumbnail} src={order.item.image} alt="" width={54} height={42} />
                        )}
                        <div>
                          {order.item.name}
                          {admin && !storeId && <Link href={`/admin/toko/${order.store.id}#pesanan-toko`} className={`${styles.rowTitle} ${styles.muted}`}>{order.store.name}</Link>}
                          <span className={styles.muted}>Unit {order.unitNumber}</span>
                          <span className={`${styles.muted} ${styles.orderCode}`}>{order.id}</span>
                        </div>
                      </div>
                    </th>
                    <td data-label="Penyewa">{order.renter.name}</td>
                    <td data-label="Jadwal"><div>
                      <time dateTime={order.startDate}>{day.format(new Date(order.startDate))}</time> – <time dateTime={order.returnDate}>{day.format(new Date(order.returnDate))}</time>
                    </div></td>
                    <td data-label="Total"><span className={dashboard.number}>{rupiah.format(order.total)}</span></td>
                    <td data-label="Status">
                      <div>
                        <span className={`${styles.status} ${admin ? dashboard.orderStatus : ""}`} data-status={order.status}>{orderStatusLabels[order.status]}</span>
                        {order.handedOverAt && <span className={styles.muted}>Diserahkan <time dateTime={order.handedOverAt}>{eventTime.format(new Date(order.handedOverAt))} WIB</time></span>}
                        {order.returnedAt && <span className={styles.muted}>Dikembalikan <time dateTime={order.returnedAt}>{eventTime.format(new Date(order.returnedAt))} WIB</time></span>}
                      </div>
                    </td>
                    <td>
                      <div className={admin ? dashboard.rowActions : undefined}>
                        {admin && <Button variant="outline" disabled={pending} onClick={() => setDetail(order)}>Detail</Button>}
                        {target && <Button variant="outline" disabled={pending} onClick={() => { setError(""); setAction({ order, target }); }}>{target.label}</Button>}
                        {order.status === "PENDING_PAYMENT" && order.hasPaymentSession && (
                          <Button variant="outline" disabled={pending} onClick={() => void checkPayment(order.id)}>Periksa pembayaran</Button>
                        )}
                      </div>
                    </td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
          ) : <p className={styles.empty}>{filters.query || filters.status !== "all" ? "Tidak ada pesanan yang cocok dengan filter." : page === 1 ? "Belum ada pesanan." : "Tidak ada pesanan di halaman ini."}</p>}
          {(page > 1 || data.hasMore) && <nav className={admin ? dashboard.pager : styles.formActions} aria-label="Halaman pesanan">
            {admin && <span>Halaman {page}</span>}
            <Button variant="outline" disabled={pending || page === 1} onClick={() => changePage(page - 1)}>Sebelumnya</Button>
            <Button variant="outline" disabled={pending || !data.hasMore} onClick={() => changePage(page + 1)}>Berikutnya</Button>
          </nav>}
          </>
        ) : <ManagementRequestState loading="Memuat pesanan…" error={loadError} onRetry={retry} />}
      </div>
      {detail && <AdminOrderDetails order={detail} onClose={() => setDetail(null)} />}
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
