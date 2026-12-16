import { api, json, jsonBody } from "@/lib/server/http";
import { verifyMidtransNotification } from "@/lib/server/midtrans";
import { syncOrderPayment } from "@/lib/server/payments";

export function POST(request: Request) {
  return api(async () => {
    const id = verifyMidtransNotification(await jsonBody(request));
    await syncOrderPayment(id);
    return json({ received: true });
  });
}
