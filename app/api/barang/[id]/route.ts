import { connection } from "next/server";
import { updateProductSchema } from "@/lib/catalog/product-input";
import { requireUser } from "@/lib/server/auth";
import { archiveProduct, getRental, updateProduct } from "@/lib/server/catalog";
import { ApiError, api, body, json, sameOrigin } from "@/lib/server/http";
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

export function PATCH(request: Request, { params }: RouteContext<"/api/barang/[id]">) {
  return api(async () => {
    const user = await requireUser();
    const { id } = await params;
    const input = updateProductSchema.parse(await body(request));
    return json({ item: await updateProduct(user, itemIdSchema.parse(id), input) });
  });
}

export function DELETE(request: Request, { params }: RouteContext<"/api/barang/[id]">) {
  return api(async () => {
    sameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    await archiveProduct(user, itemIdSchema.parse(id));
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  });
}
