import { createOrderSchema } from "@/lib/validation";
import { requireUser } from "@/lib/server/auth";
import { api, body, json } from "@/lib/server/http";
import { createOrder, listOrders } from "@/lib/server/orders";

export async function GET() {
  await connection();
  return api(async () =>
    json({ orders: await listOrders((await requireUser()).id) }),
  );
}

export function POST(request: Request) {
  return api(async () => {
    const input = createOrderSchema.parse(await body(request));
    const user = await requireUser();
    const { order, created } = await createOrder(user.id, input);
    return json({ order }, created ? 201 : 200);
  });
}
import { connection } from "next/server";
