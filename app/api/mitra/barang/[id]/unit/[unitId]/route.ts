import { unitActivationSchema, unitIdSchema } from "@/lib/catalog/unit-input";
import { requireUser } from "@/lib/server/auth";
import { api, body, json } from "@/lib/server/http";
import { setPartnerUnitActive } from "@/lib/server/stock";
import { itemIdSchema } from "@/lib/validation";

export function PATCH(request: Request, { params }: RouteContext<"/api/mitra/barang/[id]/unit/[unitId]">) {
  return api(async () => {
    const user = await requireUser();
    const { id, unitId } = await params;
    const { active } = unitActivationSchema.parse(await body(request));
    return json({ unit: await setPartnerUnitActive(user.id, itemIdSchema.parse(id), unitIdSchema.parse(unitId), active) });
  });
}
