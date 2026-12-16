import { connection } from "next/server";
import { z } from "zod";
import { RentalOrderStatus } from "@/app/generated/prisma/enums";
import { createOrderSchema, storeIdSchema } from "@/lib/validation";
import { requireUser } from "@/lib/server/auth";
import { ApiError, api, body, json } from "@/lib/server/http";
import { createOrder, listManagedOrders, listOrders } from "@/lib/server/orders";

export async function GET(request: Request) {
  await connection();
  return api(async () => {
    const query = new URL(request.url).searchParams;
    const scope = z.enum(["mine", "all", "store"]).parse(query.get("scope") ?? "mine");
    const user = await requireUser();
    if (scope === "mine") return json({ orders: await listOrders(user.id) });
    if (scope === "all" && user.role !== "ADMIN") throw new ApiError(403, "Akses admin diperlukan.");
    const page = z.coerce.number().int().min(1).max(21_474_837).parse(query.get("page") ?? "1");
    const storeId = storeIdSchema.optional().parse(query.get("storeId") ?? undefined);
    const search = z.string().trim().max(100).parse(query.get("q") ?? "");
    const status = z.enum(RentalOrderStatus).optional().parse(query.get("status") ?? undefined);
    return json(await listManagedOrders(page, { ownerId: scope === "store" ? user.id : undefined, storeId, query: search, status }));
  });
}

export function POST(request: Request) {
  return api(async () => {
    const input = createOrderSchema.parse(await body(request));
    const user = await requireUser();
    const { order, created } = await createOrder(user.id, input);
    return json({ order }, created ? 201 : 200);
  });
}
