import { z } from "zod";
import { rentalHandoverStatuses } from "@/lib/order-status";
import { requireUser } from "@/lib/server/auth";
import { api, body, json } from "@/lib/server/http";
import { cancelOrder, handoverOrder } from "@/lib/server/orders";
import { itemIdSchema } from "@/lib/validation";

const orderAction = z.strictObject({ status: z.enum(rentalHandoverStatuses).optional() });

export function PATCH(
  request: Request,
  { params }: RouteContext<"/api/pemesanan/[id]">,
) {
  return api(async () => {
    const user = await requireUser();
    const { status } = orderAction.parse(await body(request));
    const id = itemIdSchema.parse((await params).id);
    if (status) {
      return json({ order: await handoverOrder(user, id, status) });
    }
    const order = await cancelOrder(user.id, id);
    return json({ status: order.status, order });
  });
}
