import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { api, applicationOrigin, body, json } from "@/lib/server/http";
import { getManagedOrder, getOrder } from "@/lib/server/orders";
import { openOrderPayment, syncOrderPayment } from "@/lib/server/payments";
import { paymentMethods } from "@/lib/payment-methods";
import { itemIdSchema } from "@/lib/validation";

type Context = RouteContext<"/api/pemesanan/[id]/pembayaran">;
const paymentInput = z.strictObject({ method: z.enum(paymentMethods.map(({ value }) => value), "Pilih metode pembayaran yang tersedia.").optional() });

export function POST(request: Request, { params }: Context) {
  return api(async () => {
    const user = await requireUser();
    const { method } = paymentInput.parse(await body(request));
    const id = itemIdSchema.parse((await params).id);
    const finishUrl = new URL("/akun", applicationOrigin(request));
    finishUrl.searchParams.set("payment", id);
    return json({ checkoutUrl: await openOrderPayment(user.id, id, finishUrl.href, method) });
  });
}

export function PATCH(request: Request, { params }: Context) {
  return api(async () => {
    const user = await requireUser();
    const { managed } = z.strictObject({ managed: z.boolean().optional() }).parse(await body(request));
    const id = itemIdSchema.parse((await params).id);
    if (managed) {
      await getManagedOrder(user, id);
      await syncOrderPayment(id);
      return json({ order: await getManagedOrder(user, id) });
    }
    await syncOrderPayment(id, user.id);
    return json({ order: await getOrder(user.id, id) });
  });
}
