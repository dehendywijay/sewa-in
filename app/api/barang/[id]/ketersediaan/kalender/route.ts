import { connection } from "next/server";
import { api, json } from "@/lib/server/http";
import { getRentalCalendar } from "@/lib/server/stock";
import { itemIdSchema, rentalCalendarSchema } from "@/lib/validation";

export async function GET(request: Request, { params }: RouteContext<"/api/barang/[id]/ketersediaan/kalender">) {
  await connection();
  return api(async () => {
    const { id } = await params;
    const query = new URL(request.url).searchParams;
    const selection = rentalCalendarSchema.parse({ month: query.get("month"), startDate: query.get("startDate") ?? undefined });
    return json({ availableDates: await getRentalCalendar(itemIdSchema.parse(id), selection) });
  });
}
