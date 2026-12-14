import { z } from "zod";
import { loginSchema } from "../validation";

export const storeLimits = { name: 100, location: 140, description: 2000, openingHours: 120 };

function optionalText(limit: number, message: string) {
  return z.string().trim().max(limit, message).transform((value) => value || null).nullable().optional();
}

const storeProfileSchema = z.strictObject({
  name: z.string().trim().min(3, "Nama toko minimal 3 karakter.").max(storeLimits.name, "Nama toko terlalu panjang."),
  location: optionalText(storeLimits.location, "Lokasi toko terlalu panjang."),
  description: optionalText(storeLimits.description, "Deskripsi toko terlalu panjang."),
  openingHours: optionalText(storeLimits.openingHours, "Jam operasional terlalu panjang."),
});

export const createStoreSchema = storeProfileSchema.extend({ ownerEmail: loginSchema.shape.email });
export const updateStoreSchema = storeProfileSchema.partial()
  .refine((input) => Object.keys(input).length > 0, "Kirim minimal satu kolom untuk diperbarui.");
