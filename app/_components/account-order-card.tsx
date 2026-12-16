import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { rupiah } from "@/lib/catalog/format";
import type { Order } from "@/lib/contracts";
import { orderStatusLabels } from "@/lib/order-status";
import { OrderPaymentActions } from "./order-payment-actions";
import styles from "./account-order-card.module.css";

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const expiry = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export function AccountOrderCard({ order, onUpdate, onCancel, onDetails }: {
  order: Order;
  onUpdate: (order: Order) => void;
  onCancel: (order: Order) => void;
  onDetails: (id: string) => void;
}) {
  const id = `pesanan-${order.id}`;

  return (
    <article className={styles.card} aria-labelledby={id}>
      <header className={styles.header}>
        <div className={styles.thumbnail}>
          {order.item.image ? <Image src={order.item.image} alt="" width={96} height={74} /> : <Icon name="bag" size={25} />}
        </div>
        <div className={styles.identity}>
          <h3 id={id}><Link href={`/barang/${order.item.id}`}>{order.item.name}</Link></h3>
          <p>No. pesanan <span>{order.id}</span></p>
        </div>
        <span className={styles.status} data-status={order.status} aria-live="polite">{orderStatusLabels[order.status]}</span>
      </header>

      <dl className={styles.summary}>
        <div className={styles.schedule}>
          <dt><span className={styles.calendar}><Icon name="calendar" size={18} /></span>Jadwal sewa</dt>
          <dd><time dateTime={order.startDate}>{day.format(new Date(order.startDate))}</time> – <time dateTime={order.returnDate}>{day.format(new Date(order.returnDate))}</time></dd>
        </div>
        <div className={styles.total}>
          <dt>Total sewa</dt>
          <dd>{rupiah.format(order.total)}</dd>
        </div>
      </dl>

      <footer className={styles.footer}>
        {order.canCancel && (
          <p className={styles.reservation}><Icon name="info" size={17} /> <span>Jadwal ditahan hingga <time dateTime={order.expiresAt}>{expiry.format(new Date(order.expiresAt))} WIB</time>.</span></p>
        )}
        <div className={styles.actions}>
          {order.status === "PENDING_PAYMENT" && <OrderPaymentActions order={order} onUpdate={onUpdate} />}
          <Button variant="outline" onClick={() => onDetails(order.id)}>Detail Pesanan</Button>
          {order.canCancel && <Button variant="outline" onClick={() => onCancel(order)}>Batalkan</Button>}
        </div>
      </footer>
    </article>
  );
}
