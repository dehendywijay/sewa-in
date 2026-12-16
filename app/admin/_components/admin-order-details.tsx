import { Modal } from "@/components/ui/modal";
import { rentalCheckout } from "@/lib/catalog/content";
import { rupiah } from "@/lib/catalog/format";
import type { ManagedOrder } from "@/lib/contracts";
import { orderStatusLabels } from "@/lib/order-status";
import { rentalDays } from "@/lib/validation";
import dashboard from "../admin-dashboard.module.css";
import styles from "../admin.module.css";

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });
const eventTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export function AdminOrderDetails({ order, onClose }: { order: ManagedOrder; onClose: () => void }) {
  const service = rentalCheckout.services.find(({ value }) => value === order.service)?.label ?? order.service;
  const timeline = [
    { label: "Pesanan dibuat", time: order.createdAt },
    { label: "Pembayaran terkonfirmasi", time: order.paidAt },
    { label: "Barang diserahkan", time: order.handedOverAt },
    { label: "Barang dikembalikan", time: order.returnedAt },
  ];

  return (
    <Modal title="Detail pesanan" onClose={onClose}>
      <div className={dashboard.detail}>
        <header>
          <div><p>{order.item.name}</p><span className={styles.muted}>{order.id}</span></div>
          <div><span className={`${styles.status} ${dashboard.orderStatus}`} data-status={order.status}>{orderStatusLabels[order.status]}</span></div>
        </header>
        <dl className={dashboard.detailSummary}>
          <div><dt>Toko</dt><dd>{order.store.name}</dd></div>
          <div><dt>Penyewa</dt><dd>{order.renter.name}</dd></div>
          <div><dt>Unit</dt><dd>Unit {order.unitNumber}</dd></div>
          <div><dt>Layanan</dt><dd>{service}</dd></div>
          <div><dt>Mulai sewa</dt><dd><time dateTime={order.startDate}>{day.format(new Date(order.startDate))}</time></dd></div>
          <div><dt>Jadwal pengembalian</dt><dd><time dateTime={order.returnDate}>{day.format(new Date(order.returnDate))}</time></dd></div>
        </dl>
        <section className={dashboard.detailSection} aria-label="Rincian biaya">
          <h3>Rincian biaya</h3>
          <dl className={dashboard.priceList}>
            <div>
              <dt>Sewa · {rentalDays(order.startDate, order.returnDate)} hari<span className={styles.muted}>{rupiah.format(order.dailyPrice)} per hari</span></dt>
              <dd className={dashboard.number}>{rupiah.format(order.total - order.serviceFee - order.tax)}</dd>
            </div>
            <div><dt>Layanan</dt><dd className={dashboard.number}>{rupiah.format(order.serviceFee)}</dd></div>
            <div><dt>Pajak</dt><dd className={dashboard.number}>{rupiah.format(order.tax)}</dd></div>
            <div><dt>Total</dt><dd className={dashboard.number}>{rupiah.format(order.total)}</dd></div>
          </dl>
        </section>
        <section className={dashboard.detailSection} aria-label="Riwayat pesanan">
          <h3>Riwayat pesanan</h3>
          <ol className={dashboard.timeline}>{timeline.map(({ label, time }) => time && (
            <li key={label}><span>{label}</span><time dateTime={time}>{eventTime.format(new Date(time))} WIB</time></li>
          ))}</ol>
        </section>
      </div>
    </Modal>
  );
}
