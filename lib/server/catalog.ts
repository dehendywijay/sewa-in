import "server-only";
import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import { cache } from "react";
import { Prisma } from "@/app/generated/prisma/client";
import { catalogStorageOrigin, isLocalProductImage, productStorageImage } from "@/lib/catalog/images";
import type { ProductCreateInput, ProductUpdateInput } from "@/lib/catalog/product-input";
import { searchWords } from "@/lib/catalog/search";
import { categoryLabels, type Category, type RentalItem, type RentalStoreListing } from "@/lib/catalog/types";
import type { Account, ManagedRentalItem } from "@/lib/contracts";
import { db } from "./db";
import { ApiError } from "./http";
import { resizeRentalStock } from "./stock";

const productDetails = {
  store: { select: { id: true, name: true } },
  gallery: { orderBy: { position: "asc" } },
  reviews: { orderBy: { createdAt: "desc" }, take: 30, include: { author: { select: { name: true } } } },
  _count: { select: { units: { where: { active: true } } } },
} satisfies Prisma.RentalItemInclude;

export function productDto(item: Prisma.RentalItemGetPayload<{ include: typeof productDetails }>): RentalItem {
  return {
    id: item.id, name: item.name, category: categoryLabels[item.category], image: item.image,
    location: item.location, price: item.price, description: item.description, included: item.included,
    store: item.store,
    unitCount: item._count.units,
    keywords: item.keywords ?? undefined,
    gallery: item.gallery.map(({ src, alt }) => ({ src, alt })),
    reviews: item.reviews.map(({ id, author, rating, comment }) => ({ id, author: author.name, rating, comment })),
  };
}

export async function listRentals(storeId?: string) {
  return (await db().rentalItem.findMany({ where: { deletedAt: null, storeId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], include: productDetails })).map(productDto);
}

export async function listRentalStores(query = "", category: Category = "Semua"): Promise<RentalStoreListing[]> {
  const words = searchWords(query);
  const stores = await db().rentalStore.findMany({
    where: { items: { some: { deletedAt: null } } },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      location: true,
      items: {
        where: { deletedAt: null },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { name: true, category: true, image: true, location: true, keywords: true },
      },
    },
  });

  return stores.flatMap(({ items, ...store }) => {
    const cover = items.find((item) => {
      const label = categoryLabels[item.category];
      if (category !== "Semua" && label !== category) return false;
      const searchable = [store.name, store.location, item.name, label, item.location, item.keywords].join(" ").toLocaleLowerCase("id-ID");
      return words.every((word) => searchable.includes(word));
    });

    return cover ? [{ ...store, image: cover.image, itemCount: items.length }] : [];
  });
}

export const getRental = cache(async (id: string) => {
  const item = await db().rentalItem.findUnique({ where: { id, deletedAt: null }, include: productDetails });
  return item ? productDto(item) : null;
});

export const getRentalStore = cache(async (id: string) => db().rentalStore.findUnique({
  where: { id },
  select: {
    name: true,
    location: true,
    description: true,
    openingHours: true,
    items: {
      where: { deletedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, name: true, image: true, location: true, price: true },
    },
  },
}));

export async function getBasket(userId: string) {
  const entries = await db().basketItem.findMany({ where: { userId, rentalItem: { deletedAt: null } }, orderBy: { createdAt: "asc" }, include: { rentalItem: { include: productDetails } } });
  return entries.map(({ rentalItem }) => productDto(rentalItem));
}

export async function lockActiveRental(tx: Prisma.TransactionClient, id: string) {
  // Keep the item active until the current write finishes.
  const [item] = await tx.$queryRaw<{ ownerId: string; price: number }[]>`
    SELECT "ownerId", "price"
    FROM "RentalItem"
    WHERE "id" = ${id} AND "deletedAt" IS NULL
    FOR SHARE
  `;
  if (!item) throw new ApiError(404, "Barang tidak ditemukan.");
  return item;
}

export async function listManagedRentals(user: Account, scope: "mine" | "all", storeId?: string): Promise<ManagedRentalItem[]> {
  if (scope === "all" && user.role !== "ADMIN") throw new ApiError(403, "Akses admin diperlukan.");
  const items = await db().rentalItem.findMany({
    where: { storeId, ...(scope === "mine" ? { ownerId: user.id } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    include: productDetails,
  });
  return items.map((item) => ({ ...productDto(item), ownerId: item.ownerId, deletedAt: item.deletedAt?.toISOString() ?? null }));
}

async function verifyProductImages({ image, gallery }: ProductUpdateInput) {
  const origin = catalogStorageOrigin(process.env.DATABASE_URL);
  const images = [
    ...(image ? [{ field: "image", value: image }] : []),
    ...(gallery ?? []).map(({ src }) => ({ field: "gallery", value: src })),
  ];
  for (const { field, value } of images) {
    const valid = isLocalProductImage(value)
      ? await stat(resolve("public", value.slice(1))).then((file) => file.isFile()).catch(() => false)
      : origin !== null && productStorageImage(value)?.origin === origin;
    if (!valid) throw new ApiError(422, "Periksa alamat foto barang.", { [field]: "Gunakan aset katalog yang tersedia atau foto publik dari proyek Supabase ini." });
  }
}

function managedItemWhere(user: Account, id: string) {
  return { id, deletedAt: null, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) };
}

function handleMissingItem(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    throw new ApiError(404, "Barang tidak ditemukan.");
  }
  throw error;
}

export async function createProduct(user: Account, input: ProductCreateInput) {
  const { storeId, gallery, unitCount = 1, ...fields } = input;
  if (storeId && user.role !== "ADMIN") throw new ApiError(403, "Akses admin diperlukan untuk memilih toko.");
  await verifyProductImages(input);
  const item = await db().$transaction(async (tx) => {
    if (!storeId) {
      await tx.rentalStore.createMany({ data: [{ ownerId: user.id, name: `Toko ${user.name}` }], skipDuplicates: true });
    }
    const store = await tx.rentalStore.findUnique({
      where: storeId ? { id: storeId } : { ownerId: user.id },
      select: { id: true, ownerId: true },
    });
    if (!store) throw new ApiError(404, "Toko tidak ditemukan.");
    return tx.rentalItem.create({
      data: {
        ...fields, ownerId: store.ownerId, storeId: store.id,
        gallery: { create: gallery?.map((photo, position) => ({ ...photo, position })) },
        units: unitCount ? { createMany: { data: Array.from({ length: unitCount }, (_, index) => ({ number: index + 1 })) } } : undefined,
      },
      include: productDetails,
    });
  });
  return productDto(item);
}

export async function updateProduct(user: Account, id: string, input: ProductUpdateInput) {
  await verifyProductImages(input);
  const { gallery, unitCount, ...fields } = input;
  const item = await db().$transaction(async (tx) => {
    await tx.rentalItem.update({ where: managedItemWhere(user, id), data: { ...fields, updatedAt: new Date() }, select: { id: true } });
    if (unitCount !== undefined) await resizeRentalStock(tx, id, unitCount);
    if (gallery !== undefined) {
      await tx.productPhoto.deleteMany({ where: { rentalItemId: id } });
      if (gallery.length) await tx.productPhoto.createMany({ data: gallery.map((photo, position) => ({ ...photo, position, rentalItemId: id })) });
    }
    return tx.rentalItem.findUniqueOrThrow({ where: { id }, include: productDetails });
  }).catch(handleMissingItem);
  return productDto(item);
}

export async function archiveProduct(user: Account, id: string) {
  await db().$transaction(async (tx) => {
    await tx.rentalItem.update({ where: managedItemWhere(user, id), data: { deletedAt: new Date() }, select: { id: true } });
    await tx.basketItem.deleteMany({ where: { rentalItemId: id } });
  }).catch(handleMissingItem);
}
