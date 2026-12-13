import { connection } from "next/server";
import { z } from "zod";
import { createProductSchema } from "@/lib/catalog/product-input";
import { requireUser } from "@/lib/server/auth";
import { createProduct, listManagedRentals, listRentals } from "@/lib/server/catalog";
import { api, body, json } from "@/lib/server/http";
import { filterRentals, searchSchema } from "@/lib/catalog/search";

export async function GET(request: Request) {
  await connection();
  return api(async () => {
    const params = new URL(request.url).searchParams;
    const { q, category } = searchSchema.parse({ q: params.get("q") ?? "", category: params.get("category") ?? "Semua" });
    const scope = z.enum(["public", "mine", "all"], "Lingkup katalog tidak valid.").parse(params.get("scope") ?? "public");
    const items = scope === "public" ? await listRentals() : await listManagedRentals(await requireUser(), scope);
    return json({ items: filterRentals(items, q, category) });
  });
}

export function POST(request: Request) {
  return api(async () => {
    const user = await requireUser();
    const input = createProductSchema.parse(await body(request));
    return json({ item: await createProduct(user.id, input) }, 201);
  });
}
