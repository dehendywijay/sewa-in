import { connection } from "next/server";
import { api, json } from "@/lib/server/http";
import { getRentalQuote } from "@/lib/server/orders";
import { itemIdSchema, rentalQuoteSchema } from "@/lib/validation";

export async function GET(request: Request, { params }: RouteContext<"/api/barang/[id]/ketersediaan">) {
  await connection();
  return api(async () => {
    const { id } = await params;
    const query = new URL(request.url).searchParams;
    const selection = rentalQuoteSchema.parse({
      startDate: query.get("startDate"), returnDate: query.get("returnDate"), service: query.get("service") ?? undefined,
    });
    return json({ quote: await getRentalQuote(itemIdSchema.parse(id), selection) });
  });
}
