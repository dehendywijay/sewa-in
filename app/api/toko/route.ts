import { connection } from "next/server";
import { z } from "zod";
import { searchSchema } from "@/lib/catalog/search";
import { createStoreSchema } from "@/lib/catalog/store-input";
import { requireAdmin } from "@/lib/server/auth";
import { listRentalStores } from "@/lib/server/catalog";
import { api, body, json } from "@/lib/server/http";
import { createStore, listManagedStores } from "@/lib/server/stores";

export async function GET(request: Request) {
  await connection();
  return api(async () => {
    const params = new URL(request.url).searchParams;
    const scope = z.enum(["public", "all"], "Lingkup toko tidak valid.").parse(params.get("scope") ?? "public");
    if (scope === "all") {
      await requireAdmin();
      return json({ stores: await listManagedStores() });
    }
    const { q, category } = searchSchema.parse({ q: params.get("q") ?? "", category: params.get("category") ?? "Semua" });
    return json({ stores: await listRentalStores(q, category) });
  });
}

export function POST(request: Request) {
  return api(async () => {
    await requireAdmin();
    const input = createStoreSchema.parse(await body(request));
    return json({ store: await createStore(input) }, 201);
  });
}
