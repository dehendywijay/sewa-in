import { serviceBlockIdSchema, unitIdSchema } from "@/lib/catalog/unit-input";
import { requireUser } from "@/lib/server/auth";
import { api, json, sameOrigin } from "@/lib/server/http";
import { releaseUnitService } from "@/lib/server/stock";
import { itemIdSchema } from "@/lib/validation";

export function DELETE(request: Request, { params }: RouteContext<"/api/mitra/barang/[id]/unit/[unitId]/servis/[blockId]">) {
  return api(async () => {
    sameOrigin(request);
    const user = await requireUser();
    const { id, unitId, blockId } = await params;
    const unit = await releaseUnitService(user.id, itemIdSchema.parse(id), unitIdSchema.parse(unitId), serviceBlockIdSchema.parse(blockId));
    return json({ unit });
  });
}
