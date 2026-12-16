import "server-only";
import { Prisma } from "@/app/generated/prisma/client";
import { addCalendarDays, calendarMonthDates, lastCalendarDate } from "@/lib/calendar-dates";
import { maxUnitCount } from "@/lib/catalog/product-input";
import type { UnitServiceInput } from "@/lib/catalog/unit-input";
import type { ManagedRentalUnit } from "@/lib/contracts";
import { maxRentalDays, todayInJakarta, type RentalCalendarSelection } from "@/lib/validation";
import { db } from "./db";
import { ApiError } from "./http";
import { reconcileOverduePayments } from "./payments";

function reservedRentalOrders(now: Date): Prisma.RentalOrderWhereInput {
  return {
    OR: [
      { status: { in: ["PAID", "IN_RENTAL", "PAYMENT_REVIEW"] } },
      { status: "PENDING_PAYMENT", OR: [{ expiresAt: { gt: now } }, { paymentUrl: { not: null } }] },
    ],
  };
}

export function overlappingReservedOrders(start: Date, end: Date, now: Date): Prisma.RentalOrderWhereInput {
  const today = new Date(todayInJakarta());
  return { OR: [
    { ...reservedRentalOrders(now), startDate: { lte: end }, returnDate: { gte: start } },
    // A checked-out unit also blocks early handovers and overdue rentals until it is returned.
    { status: "IN_RENTAL", OR: [{ returnDate: { gte: start } }, { returnDate: { lt: today } }] },
  ] };
}

function overlappingServiceBlocks(start: Date, end: Date): Prisma.RentalUnitServiceWhereInput {
  return { releasedAt: null, startDate: { lte: end }, endDate: { gte: start } };
}

export function availableUnitsWhere(rentalItemId: string, start: Date, end: Date, now: Date): Prisma.RentalUnitWhereInput {
  return {
    rentalItemId,
    active: true,
    orders: { none: overlappingReservedOrders(start, end, now) },
    serviceBlocks: { none: overlappingServiceBlocks(start, end) },
  };
}

export async function getRentalCalendar(rentalItemId: string, { month, startDate }: RentalCalendarSelection) {
  const today = todayInJakarta();
  const min = startDate ? addCalendarDays(startDate, 1) : today;
  const max = startDate ? addCalendarDays(startDate, maxRentalDays) : addCalendarDays(lastCalendarDate, -1);
  const dates = calendarMonthDates(month).filter((date) => date >= min && date <= max && date !== startDate);
  if (!dates.length) return [];

  const start = new Date(startDate ?? dates[0]);
  const last = dates[dates.length - 1];
  const end = new Date(startDate ? last : addCalendarDays(last, 1));
  await reconcileOverduePayments(rentalItemId, start, end);
  const listing = await db().rentalItem.findUnique({
    where: { id: rentalItemId, deletedAt: null },
    select: { units: { where: { active: true }, select: {
      orders: {
        where: overlappingReservedOrders(start, end, new Date()),
        select: { status: true, startDate: true, returnDate: true },
      },
      serviceBlocks: {
        where: overlappingServiceBlocks(start, end), select: { startDate: true, endDate: true },
      },
    } } },
  });
  if (!listing) throw new ApiError(404, "Barang tidak ditemukan.");

  const todayDate = new Date(today);
  const schedules = listing.units.map((unit) => [
    ...unit.serviceBlocks,
    ...unit.orders.map((order) => ({
      startDate: order.status === "IN_RENTAL" ? todayDate : order.startDate,
      endDate: order.status === "IN_RENTAL" && order.returnDate < todayDate ? end : order.returnDate,
    })),
  ]);
  return dates.filter((date) => {
    const from = startDate ? start : new Date(date);
    const through = new Date(startDate ? date : addCalendarDays(date, 1));
    return schedules.some((blocks) => blocks.every((block) => block.endDate < from || block.startDate > through));
  });
}

export async function lockRentalListing(tx: Prisma.TransactionClient, id: string, ownerId?: string) {
  const owner = ownerId ? Prisma.sql`AND "ownerId" = ${ownerId}` : Prisma.empty;
  const [item] = await tx.$queryRaw<{ price: number; deletedAt: Date | null }[]>`
    SELECT "price", "deletedAt" FROM "RentalItem" WHERE "id" = ${id} ${owner} FOR UPDATE
  `;
  return item;
}

function canDeactivateUnit(): Prisma.RentalUnitWhereInput {
  const today = new Date(todayInJakarta());
  return { orders: { none: { OR: [
    { status: "IN_RENTAL" },
    { ...reservedRentalOrders(new Date()), returnDate: { gte: today } },
  ] } } };
}

// The caller holds the listing row lock until these changes commit.
export async function resizeRentalStock(tx: Prisma.TransactionClient, rentalItemId: string, unitCount: number) {
  const units = await tx.rentalUnit.findMany({
    where: { rentalItemId },
    select: { id: true, active: true, number: true },
    orderBy: { number: "asc" },
  });
  const inactive = units.filter((unit) => !unit.active);
  const added = unitCount - (units.length - inactive.length);
  if (added === 0) return;

  if (added > 0) {
    const reactivated = inactive.slice(0, added);
    if (reactivated.length) {
      await tx.rentalUnit.updateMany({
        where: { id: { in: reactivated.map(({ id }) => id) } },
        data: { active: true },
      });
    }
    const lastNumber = units.at(-1)?.number ?? 0;
    const newUnits = added - reactivated.length;
    if (newUnits) {
      await tx.rentalUnit.createMany({
        data: Array.from({ length: newUnits }, (_, index) => ({ rentalItemId, number: lastNumber + index + 1 })),
      });
    }
    return;
  }

  const canDeactivate = await tx.rentalUnit.findMany({
    where: {
      rentalItemId,
      active: true,
      ...canDeactivateUnit(),
    },
    select: { id: true },
    orderBy: { number: "desc" },
    take: -added,
  });
  if (canDeactivate.length < -added) {
    throw new ApiError(409, "Stok masih dipakai oleh pesanan aktif.", {
      unitCount: "Pilih jumlah yang menyisakan semua unit dengan pesanan aktif.",
    });
  }
  await tx.rentalUnit.updateMany({
    where: { id: { in: canDeactivate.map(({ id }) => id) } },
    data: { active: false },
  });
}

function unitDetails(today: Date) {
  return {
    id: true, number: true, active: true,
    serviceBlocks: {
      where: { releasedAt: null, endDate: { gte: today } },
      select: { id: true, startDate: true, endDate: true, note: true },
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
    },
  } satisfies Prisma.RentalUnitSelect;
}

function unitDto({ serviceBlocks, ...unit }: Prisma.RentalUnitGetPayload<{ select: ReturnType<typeof unitDetails> }>): ManagedRentalUnit {
  return {
    ...unit,
    serviceBlocks: serviceBlocks.map(({ startDate, endDate, ...block }) => ({
      ...block, startDate: startDate.toISOString().slice(0, 10), endDate: endDate.toISOString().slice(0, 10),
    })),
  };
}

export async function listPartnerUnits(ownerId: string, rentalItemId: string) {
  const item = await db().rentalItem.findUnique({
    where: { id: rentalItemId, ownerId, deletedAt: null },
    select: { units: { select: unitDetails(new Date(todayInJakarta())), orderBy: { number: "asc" } } },
  });
  if (!item) throw new ApiError(404, "Barang tidak ditemukan.");
  return item.units.map(unitDto);
}

async function withPartnerStock<T>(ownerId: string, rentalItemId: string, work: (tx: Prisma.TransactionClient) => Promise<T>) {
  return db().$transaction(async (tx) => {
    const listing = await lockRentalListing(tx, rentalItemId, ownerId);
    if (!listing || listing.deletedAt) throw new ApiError(404, "Barang tidak ditemukan.");
    return work(tx);
  }, { isolationLevel: "ReadCommitted" });
}

async function partnerUnit(tx: Prisma.TransactionClient, rentalItemId: string, id: string) {
  const unit = await tx.rentalUnit.findUnique({ where: { id, rentalItemId }, select: unitDetails(new Date(todayInJakarta())) });
  if (!unit) throw new ApiError(404, "Unit tidak ditemukan.");
  return unitDto(unit);
}

export async function addPartnerUnit(ownerId: string, rentalItemId: string, requestId: string) {
  return withPartnerStock(ownerId, rentalItemId, async (tx) => {
    const existing = await tx.rentalUnit.findUnique({ where: { id: requestId }, select: { rentalItemId: true } });
    if (existing) {
      if (existing.rentalItemId !== rentalItemId) throw new ApiError(409, "Gunakan permintaan baru untuk listing ini.");
      return partnerUnit(tx, rentalItemId, requestId);
    }
    const last = await tx.rentalUnit.findFirst({ where: { rentalItemId }, orderBy: { number: "desc" }, select: { number: true } });
    const number = (last?.number ?? 0) + 1;
    if (number > maxUnitCount) throw new ApiError(409, `Listing sudah memiliki ${maxUnitCount} unit terdaftar.`);
    const unit = await tx.rentalUnit.create({
      data: { id: requestId, rentalItemId, number },
      select: unitDetails(new Date(todayInJakarta())),
    });
    return unitDto(unit);
  });
}

export async function setPartnerUnitActive(ownerId: string, rentalItemId: string, id: string, active: boolean) {
  return withPartnerStock(ownerId, rentalItemId, async (tx) => {
    const unit = await partnerUnit(tx, rentalItemId, id);
    if (unit.active === active) return unit;
    const updated = await tx.rentalUnit.updateMany({
      where: { id, rentalItemId, ...(active ? {} : canDeactivateUnit()) },
      data: { active },
    });
    if (!updated.count) throw new ApiError(409, "Unit masih dipakai oleh pesanan aktif.");
    return { ...unit, active };
  });
}

export async function scheduleUnitService(ownerId: string, rentalItemId: string, id: string, input: UnitServiceInput) {
  return withPartnerStock(ownerId, rentalItemId, async (tx) => {
    const unit = await partnerUnit(tx, rentalItemId, id);
    if (input.startDate < todayInJakarta()) throw new ApiError(422, "Tanggal mulai servis sudah lewat.");
    const startDate = new Date(input.startDate);
    const endDate = new Date(input.endDate);
    const conflict = await tx.rentalOrder.findFirst({
      where: { rentalUnitId: id, ...overlappingReservedOrders(startDate, endDate, new Date()) },
      select: { id: true },
    });
    if (conflict) throw new ApiError(409, "Jadwal servis berbenturan dengan pesanan aktif pada unit ini.");
    const overlapping = unit.serviceBlocks.find((block) => block.startDate <= input.endDate && block.endDate >= input.startDate);
    if (overlapping) {
      if (overlapping.startDate === input.startDate && overlapping.endDate === input.endDate && overlapping.note === (input.note || null)) return unit;
      throw new ApiError(409, "Unit ini sudah memiliki jadwal servis pada rentang tersebut.");
    }
    await tx.rentalUnitService.create({ data: { rentalUnitId: id, startDate, endDate, note: input.note || null } });
    return partnerUnit(tx, rentalItemId, id);
  });
}

export async function releaseUnitService(ownerId: string, rentalItemId: string, id: string, blockId: string) {
  return withPartnerStock(ownerId, rentalItemId, async (tx) => {
    await partnerUnit(tx, rentalItemId, id);
    const block = await tx.rentalUnitService.findUnique({
      where: { id: blockId, rentalUnitId: id }, select: { endDate: true, releasedAt: true },
    });
    if (!block) throw new ApiError(404, "Jadwal servis tidak ditemukan.");
    if (!block.releasedAt) {
      if (block.endDate < new Date(todayInJakarta())) throw new ApiError(409, "Jadwal servis sudah lewat.");
      await tx.rentalUnitService.update({ where: { id: blockId }, data: { releasedAt: new Date() } });
    }
    return partnerUnit(tx, rentalItemId, id);
  });
}
