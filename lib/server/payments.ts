import "server-only";
import { Prisma } from "@/app/generated/prisma/client";
import type { OrderStatus } from "@/lib/contracts";
import type { PaymentMethod } from "@/lib/payment-methods";
import { db } from "./db";
import { ApiError } from "./http";
import { createMidtransCheckout, getMidtransStatus, midtransDeadline, type MidtransStatus } from "./midtrans";

const paymentFields = { id: true, total: true, expiresAt: true, status: true, paymentUrl: true } as const;
type PaymentOrder = Prisma.RentalOrderGetPayload<{ select: typeof paymentFields }>;
const settledStatuses = new Set<OrderStatus>(["PAID", "IN_RENTAL", "COMPLETED"]);
const releasedStatuses = new Set<OrderStatus>(["CANCELLED", "EXPIRED", "PAYMENT_FAILED"]);
const reversedStatuses = new Set(["refund", "partial_refund", "chargeback", "partial_chargeback"]);
const closedStatuses = new Map<string, OrderStatus>([
  ["expire", "EXPIRED"], ["cancel", "CANCELLED"], ["deny", "PAYMENT_FAILED"], ["failure", "PAYMENT_FAILED"],
]);

async function lockPaymentOrder(tx: Prisma.TransactionClient, id: string, userId?: string) {
  const owner = userId ? Prisma.sql`AND "userId" = ${userId}` : Prisma.empty;
  const [row] = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "RentalOrder" WHERE "id" = ${id} ${owner} FOR UPDATE
  `;
  return row ? tx.rentalOrder.findUniqueOrThrow({ where: { id }, select: paymentFields }) : null;
}

export async function openOrderPayment(userId: string, id: string, finishUrl: string, method?: PaymentMethod) {
  return db().$transaction(async (tx) => {
    const order = await lockPaymentOrder(tx, id, userId);
    if (!order) throw new ApiError(404, "Pesanan tidak ditemukan.");
    if (order.status !== "PENDING_PAYMENT" || midtransDeadline(order.expiresAt) <= new Date()) {
      throw new ApiError(409, "Pesanan ini sudah tidak bisa dibayar.");
    }
    if (order.paymentUrl) return order.paymentUrl;
    const checkoutUrl = await createMidtransCheckout(order, finishUrl, method);
    await tx.rentalOrder.update({ where: { id }, data: { paymentUrl: checkoutUrl } });
    return checkoutUrl;
  }, { timeout: 10_000 });
}

function paymentMatches(payment: MidtransStatus, total: number) {
  return /^\d{1,12}(?:\.\d{1,2})?$/.test(payment.gross_amount)
    && Number(payment.gross_amount) === total && (!payment.currency || payment.currency === "IDR");
}

function verifiedPaymentUpdate(order: PaymentOrder, payment: MidtransStatus | null): Prisma.RentalOrderUpdateInput | undefined {
  const pending = order.status === "PENDING_PAYMENT";
  if (!payment) {
    if (pending && order.expiresAt <= new Date()) return { status: "EXPIRED" };
    return undefined;
  }

  const status = payment.transaction_status;
  const matches = paymentMatches(payment, order.total);
  const captured = status === "capture" && payment.fraud_status === "accept";
  const paymentTransactionId = payment.transaction_id;
  const review = { status: "PAYMENT_REVIEW", paymentTransactionId } as const;
  if ((status === "settlement" || captured) && payment.status_code === "200") {
    if (!matches || releasedStatuses.has(order.status)) return review;
    if (pending) return { status: "PAID", paidAt: new Date(), paymentTransactionId };
  }

  if (reversedStatuses.has(status) || (status === "cancel" && settledStatuses.has(order.status))) return review;

  const closed = closedStatuses.get(status);
  if (pending && closed) return matches ? { status: closed } : review;
  return undefined;
}

export async function syncOrderPayment(id: string, userId?: string) {
  await db().$transaction(async (tx) => {
    // Serialize the gateway read with the row update so concurrent notifications cannot apply out of order.
    const order = await lockPaymentOrder(tx, id, userId);
    if (!order) {
      if (userId) throw new ApiError(404, "Pesanan tidak ditemukan.");
      return;
    }
    if (!order.paymentUrl || order.status === "PAYMENT_REVIEW") return;

    const update = verifiedPaymentUpdate(order, await getMidtransStatus(id));
    if (update) await tx.rentalOrder.update({ where: { id }, data: update });
  }, { timeout: 10_000 });
}

export async function reconcileOverduePayments(rentalItemId: string, start: Date, end: Date) {
  const overdue = await db().rentalOrder.findMany({
    where: {
      rentalItemId, status: "PENDING_PAYMENT", paymentUrl: { not: null }, expiresAt: { lte: new Date() },
      startDate: { lte: end }, returnDate: { gte: start },
    },
    select: { id: true }, take: 8,
  });
  await Promise.allSettled(overdue.map(({ id }) => syncOrderPayment(id)));
}
