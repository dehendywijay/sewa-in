import type { OrderStatus } from "./contracts";

export const orderStatusLabels: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Menunggu pembayaran",
  PAID: "Terbayar",
  IN_RENTAL: "Sedang disewa",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
  PAYMENT_FAILED: "Pembayaran gagal",
  PAYMENT_REVIEW: "Pembayaran perlu diperiksa",
};

export const rentalHandoverStatuses = ["IN_RENTAL", "COMPLETED"] as const;
export const previousHandoverStatus = { IN_RENTAL: "PAID", COMPLETED: "IN_RENTAL" } as const;
