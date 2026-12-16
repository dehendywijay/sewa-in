import { connection } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { api, body, json } from "@/lib/server/http";
import { addPartnerUnit, listPartnerUnits } from "@/lib/server/stock";
import { itemIdSchema } from "@/lib/validation";

type Context = RouteContext<"/api/mitra/barang/[id]/unit">;
const unitRequest = z.strictObject({ requestId: z.uuid() });

export async function GET(_request: Request, { params }: Context) {
  await connection();
  return api(async () => {
    const user = await requireUser();
    const id = itemIdSchema.parse((await params).id);
    return json({ units: await listPartnerUnits(user.id, id) });
  });
}

export function POST(request: Request, { params }: Context) {
  return api(async () => {
    const user = await requireUser();
    const { requestId } = unitRequest.parse(await body(request));
    const id = itemIdSchema.parse((await params).id);
    return json({ unit: await addPartnerUnit(user.id, id, requestId) }, 201);
  });
}
