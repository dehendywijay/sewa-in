import { connection } from "next/server";
import { updateStoreSchema } from "@/lib/catalog/store-input";
import { requireAdmin } from "@/lib/server/auth";
import { api, body, json } from "@/lib/server/http";
import { getManagedStore, updateStore } from "@/lib/server/stores";
import { storeIdSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: RouteContext<"/api/toko/[id]">) {
  await connection();
  return api(async () => {
    await requireAdmin();
    const { id } = await params;
    return json({ store: await getManagedStore(storeIdSchema.parse(id)) });
  });
}

export function PATCH(request: Request, { params }: RouteContext<"/api/toko/[id]">) {
  return api(async () => {
    await requireAdmin();
    const { id } = await params;
    const input = updateStoreSchema.parse(await body(request));
    return json({ store: await updateStore(storeIdSchema.parse(id), input) });
  });
}
