import { z } from "zod";
import { storeIdSchema } from "../validation";
import { isLocalProductImage, productStorageImage } from "./images";
import { categoryLabels } from "./types";

type CategoryCode = keyof typeof categoryLabels;
const categoryCodes = Object.keys(categoryLabels) as CategoryCode[];
const categoryByLabel = new Map(categoryCodes.map((code) => [categoryLabels[code], code] as const));
const image = z.string().trim().max(500, "Alamat foto terlalu panjang.")
  .refine((value) => isLocalProductImage(value) || productStorageImage(value) !== null, "Gunakan aset katalog atau tautan foto publik Supabase.")
  .transform((value) => productStorageImage(value)?.href ?? value);

export const maxUnitCount = 1_000;

export const createProductSchema = z.strictObject({
  name: z.string().trim().min(3, "Nama barang minimal 3 karakter.").max(100, "Nama barang terlalu panjang."),
  category: z.enum(Object.values(categoryLabels), "Pilih kategori barang yang valid.")
    .transform((label) => categoryByLabel.get(label)!),
  location: z.string().trim().min(3, "Isi lokasi barang.").max(140, "Lokasi terlalu panjang."),
  price: z.int("Tarif sewa harus berupa angka rupiah bulat.")
    .min(1, "Tarif sewa harus lebih dari nol.").max(2_147_483_647, "Tarif sewa terlalu tinggi."),
  unitCount: z.int("Jumlah unit harus berupa angka bulat.")
    .min(0, "Jumlah unit minimal 0.").max(maxUnitCount, `Jumlah unit maksimal ${maxUnitCount}.`).optional(),
  description: z.string().trim().min(10, "Deskripsi barang minimal 10 karakter.").max(2000, "Deskripsi terlalu panjang."),
  image,
  included: z.array(z.string().trim().min(1, "Isi nama kelengkapan.").max(100, "Nama kelengkapan terlalu panjang.")).max(12).optional(),
  keywords: z.string().trim().max(200, "Kata kunci terlalu panjang.").nullable().optional(),
  gallery: z.array(z.strictObject({
    src: image,
    alt: z.string().trim().min(1, "Isi deskripsi foto.").max(120, "Deskripsi foto terlalu panjang."),
  })).max(6, "Galeri maksimal 6 foto.").optional(),
});

export const updateProductSchema = createProductSchema.partial()
  .refine((input) => Object.keys(input).length > 0, "Kirim minimal satu kolom untuk diperbarui.");

export const createProductRequestSchema = createProductSchema.extend({ storeId: storeIdSchema.optional() });

export type ProductCreateInput = z.output<typeof createProductRequestSchema>;
export type ProductUpdateInput = z.output<typeof updateProductSchema>;
