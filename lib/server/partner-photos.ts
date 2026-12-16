import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { catalogStorageOrigin, productPhotoBucket, publicProductPhotoPath } from "@/lib/catalog/images";
import { maxGalleryPhotos, productPhotoFormats, type ProductImages, type UploadProductPhoto } from "@/lib/catalog/photo-input";
import { db } from "./db";
import { ApiError } from "./http";
import { lockRentalListing } from "./stock";

export async function requireOwnedPhotoListing(ownerId: string, id: string) {
  const listing = await db().rentalItem.findUnique({
    where: { id, ownerId, deletedAt: null },
    select: { id: true },
  });
  if (!listing) throw new ApiError(404, "Barang tidak ditemukan.");
}

async function preparePhoto(file: File) {
  try {
    const image = sharp(await file.arrayBuffer(), { limitInputPixels: 25_000_000 });
    const { format } = await image.metadata();
    if (format !== productPhotoFormats[file.type as keyof typeof productPhotoFormats]) throw new Error("Invalid image type");
    return await image.rotate().resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 }).toBuffer();
  } catch {
    const message = "Foto tidak dapat dibaca atau melebihi 25 megapiksel.";
    throw new ApiError(422, message, { file: message });
  }
}

async function saveStoragePhoto(origin: string, secret: string, path: string, bytes: Buffer) {
  const result = await fetch(`${origin}/storage/v1/object/${productPhotoBucket}/${path}`, {
    method: "POST",
    headers: { apikey: secret, "Content-Type": "image/webp", "Cache-Control": "max-age=31536000", "x-upsert": "false" },
    body: new Uint8Array(bytes),
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (result?.ok) return;
  const error = await result?.json().catch(() => null);
  if (result?.status === 409 || String(error?.statusCode) === "409") return;
  throw new ApiError(503, "Foto belum bisa disimpan ke Supabase. Coba lagi nanti.");
}

export async function uploadPartnerPhoto(ownerId: string, id: string, input: UploadProductPhoto): Promise<ProductImages> {
  const origin = catalogStorageOrigin(process.env.DATABASE_URL);
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!origin || !secret) throw new ApiError(503, "Penyimpanan foto belum dikonfigurasi.");
  const bytes = await preparePhoto(input.file);
  const hash = createHash("sha256").update(bytes).digest("hex");
  const path = `listings/${id}/${hash}.webp`;
  const src = origin + publicProductPhotoPath + path;

  return db().$transaction(async (tx) => {
    // This lock also serializes uploads with catalog edits and archive operations.
    const locked = await lockRentalListing(tx, id, ownerId);
    if (!locked || locked.deletedAt) throw new ApiError(404, "Barang tidak ditemukan.");
    const item = await tx.rentalItem.findUniqueOrThrow({
      where: { id },
      select: { image: true, gallery: { select: { src: true, alt: true, position: true }, orderBy: { position: "asc" } } },
    });
    const gallery = item.gallery.map(({ src, alt }) => ({ src, alt }));

    if (input.kind === "cover") {
      if (item.image === src) return { image: item.image, gallery };
      await saveStoragePhoto(origin, secret, path, bytes);
      await tx.rentalItem.update({ where: { id }, data: { image: src } });
      return { image: src, gallery };
    }

    if (gallery.some((photo) => photo.src === src)) return { image: item.image, gallery };
    if (gallery.length >= maxGalleryPhotos) throw new ApiError(409, `Galeri maksimal ${maxGalleryPhotos} foto.`);
    await saveStoragePhoto(origin, secret, path, bytes);
    const photo = { src, alt: input.alt };
    const position = (item.gallery.at(-1)?.position ?? -1) + 1;
    await tx.productPhoto.create({ data: { ...photo, position, rentalItemId: id } });
    return { image: item.image, gallery: [...gallery, photo] };
  }, { timeout: 15_000, isolationLevel: "ReadCommitted" });
}
