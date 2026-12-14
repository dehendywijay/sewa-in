import { connection } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { lockActiveRental } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { ApiError, api, body, json } from "@/lib/server/http";
import { chatSchema, itemIdSchema } from "@/lib/validation";

export async function GET(request: Request) {
  await connection();
  return api(async () => {
    const { id } = await requireUser();
    const item = new URL(request.url).searchParams.get("barang");
    const conversations = await db().rentalConversation.findMany({
      where: {
        OR: [{ renterId: id }, { rentalItem: { ownerId: id } }],
        ...(item ? { rentalItemId: itemIdSchema.parse(item) } : {}),
      },
      select: {
        id: true,
        renterId: true,
        renter: { select: { name: true } },
        rentalItem: {
          select: { id: true, name: true, owner: { select: { name: true } } },
        },
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });
    return json({
      conversations: conversations.map(
        ({ id: conversationId, rentalItem, renterId, renter, updatedAt }) => ({
          id: conversationId,
          item: { id: rentalItem.id, name: rentalItem.name },
          participant: renterId === id ? rentalItem.owner.name : renter.name,
          updatedAt,
        }),
      ),
    });
  });
}

export function POST(request: Request) {
  return api(async () => {
    const input = chatSchema.parse(await body(request));
    const user = await requireUser();
    const conversationId = await db().$transaction(async (tx) => {
      if ("conversationId" in input) {
        const conversation = await tx.rentalConversation.findFirst({
          where: {
            id: input.conversationId,
            OR: [{ renterId: user.id }, { rentalItem: { ownerId: user.id } }],
          },
          select: { id: true },
        });
        if (!conversation)
          throw new ApiError(404, "Percakapan tidak ditemukan.");
        await tx.rentalConversation.update({
          where: { id: conversation.id },
          data: {
            messages: { create: { authorId: user.id, body: input.body } },
          },
        });
        return conversation.id;
      }

      const item = await lockActiveRental(tx, input.rentalItemId);
      if (item.ownerId === user.id)
        throw new ApiError(422, "Buka percakapan penyewa dari halaman akun.");
      const keys = { rentalItemId: input.rentalItemId, renterId: user.id };
      await tx.rentalConversation.createMany({
        data: [keys],
        skipDuplicates: true,
      });
      const conversation = await tx.rentalConversation.update({
        where: { rentalItemId_renterId: keys },
        data: { messages: { create: { authorId: user.id, body: input.body } } },
        select: { id: true },
      });
      return conversation.id;
    });
    return json({ conversationId }, 201);
  });
}
