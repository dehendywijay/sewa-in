import { connection } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { getBasket, lockActiveRental } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { api, body, json } from "@/lib/server/http";
import { basketSchema } from "@/lib/validation";

export async function GET() {
  await connection();
  return api(async () =>
    json({ items: await getBasket((await requireUser()).id) }),
  );
}

export function POST(request: Request) {
  return api(async () => {
    const { rentalItemId } = basketSchema.parse(await body(request));
    const { id: userId } = await requireUser();
    await db().$transaction(async (tx) => {
      await lockActiveRental(tx, rentalItemId);
      await tx.basketItem.createMany({
        data: [{ userId, rentalItemId }],
        skipDuplicates: true,
      });
    });
    return json({ items: await getBasket(userId) });
  });
}

export function DELETE(request: Request) {
  return api(async () => {
    const { rentalItemId } = basketSchema.parse(await body(request));
    const { id: userId } = await requireUser();
    await db().basketItem.deleteMany({ where: { userId, rentalItemId } });
    return json({ items: await getBasket(userId) });
  });
}
