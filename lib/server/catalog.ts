import "server-only";
import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import { cache } from "react";
import { Prisma } from "@/app/generated/prisma/client";
import { catalogStorageOrigin, isLocalProductImage, productStorageImage } from "@/lib/catalog/images";
import type { ProductCreateInput, ProductUpdateInput } from "@/lib/catalog/product-input";
import { categoryLabels, type RentalItem } from "@/lib/catalog/types";
import type { Account } from "@/lib/contracts";
import { db } from "./db";
import { ApiError } from "./http";

const productDetails = {
  gallery: { orderBy: { position: "asc" } },
  reviews: { orderBy: { createdAt: "desc" }, take: 30, include: { author: { select: { name: true } } } },
} satisfies Prisma.RentalItemInclude;

export function productDto(item: Prisma.RentalItemGetPayload<{ include: typeof productDetails }>): RentalItem {
  return {
    id: item.id, name: item.name, category: categoryLabels[item.category], image: item.image,
    location: item.location, price: item.price, description: item.description, included: item.included,
    keywords: item.keywords ?? undefined,
    gallery: item.gallery.map(({ src, alt }) => ({ src, alt })),
    reviews: item.reviews.map(({ id, author, rating, comment }) => ({ id, author: author.name, rating, comment })),
  };
}

export async function listRentals() {
  return (await db().rentalItem.findMany({ where: { deletedAt: null }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], include: productDetails })).map(productDto);
}

export const getRental = cache(async (id: string) => {
  const item = await db().rentalItem.findUnique({ where: { id, deletedAt: null }, include: productDetails });
  return item ? productDto(item) : null;
});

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

export async function listManagedRentals(user: Account, scope: "mine" | "all") {
  if (scope === "all" && user.role !== "ADMIN") throw new ApiError(403, "Akses admin diperlukan.");
  const items = await db().rentalItem.findMany({
    where: scope === "mine" ? { ownerId: user.id } : {},
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    include: productDetails,
  });
  return items.map((item) => ({ ...productDto(item), ownerId: item.ownerId, deletedAt: item.deletedAt }));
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

export async function createProduct(ownerId: string, input: ProductCreateInput) {
  await verifyProductImages(input);
  const { gallery, ...fields } = input;
  const item = await db().rentalItem.create({
    data: { ...fields, ownerId, gallery: { create: gallery?.map((photo, position) => ({ ...photo, position })) } },
    include: productDetails,
  });
  return productDto(item);
}

export async function updateProduct(user: Account, id: string, input: ProductUpdateInput) {
  await verifyProductImages(input);
  const { gallery, ...fields } = input;
  const item = await db().$transaction(async (tx) => {
    await tx.rentalItem.update({ where: managedItemWhere(user, id), data: { ...fields, updatedAt: new Date() }, select: { id: true } });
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
