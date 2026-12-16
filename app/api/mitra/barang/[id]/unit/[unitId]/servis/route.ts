import { unitIdSchema, unitServiceSchema } from "@/lib/catalog/unit-input";
import { requireUser } from "@/lib/server/auth";
import { api, body, json } from "@/lib/server/http";
import { scheduleUnitService } from "@/lib/server/stock";
import { itemIdSchema } from "@/lib/validation";

export function POST(request: Request, { params }: RouteContext<"/api/mitra/barang/[id]/unit/[unitId]/servis">) {
  return api(async () => {
    const user = await requireUser();
    const { id, unitId } = await params;
    const input = unitServiceSchema.parse(await body(request));
    return json({ unit: await scheduleUnitService(user.id, itemIdSchema.parse(id), unitIdSchema.parse(unitId), input) }, 201);
  });
}
