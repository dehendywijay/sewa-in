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
export type RentalQuote = { available: boolean; days: number; dailyPrice: number; subtotal: number; serviceFee: number; tax: number; total: number };
export type Order = {
  id: string; item: { id: string; name: string }; status: "PENDING_PAYMENT" | "CANCELLED" | "EXPIRED";
  startDate: string; returnDate: string; total: number; expiresAt: string;
};
export type Conversation = { id: string; item: { id: string; name: string }; participant: string; updatedAt: string };
export type Message = { id: string; author: string; mine: boolean; body: string; createdAt: string };
