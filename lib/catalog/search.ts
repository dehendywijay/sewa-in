import { z } from "zod";
import { categories, type Category, type RentalItem } from "./types";

export const maximumSearchLength = 100;
export const searchSchema = z.object({
  q: z.string().trim().max(maximumSearchLength, "Kata kunci pencarian terlalu panjang."),
  category: z.enum(categories, "Kategori barang tidak valid."),
});

export function searchWords(query: string) {
  return query.toLocaleLowerCase("id-ID").split(/\s+/).filter(Boolean);
}

export function filterRentals<T extends RentalItem>(rentals: readonly T[], query: string, category: Category) {
  const words = searchWords(query);
  return rentals.filter((item) => {
    const searchable = `${item.name} ${item.category} ${item.location} ${item.keywords ?? ""}`.toLocaleLowerCase("id-ID");
    return (category === "Semua" || item.category === category) && words.every((word) => searchable.includes(word));
  });
}
