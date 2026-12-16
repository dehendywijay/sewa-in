import "server-only";
import { createCipheriv, randomBytes } from "node:crypto";
import { Prisma } from "@/app/generated/prisma/client";
import { rentalCheckout } from "@/lib/catalog/content";
import type { Account, ManagedOrder, Order, OrderOverview, OrderStatus, RentalQuote } from "@/lib/contracts";
import { previousHandoverStatus } from "@/lib/order-status";
import { rentalDays, todayInJakarta, type createOrderSchema, type RentalQuoteSelection } from "@/lib/validation";
import type { z } from "zod";
import { db } from "./db";
import { ApiError } from "./http";
import { canStartPayment, midtransDeadline, midtransSandboxReady } from "./midtrans";
import { reconcileOverduePayments } from "./payments";
import { availableUnitsWhere, lockRentalListing, overlappingReservedOrders } from "./stock";

const orderItem = { rentalItem: { select: { id: true, name: true } } } as const;
const managedOrder = {
  user: { select: { name: true } },
  rentalItem: { select: { ...orderItem.rentalItem.select, image: true, store: { select: { id: true, name: true } } } },
  rentalUnit: { select: { number: true } },
} as const;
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
  const now = new Date();
  const hasPaymentSession = row.paymentUrl !== null;
  const status = row.status === "PENDING_PAYMENT" && !hasPaymentSession && row.expiresAt <= now ? "EXPIRED" : row.status;
  return {
    id: row.id, item: { id: row.rentalItem.id, name: row.rentalItem.name }, total: row.total, status,
    startDate: row.startDate.toISOString().slice(0, 10), returnDate: row.returnDate.toISOString().slice(0, 10),
    expiresAt: row.expiresAt.toISOString(),
    hasPaymentSession,
    canCancel: status === "PENDING_PAYMENT" && !hasPaymentSession,
    canPay: status === "PENDING_PAYMENT" && midtransSandboxReady()
      && (hasPaymentSession ? midtransDeadline(row.expiresAt) > now : canStartPayment(row.expiresAt, now)),
  };
}

export async function listOrders(userId: string) {
  return (await db().rentalOrder.findMany({ where: { userId }, include: orderItem, orderBy: { createdAt: "desc" }, take: 50 })).map(orderDto);
}

export async function getOrder(userId: string, id: string) {
  const order = await db().rentalOrder.findUnique({ where: { id, userId }, include: orderItem });
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan.");
  return orderDto(order);
}

function managedOrderDto(row: Prisma.RentalOrderGetPayload<{ include: typeof managedOrder }>): ManagedOrder {
  const order = orderDto(row);
  return {
    ...order, item: { ...order.item, image: row.rentalItem.image },
    renter: row.user, store: row.rentalItem.store, unitNumber: row.rentalUnit.number,
    createdAt: row.createdAt.toISOString(), paidAt: row.paidAt?.toISOString() ?? null,
    service: row.service, dailyPrice: row.dailyPrice, serviceFee: row.serviceFee, tax: row.tax,
    handedOverAt: row.handedOverAt?.toISOString() ?? null, returnedAt: row.returnedAt?.toISOString() ?? null,
  };
}

export async function listManagedOrders(page: number, { ownerId, storeId, query, status }: {
  ownerId?: string; storeId?: string; query?: string; status?: OrderStatus;
}) {
  const pageSize = 100;
  const now = new Date();
  const scope = ownerId || storeId ? { rentalItem: { ownerId, storeId } } : {};
  const filters: Prisma.RentalOrderWhereInput[] = [];
  if (status === "EXPIRED") {
    filters.push({ OR: [{ status }, { status: "PENDING_PAYMENT", paymentUrl: null, expiresAt: { lte: now } }] });
  } else if (status === "PENDING_PAYMENT") {
    filters.push({ status, OR: [{ paymentUrl: { not: null } }, { expiresAt: { gt: now } }] });
  } else if (status) {
    filters.push({ status });
  }
  if (query) {
    const contains = { contains: query, mode: "insensitive" as const };
    filters.push({ OR: [
      { id: contains },
      { user: { name: contains } },
      { rentalItem: { name: contains } },
      { rentalItem: { store: { name: contains } } },
    ] });
  }
  const database = db().rentalOrder;
  const [orders, counts] = await Promise.all([
    database.findMany({
      where: { ...scope, AND: filters },
      include: managedOrder,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize + 1,
    }),
    !ownerId && !storeId ? database.groupBy({ by: ["status"], _count: { _all: true } }) : undefined,
  ]);
  let overview: OrderOverview | undefined;
  if (counts) {
    const byStatus = new Map(counts.map(({ status, _count }) => [status, _count._all]));
    overview = {
      total: counts.reduce((total, row) => total + row._count._all, 0),
      ready: byStatus.get("PAID") ?? 0,
      rented: byStatus.get("IN_RENTAL") ?? 0,
      review: byStatus.get("PAYMENT_REVIEW") ?? 0,
    };
  }
  return { orders: orders.slice(0, pageSize).map(managedOrderDto), hasMore: orders.length > pageSize, overview };
}

function managedOrderScope(user: Account, id: string) {
  return { id, rentalItem: user.role === "ADMIN" ? undefined : { ownerId: user.id } };
}

export async function getManagedOrder(user: Account, id: string) {
  const order = await db().rentalOrder.findUnique({ where: managedOrderScope(user, id), include: managedOrder });
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan.");
  return managedOrderDto(order);
}

export async function cancelOrder(userId: string, id: string) {
  const changed = await db().rentalOrder.updateMany({
    where: { id, userId, status: "PENDING_PAYMENT", expiresAt: { gt: new Date() }, paymentUrl: null },
    data: { status: "CANCELLED" },
  });
  const order = await getOrder(userId, id);
  if (!changed.count && order.status !== "CANCELLED") {
    const message = order.status === "PENDING_PAYMENT" && order.hasPaymentSession
      ? "Sesi pembayaran sudah dibuka. Periksa pembayaran sebelum membuat pesanan baru."
      : "Pesanan ini sudah tidak bisa dibatalkan.";
    throw new ApiError(409, message);
  }
  return order;
}

export async function handoverOrder(user: Account, id: string, status: keyof typeof previousHandoverStatus) {
  const ownerId = user.role === "ADMIN" ? undefined : user.id;
  const scope = managedOrderScope(user, id);
  return db().$transaction(async (tx) => {
    const item = await tx.rentalOrder.findUnique({ where: scope, select: { rentalItemId: true } });
    if (!item || !await lockRentalListing(tx, item.rentalItemId, ownerId)) throw new ApiError(404, "Pesanan tidak ditemukan.");

    const order = await tx.rentalOrder.findUnique({ where: scope, include: managedOrder });
    if (!order) throw new ApiError(404, "Pesanan tidak ditemukan.");
    if (order.status === status) return managedOrderDto(order);
    if (order.status !== previousHandoverStatus[status]) throw new ApiError(409, "Status pesanan berubah. Muat ulang daftar pesanan.");

    const now = new Date();
    if (status === "IN_RENTAL") {
      const today = new Date(todayInJakarta());
      const end = order.returnDate > today ? order.returnDate : today;
      const ready = await tx.rentalUnit.findUnique({
        where: {
          id: order.rentalUnitId, active: true,
          orders: { none: { id: { not: id }, OR: [{ status: "IN_RENTAL" }, overlappingReservedOrders(today, end, now)] } },
          serviceBlocks: { none: { releasedAt: null, startDate: { lte: end }, endDate: { gte: today } } },
        },
        select: { id: true },
      });
      if (!ready) throw new ApiError(409, "Unit ini tidak aktif atau berbenturan dengan jadwal sewa atau servis.");
    }

    const change = status === "IN_RENTAL" ? { handedOverAt: now } : { returnedAt: now };
    const updated = await tx.rentalOrder.updateMany({
      where: { ...scope, status: previousHandoverStatus[status] },
      data: { status, ...change },
    });
    if (!updated.count) throw new ApiError(409, "Status pesanan berubah. Muat ulang daftar pesanan.");
    return managedOrderDto(await tx.rentalOrder.findUniqueOrThrow({ where: scope, include: managedOrder }));
  }, { isolationLevel: "ReadCommitted" });
}

function rentalServiceFee(service: string) {
  const option = rentalCheckout.services.find(({ value }) => value === service);
  if (!option) throw new ApiError(422, "Layanan penyewaan tidak tersedia.");
  return option.fee;
}

function rentalPrices(dailyPrice: number, days: number, serviceFee: number) {
  const subtotal = dailyPrice * days;
  const tax = rentalCheckout.tax;
  const total = subtotal + serviceFee + tax;
  if (total <= 0 || total > 2_147_483_647) throw new ApiError(422, "Total sewa berada di luar batas yang tersedia.");
  return { subtotal, tax, total };
}

export async function getRentalQuote(rentalItemId: string, { startDate, returnDate, service }: RentalQuoteSelection): Promise<RentalQuote> {
  const database = db();
  const item = await database.rentalItem.findUnique({ where: { id: rentalItemId, deletedAt: null }, select: { price: true } });
  if (!item) throw new ApiError(404, "Barang tidak ditemukan.");
  const start = new Date(startDate);
  const end = new Date(returnDate);
  const days = rentalDays(startDate, returnDate);
  const serviceFee = service === undefined ? null : rentalServiceFee(service);
  const { subtotal, tax, total } = rentalPrices(item.price, days, serviceFee ?? 0);
  await reconcileOverduePayments(rentalItemId, start, end);
  const availableUnits = await database.rentalUnit.count({ where: availableUnitsWhere(rentalItemId, start, end, new Date()) });
  return { available: availableUnits > 0, availableUnits, days, dailyPrice: item.price, subtotal, serviceFee, tax, total: serviceFee === null ? null : total };
}

export async function createOrder(userId: string, input: z.output<typeof createOrderSchema>) {
  const { rentalItemId, requestId, startDate, returnDate, service, ...customer } = input;
  const start = new Date(startDate);
  const end = new Date(returnDate);
  await reconcileOverduePayments(rentalItemId, start, end);

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await db().$transaction(async (tx) => {
        // Order creation and stock changes serialize on the listing before inspecting its units.
        const item = await lockRentalListing(tx, rentalItemId);
        const existing = await tx.rentalOrder.findUnique({ where: { userId_requestId: { userId, requestId } }, include: orderItem });
        if (existing) {
          if (existing.rentalItemId !== rentalItemId || existing.service !== service || +existing.startDate !== +start || +existing.returnDate !== +end) {
            throw new ApiError(409, "Gunakan permintaan baru untuk pilihan sewa yang berbeda.");
          }
          return { order: orderDto(existing), created: false };
        }

        if (startDate < todayInJakarta()) throw new ApiError(422, "Tanggal mulai sewa sudah lewat.");
        if (!item || item.deletedAt) throw new ApiError(404, "Barang tidak ditemukan.");
        const now = new Date();
        const unit = await tx.rentalUnit.findFirst({
          where: availableUnitsWhere(rentalItemId, start, end, now),
          orderBy: { number: "asc" },
          select: { id: true },
        });
        if (!unit) throw new ApiError(409, "Tidak ada unit tersedia untuk periode tersebut.");

        const dailyPrice = item.price;
        const serviceFee = rentalServiceFee(service);
        const { tax, total } = rentalPrices(dailyPrice, rentalDays(startDate, returnDate), serviceFee);
        const order = await tx.rentalOrder.create({ data: {
          userId, rentalItemId, rentalUnitId: unit.id, requestId, startDate: start, returnDate: end, service, dailyPrice,
          serviceFee, tax, total, customerData: encryptCustomerData(customer),
          expiresAt: new Date(now.getTime() + holdMinutes * 60_000),
        }, include: orderItem });
        await tx.basketItem.deleteMany({ where: { userId, rentalItemId } });
        return { order: orderDto(order), created: true };
      }, { isolationLevel: "ReadCommitted" });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || !["P2034", "P2002"].includes(error.code)) throw error;
    }
  }
  throw new ApiError(409, "Barang sedang diproses. Coba kirim ulang pesanan.");
}
