"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { SectionPanel } from "@/components/ui/section-panel";
import { apiMessage, requestApi } from "@/lib/api-client";
import { rupiah } from "@/lib/catalog/format";
import type { Conversation, Order } from "@/lib/contracts";
import { orderStatusLabels } from "@/lib/order-status";
import { ChatThread } from "./chat-thread";
import { useCatalog } from "./catalog-frame";
import { OrderPaymentActions } from "./order-payment-actions";
import styles from "./account-dashboard.module.css";

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });
const expiry = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export function AccountDashboard() {
  const { user, hasRentalStore, sessionPending, sessionError, retrySession, basketPending, signOut } = useCatalog();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [chat, setChat] = useState<Conversation | null>(null);
  const [cancel, setCancel] = useState<Order | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const query = new URLSearchParams(window.location.search);
    const returnedId = query.get("payment") ?? query.get("order_id")?.replace(/^sewa-/, "");
    const handleError = (failure: unknown) => { if (!controller.signal.aborted) setError(apiMessage(failure)); };
    const load = (fromPayment = false) => {
      void requestApi<{ orders: Order[] }>("/api/pemesanan", "GET", undefined, controller.signal)
        .then(async ({ orders: loaded }) => {
          if (controller.signal.aborted) return;
          setOrders(loaded);
          const returned = fromPayment && loaded.find(({ id }) => id === returnedId);
          if (!returned || returned.status !== "PENDING_PAYMENT" || !returned.hasPaymentSession) return;
          const { order } = await requestApi<{ order: Order }>(
            `/api/pemesanan/${returned.id}/pembayaran`, "PATCH", undefined, controller.signal,
          );
          if (!controller.signal.aborted) {
            setOrders((current) => current?.map((entry) => entry.id === order.id ? order : entry) ?? null);
          }
        }).catch(handleError);
      void requestApi<{ conversations: Conversation[] }>("/api/chat", "GET", undefined, controller.signal)
        .then(({ conversations }) => { if (!controller.signal.aborted) setConversations(conversations); })
        .catch(handleError);
    };
    load(true);
    const timer = window.setInterval(() => load(), 30_000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [userId]);

  function updateOrder(order: Order) {
    setOrders((current) => current?.map((item) => item.id === order.id ? order : item) ?? null);
  }

  async function cancelOrder() {
    if (!cancel || pending) return;
    setPending(true);
    setError("");
    try {
      const { order } = await requestApi<{ order: Order }>(`/api/pemesanan/${cancel.id}`, "PATCH");
      updateOrder(order);
      setCancel(null);
    } catch (failure) { setError(apiMessage(failure)); }
    finally { setPending(false); }
  }

  async function logout() {
    setPending(true);
    setError("");
    try { await signOut(); }
    catch (failure) { setError(apiMessage(failure)); }
    finally { setPending(false); }
  }

  return (
    <main id="konten" tabIndex={-1} className={`site-shell ${styles.page}`}>
      <div className={styles.heading}>
        <h1>Akun saya</h1>
        {user && <div className={styles.actions}>
          {user.role === "ADMIN" && <ButtonLink href="/admin" prefetch={false}>Panel admin</ButtonLink>}
          {hasRentalStore && <ButtonLink href="/mitra" prefetch={false}>Dashboard mitra</ButtonLink>}
          <Button variant="outline" disabled={pending || basketPending} onClick={logout}>Keluar</Button>
        </div>}
      </div>
      {sessionPending ? <p role="status">Memeriksa sesi…</p> : sessionError ? (
        <><p role="alert" className={styles.error}>{sessionError}</p><Button variant="outline" onClick={retrySession}>Coba lagi</Button></>
      ) : !user ? <ButtonLink href="/login?next=/akun">Masuk untuk melihat akun</ButtonLink> : (
        <>
          <p className={styles.account}>{user.name} <span>{user.email}</span></p>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <div className={styles.sections}>
            <SectionPanel id="pesanan" title="Pesanan">
              {orders?.length ? <ul className={styles.list}>{orders.map((order) => (
                <li key={order.id} className={styles.orderRow}>
                  <div>
                    <Link className={styles.title} href={`/barang/${order.item.id}`}>{order.item.name}</Link>
                    <p>{day.format(new Date(order.startDate))} – {day.format(new Date(order.returnDate))}</p>
                    <p aria-live="polite">{orderStatusLabels[order.status]} · {rupiah.format(order.total)}</p>
                    {order.canCancel && <p>Jadwal ditahan hingga {expiry.format(new Date(order.expiresAt))} WIB</p>}
                  </div>
                  <div className={styles.orderActions}>
                    <OrderPaymentActions order={order} onUpdate={updateOrder} />
                    {order.canCancel && <Button variant="outline" onClick={() => setCancel(order)}>Batalkan</Button>}
                  </div>
                </li>
              ))}</ul> : <p>{orders ? "Belum ada pesanan." : "Memuat pesanan…"}</p>}
            </SectionPanel>
            <SectionPanel id="pesan" title="Pesan">
              {conversations?.length ? <ul className={styles.list}>{conversations.map((entry) => (
                <li key={entry.id}>
                  <div><strong>{entry.item.name}</strong><p>{entry.participant}</p></div>
                  <Button variant="outline" onClick={() => setChat(entry)}>Buka chat</Button>
                </li>
              ))}</ul> : <p>{conversations ? "Belum ada percakapan." : "Memuat percakapan…"}</p>}
            </SectionPanel>
          </div>
        </>
      )}
      {chat && <Modal title={`Chat ${chat.participant}`} onClose={() => setChat(null)}><ChatThread conversationId={chat.id} /></Modal>}
      {cancel && <Modal title="Batalkan pesanan?" onClose={() => setCancel(null)}>
        <p className={styles.cancelText}>Jadwal sewa {cancel.item.name} akan dibuka kembali.</p>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <Button onClick={cancelOrder} disabled={pending}>{pending ? "Memproses…" : "Batalkan pesanan"}</Button>
      </Modal>}
    </main>
  );
}
