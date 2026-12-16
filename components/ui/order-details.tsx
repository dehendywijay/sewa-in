import { rentalCheckout } from "@/lib/catalog/content";
import { rupiah } from "@/lib/catalog/format";
import type { ManagedOrder, Order } from "@/lib/contracts";
import { orderStatusLabels } from "@/lib/order-status";
import { rentalDays } from "@/lib/validation";
import { Modal } from "./modal";
import styles from "./order-details.module.css";

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });
const eventTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export function OrderDetails({ order, onClose }: { order: Order | ManagedOrder; onClose: () => void }) {
  const service = rentalCheckout.services.find(({ value }) => value === order.service)?.label ?? order.service;
  const timeline = [
    { status: "PENDING_PAYMENT", label: "Pesanan dibuat", time: order.createdAt },
    { status: "PAID", label: "Pembayaran terkonfirmasi", time: order.paidAt },
    { status: "IN_RENTAL", label: "Barang diserahkan", time: order.handedOverAt },
    { status: "COMPLETED", label: "Barang dikembalikan", time: order.returnedAt },
  ].flatMap(({ time, label, status }) => time ? [{ time, label, status }] : []);

  return (
    <Modal title="Detail pesanan" onClose={onClose}>
      <div className={styles.detail}>
        <header className={styles.heading}>
          <div><p>{order.item.name}</p><span className={styles.muted}>No. pesanan {order.id}</span></div>
          <span className={styles.status} aria-live="polite">{orderStatusLabels[order.status]}</span>
        </header>
        <section className={`${styles.section} ${styles.schedule}`} aria-label="Jadwal sewa">
          <h3>Jadwal sewa</h3>
          <dl>
            <div><dt>Mulai sewa</dt><dd><time dateTime={order.startDate}>{day.format(new Date(order.startDate))}</time></dd></div>
            <div><dt>Jadwal pengembalian</dt><dd><time dateTime={order.returnDate}>{day.format(new Date(order.returnDate))}</time></dd></div>
            <div><dt>Toko</dt><dd>{order.store.name}</dd></div>
            <div><dt>Layanan</dt><dd>{service}</dd></div>
            {"renter" in order && <>
              <div><dt>Penyewa</dt><dd>{order.renter.name}</dd></div>
              <div><dt>Unit</dt><dd>Unit {order.unitNumber}</dd></div>
            </>}
          </dl>
        </section>
        <section className={styles.section} aria-label="Rincian biaya">
          <h3>Rincian biaya</h3>
          <dl className={styles.prices}>
            <div>
              <dt>Sewa · {rentalDays(order.startDate, order.returnDate)} hari<span className={styles.muted}>{rupiah.format(order.dailyPrice)} per hari</span></dt>
              <dd>{rupiah.format(order.total - order.serviceFee - order.tax)}</dd>
            </div>
            <div><dt>Layanan</dt><dd>{rupiah.format(order.serviceFee)}</dd></div>
            <div><dt>Pajak</dt><dd>{rupiah.format(order.tax)}</dd></div>
            <div><dt>Total</dt><dd>{rupiah.format(order.total)}</dd></div>
          </dl>
        </section>
        <section className={styles.section} aria-label="Riwayat status">
          <h3>Riwayat status</h3>
          <ol className={styles.timeline}>
            {timeline.map(({ label, time, status }) => (
              <li key={status}><span>{label}</span><time dateTime={time}>{eventTime.format(new Date(time))} WIB</time></li>
            ))}
            {timeline.at(-1)?.status !== order.status && <li><span>{orderStatusLabels[order.status]}</span><small>Status terkini</small></li>}
          </ol>
        </section>
      </div>
    </Modal>
  );
}
