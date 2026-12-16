import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { PaymentMethod } from "@/lib/payment-methods";
import { ApiError } from "./http";

const snapOrigin = "https://app.sandbox.midtrans.com";
const coreOrigin = "https://api.sandbox.midtrans.com";
const deadlineBufferMs = 2 * 60_000;
const minSessionMs = 5 * 60_000;

export function midtransSandboxReady() {
  return Boolean(process.env.MIDTRANS_SERVER_KEY?.trim().startsWith("SB-Mid-server-"));
}

function serverKey() {
  const key = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!key?.startsWith("SB-Mid-server-")) throw new ApiError(503, "Midtrans Sandbox belum dikonfigurasi.");
  return key;
}

async function midtransRequest(url: string, payload?: object) {
  const authorization = `Basic ${Buffer.from(`${serverKey()}:`).toString("base64")}`;
  try {
    const response = await fetch(url, {
      method: payload ? "POST" : "GET",
      headers: { Authorization: authorization, Accept: "application/json", "Content-Type": "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      body: payload ? JSON.stringify(payload) : undefined,
    });
    return { response, data: await response.json().catch(() => null) as unknown };
  } catch {
    throw new ApiError(502, "Midtrans Sandbox sedang tidak merespons. Coba lagi.");
  }
}

export const midtransOrderId = (id: string) => `sewa-${id}`;

export function canStartPayment(expiresAt: Date, now: Date) {
  return expiresAt.getTime() - now.getTime() >= deadlineBufferMs + minSessionMs;
}

// The local hold includes time for a payment at the gateway's last minute to be confirmed.
export function midtransDeadline(expiresAt: Date) {
  return new Date(expiresAt.getTime() - deadlineBufferMs);
}

export async function createMidtransCheckout(order: { id: string; total: number; expiresAt: Date }, finishUrl: string, method?: PaymentMethod) {
  const now = new Date();
  if (!canStartPayment(order.expiresAt, now)) throw new ApiError(409, "Waktu untuk memulai pembayaran sudah habis.");

  // Midtrans requires the timestamp and offset for the chosen payment window.
  const startTime = new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 19).replace("T", " ") + " +0700";
  const duration = Math.floor((midtransDeadline(order.expiresAt).getTime() - now.getTime()) / 60_000);
  const { response, data } = await midtransRequest(`${snapOrigin}/snap/v1/transactions`, {
    transaction_details: { order_id: midtransOrderId(order.id), gross_amount: order.total },
    ...(method && { enabled_payments: [method] }),
    expiry: { start_time: startTime, unit: "minute", duration },
    page_expiry: { unit: "minute", duration },
    callbacks: { finish: finishUrl, error: finishUrl },
  });
  const result = z.object({ redirect_url: z.url() }).safeParse(data);
  if (!response.ok || !result.success) throw new ApiError(502, "Midtrans Sandbox belum bisa membuka sesi pembayaran.");
  const url = new URL(result.data.redirect_url);
  if (url.origin !== snapOrigin || !url.pathname.startsWith("/snap/") || url.username || url.password) {
    throw new ApiError(502, "Alamat pembayaran Midtrans tidak valid.");
  }
  return url.href;
}

const statusSchema = z.object({
  order_id: z.string(),
  status_code: z.string(),
  transaction_id: z.string().min(1).max(100),
  transaction_status: z.string(),
  gross_amount: z.string(),
  fraud_status: z.string().optional(),
  currency: z.string().optional(),
});

export type MidtransStatus = z.output<typeof statusSchema>;

export async function getMidtransStatus(id: string): Promise<MidtransStatus | null> {
  const { response, data } = await midtransRequest(`${coreOrigin}/v2/${midtransOrderId(id)}/status`);
  // Snap returns 404 before the customer selects a payment method.
  const missing = z.object({ status_code: z.literal("404") }).safeParse(data).success;
  if (missing && (response.ok || response.status === 404)) return null;
  const result = statusSchema.safeParse(data);
  if (!response.ok || !result.success || result.data.order_id !== midtransOrderId(id)) {
    throw new ApiError(502, "Status dari Midtrans Sandbox belum dapat dikonfirmasi.");
  }
  return result.data;
}

const notificationSchema = z.object({
  order_id: z.string().regex(/^sewa-[a-z0-9-]{1,64}$/),
  status_code: z.string().regex(/^\d{3}$/),
  gross_amount: z.string().regex(/^\d{1,12}(?:\.\d{1,2})?$/),
  signature_key: z.string().regex(/^[a-fA-F0-9]{128}$/),
});

export function verifyMidtransNotification(payload: unknown) {
  const { order_id, status_code, gross_amount, signature_key } = notificationSchema.parse(payload);
  const secret = process.env.MIDTRANS_SIGNATURE_SECRET_KEY?.trim() || serverKey();
  const signature = createHash("sha512").update(order_id + status_code + gross_amount + secret).digest();
  if (!timingSafeEqual(signature, Buffer.from(signature_key, "hex"))) {
    throw new ApiError(403, "Tanda tangan notifikasi pembayaran tidak valid.");
  }
  return order_id.slice("sewa-".length);
}
