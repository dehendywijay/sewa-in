import { z } from "zod";
import type { ProductPhoto } from "./types";

export const maxProductPhotoBytes = 4 * 1024 * 1024;
export const maxGalleryPhotos = 6;
export const productPhotoFormats = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" } as const;
const mimeTypes = Object.keys(productPhotoFormats);
export const productPhotoAccept = mimeTypes.join(",");
export const productPhotoHint = "JPG, PNG, atau WebP, maksimal 4 MB.";
export const galleryAltSchema = z.string().trim().min(1, "Isi deskripsi foto.").max(120, "Deskripsi foto terlalu panjang.");

const file = z.file("Pilih foto terlebih dahulu.")
  .min(1, "File foto kosong. Pilih foto lain.")
  .max(maxProductPhotoBytes, "Ukuran foto maksimal 4 MB.")
  .mime(mimeTypes, "Pilih foto JPG, PNG, atau WebP.");

export const uploadProductPhotoSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("cover"), file }),
  z.strictObject({ kind: z.literal("gallery"), file, alt: galleryAltSchema }),
]);

export type UploadProductPhoto = z.output<typeof uploadProductPhotoSchema>;
export type ProductImages = { image: string; gallery: ProductPhoto[] };
