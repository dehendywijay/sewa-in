import "server-only";
import { createCipheriv, randomBytes } from "node:crypto";
import { Prisma } from "@/app/generated/prisma/client";
import { rentalCheckout } from "@/lib/catalog/content";
import type { Order, RentalQuote } from "@/lib/contracts";
import { rentalDays, todayInJakarta, type createOrderSchema, type RentalSelection } from "@/lib/validation";
import type { z } from "zod";
import { lockActiveRental } from "./catalog";
import { db } from "./db";
import { ApiError } from "./http";

const orderItem = { rentalItem: { select: { id: true, name: true } } } as const;
const holdMinutes = 30;

function encryptCustomerData(customer: Record<string, string>) {
  const key = Buffer.from(process.env.RENTAL_DATA_KEY ?? "", "base64");
  if (key.length !== 32) throw new Error("RENTAL_DATA_KEY is missing or invalid.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(customer), "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}

function orderDto(row: Prisma.RentalOrderGetPayload<{ include: typeof orderItem }>): Order {
  return {
    id: row.id, item: row.rentalItem, total: row.total,
    status: row.status === "PENDING_PAYMENT" && row.expiresAt <= new Date() ? "EXPIRED" : row.status,
    startDate: row.startDate.toISOString().slice(0, 10), returnDate: row.returnDate.toISOString().slice(0, 10),
    expiresAt: row.expiresAt.toISOString(),
  };
}

export async function listOrders(userId: string) {
  return (await db().rentalOrder.findMany({ where: { userId }, include: orderItem, orderBy: { createdAt: "desc" }, take: 50 })).map(orderDto);
}

async function rentalQuote(
  database: Pick<Prisma.TransactionClient, "rentalOrder">,
  rentalItemId: string,
  { startDate, returnDate, service }: RentalSelection,
  now: Date,
  dailyPrice: number,
): Promise<RentalQuote> {
  const option = rentalCheckout.services.find(({ value }) => value === service);
  if (!option) throw new ApiError(422, "Layanan penyewaan tidak tersedia.");

  const days = rentalDays(startDate, returnDate);
  const subtotal = dailyPrice * days;
  const tax = rentalCheckout.tax;
  const total = subtotal + option.fee + tax;
  if (total < 0 || total > 2_147_483_647) throw new ApiError(422, "Total sewa berada di luar batas yang tersedia.");

  const occupied = await database.rentalOrder.findFirst({ where: {
    rentalItemId, status: "PENDING_PAYMENT", expiresAt: { gt: now },
    startDate: { lt: new Date(returnDate) }, returnDate: { gt: new Date(startDate) },
  }, select: { id: true } });

  return { available: !occupied, days, dailyPrice, subtotal, serviceFee: option.fee, tax, total };
}

export async function getRentalQuote(rentalItemId: string, selection: RentalSelection) {
  const database = db();
  const item = await database.rentalItem.findUnique({ where: { id: rentalItemId, deletedAt: null }, select: { price: true } });
  if (!item) throw new ApiError(404, "Barang tidak ditemukan.");
  return rentalQuote(database, rentalItemId, selection, new Date(), item.price);
}

export async function createOrder(userId: string, input: z.output<typeof createOrderSchema>) {
  const { rentalItemId, requestId, startDate, returnDate, service, ...customer } = input;
  const start = new Date(startDate);
  const end = new Date(returnDate);

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await db().$transaction(async (tx) => {
        const existing = await tx.rentalOrder.findUnique({ where: { userId_requestId: { userId, requestId } }, include: orderItem });
        if (existing) {
          if (existing.rentalItemId !== rentalItemId || existing.service !== service || +existing.startDate !== +start || +existing.returnDate !== +end) {
            throw new ApiError(409, "Gunakan permintaan baru untuk pilihan sewa yang berbeda.");
          }
          return { order: orderDto(existing), created: false };
        }

        if (startDate < todayInJakarta()) throw new ApiError(422, "Tanggal mulai sewa sudah lewat.");
        const now = new Date();
        const item = await lockActiveRental(tx, rentalItemId);
        const { available, dailyPrice, serviceFee, tax, total } = await rentalQuote(tx, rentalItemId, { startDate, returnDate, service }, now, item.price);
        if (!available) throw new ApiError(409, "Barang sedang dipesan untuk periode tersebut.");

        const order = await tx.rentalOrder.create({ data: {
          userId, rentalItemId, requestId, startDate: start, returnDate: end, service, dailyPrice,
          serviceFee, tax, total, customerData: encryptCustomerData(customer),
          expiresAt: new Date(now.getTime() + holdMinutes * 60_000),
        }, include: orderItem });
        await tx.basketItem.deleteMany({ where: { userId, rentalItemId } });
        return { order: orderDto(order), created: true };
      }, { isolationLevel: "Serializable" });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || !["P2034", "P2002"].includes(error.code)) throw error;
    }
  }
  throw new ApiError(409, "Barang sedang diproses. Coba kirim ulang pesanan.");
}
