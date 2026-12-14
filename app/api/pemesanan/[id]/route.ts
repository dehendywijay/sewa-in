import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, api, body, json } from "@/lib/server/http";
import { itemIdSchema } from "@/lib/validation";

export function PATCH(
  request: Request,
  { params }: RouteContext<"/api/pemesanan/[id]">,
) {
  return api(async () => {
    await body(request);
    const user = await requireUser();
    const { id } = await params;
    const order = await db().rentalOrder.updateMany({
      where: {
        id: itemIdSchema.parse(id),
        userId: user.id,
        status: "PENDING_PAYMENT",
        expiresAt: { gt: new Date() },
      },
      data: { status: "CANCELLED" },
    });
    if (!order.count) throw new ApiError(404, "Pesanan aktif tidak ditemukan.");
    return json({ status: "CANCELLED" });
  });
}
