"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiMessage, requestApi } from "@/lib/api-client";
import type { Order } from "@/lib/contracts";
import styles from "./order-payment-actions.module.css";

export function OrderPaymentActions({ order, onUpdate }: { order: Order; onUpdate: (order: Order) => void }) {
  const [pending, setPending] = useState<"open" | "sync" | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  if (order.status !== "PENDING_PAYMENT") return null;
  const url = `/api/pemesanan/${order.id}/pembayaran`;

  async function act(action: "open" | "sync") {
    if (pending) return;
    setPending(action);
    setError("");
    setMessage("");
    try {
      if (action === "open") {
        const { checkoutUrl } = await requestApi<{ checkoutUrl: string }>(url, "POST");
        window.location.assign(checkoutUrl);
      } else {
        const { order: updated } = await requestApi<{ order: Order }>(url, "PATCH");
        onUpdate(updated);
        if (updated.status === "PENDING_PAYMENT") setMessage("Midtrans masih menunggu pembayaran.");
      }
    } catch (failure) {
      setError(apiMessage(failure));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className={styles.payment}>
      {(order.canPay || order.hasPaymentSession) ? (
        <div className={styles.actions}>
          {order.canPay && <Button variant="secondary" disabled={Boolean(pending)} onClick={() => act("open")}>
            {pending === "open" ? "Membuka Midtrans…" : order.hasPaymentSession ? "Lanjutkan pembayaran" : "Bayar via Midtrans"}
          </Button>}
          {order.hasPaymentSession && <Button variant="outline" disabled={Boolean(pending)} onClick={() => act("sync")}>
            {pending === "sync" ? "Memeriksa…" : "Periksa pembayaran"}
          </Button>}
        </div>
      ) : <p>Pembayaran Sandbox belum bisa dibuka untuk pesanan ini.</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
