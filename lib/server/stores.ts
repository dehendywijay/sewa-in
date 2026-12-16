import "server-only";
import { Prisma } from "@/app/generated/prisma/client";
import type { createStoreSchema, updateStoreSchema } from "@/lib/catalog/store-input";
import type { ManagedRentalStore } from "@/lib/contracts";
import type { z } from "zod";
import { db } from "./db";
import { ApiError } from "./http";

const storeFields = {
  id: true,
  name: true,
  location: true,
  description: true,
  openingHours: true,
  owner: { select: { name: true, email: true } },
  _count: { select: { items: { where: { deletedAt: null } } } },
} satisfies Prisma.RentalStoreSelect;

function storeDto({ _count, ...store }: Prisma.RentalStoreGetPayload<{ select: typeof storeFields }>): ManagedRentalStore {
  return { ...store, activeItemCount: _count.items };
}

export async function listManagedStores() {
  const stores = await db().rentalStore.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }], select: storeFields });
  return stores.map(storeDto);
}

export async function getManagedStore(id: string) {
  const store = await db().rentalStore.findUnique({ where: { id }, select: storeFields });
  if (!store) throw new ApiError(404, "Toko tidak ditemukan.");
  return storeDto(store);
}

export function getPartnerStore(ownerId: string) {
  return db().rentalStore.findUnique({ where: { ownerId }, select: { id: true, name: true } });
}

export async function createStore({ ownerEmail, ...fields }: z.output<typeof createStoreSchema>) {
  const owner = await db().user.findUnique({ where: { email: ownerEmail }, select: { id: true } });
  if (!owner) throw new ApiError(422, "Akun pemilik belum terdaftar.", { ownerEmail: "Gunakan email dari akun yang sudah terdaftar." });

  try {
    return storeDto(await db().rentalStore.create({ data: { ...fields, ownerId: owner.id }, select: storeFields }));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "Akun ini sudah memiliki toko.", { ownerEmail: "Setiap akun memiliki satu toko." });
    }
    throw error;
  }
}

export async function updateStore(id: string, input: z.output<typeof updateStoreSchema>) {
  try {
    return storeDto(await db().rentalStore.update({ where: { id }, data: input, select: storeFields }));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new ApiError(404, "Toko tidak ditemukan.");
    }
    throw error;
  }
}
