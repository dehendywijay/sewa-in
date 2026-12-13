import { connection } from "next/server";
import { listRentals } from "@/lib/server/catalog";
import { api, json } from "@/lib/server/http";
import { filterRentals, searchSchema } from "@/lib/catalog/search";

export async function GET(request: Request) {
  await connection();
  return api(async () => {
    const params = new URL(request.url).searchParams;
    const { q, category } = searchSchema.parse({ q: params.get("q") ?? "", category: params.get("category") ?? "Semua" });
    return json({ items: filterRentals(await listRentals(), q, category) });
  });
}
