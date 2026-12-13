import { connection } from "next/server";
import { getRental } from "@/lib/server/catalog";
import { ApiError, api, json } from "@/lib/server/http";
import { itemIdSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: RouteContext<"/api/barang/[id]">) {
  await connection();
  return api(async () => {
    const { id } = await params;
    const item = itemIdSchema.safeParse(id).success ? await getRental(id) : null;
    if (!item) throw new ApiError(404, "Barang tidak ditemukan.");
    return json({ item });
  });
}
