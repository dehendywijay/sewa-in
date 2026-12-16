import type { RentalItem, RentalStoreSummary } from "./catalog/types";

export type Account = { id: string; name: string; email: string; role: "USER" | "ADMIN" };
export type ManagedRentalStore = RentalStoreSummary & {
  location: string | null;
  description: string | null;
  openingHours: string | null;
  owner: Pick<Account, "name" | "email">;
  activeItemCount: number;
};
export type ManagedRentalItem = RentalItem & { ownerId: string; deletedAt: string | null };
export type UnitServiceBlock = { id: string; startDate: string; endDate: string; note: string | null };
export type ManagedRentalUnit = { id: string; number: number; active: boolean; serviceBlocks: UnitServiceBlock[] };
export type RentalQuote = {
  available: boolean; availableUnits: number;
  days: number; dailyPrice: number; subtotal: number; serviceFee: number | null; tax: number; total: number | null;
};
export type OrderStatus = "PENDING_PAYMENT" | "PAID" | "IN_RENTAL" | "COMPLETED" | "CANCELLED" | "EXPIRED" | "PAYMENT_FAILED" | "PAYMENT_REVIEW";
export type Order = {
  id: string; item: { id: string; name: string }; status: OrderStatus;
  startDate: string; returnDate: string; total: number; expiresAt: string;
  canCancel: boolean; canPay: boolean; hasPaymentSession: boolean;
};
export type ManagedOrder = Order & {
  item: Order["item"] & { image: string };
  renter: { name: string };
  store: RentalStoreSummary;
  unitNumber: number;
  createdAt: string;
  paidAt: string | null;
  service: string;
  dailyPrice: number;
  serviceFee: number;
  tax: number;
  handedOverAt: string | null;
  returnedAt: string | null;
};
export type OrderOverview = { total: number; ready: number; rented: number; review: number };
export type Conversation = { id: string; item: { id: string; name: string }; participant: string; updatedAt: string };
export type Message = { id: string; author: string; mine: boolean; body: string; createdAt: string };
