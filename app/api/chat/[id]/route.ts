import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, api, json } from "@/lib/server/http";
import { itemIdSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/chat/[id]">,
) {
  await connection();
  return api(async () => {
    const user = await requireUser();
    const { id } = await params;
    const conversation = await db().rentalConversation.findFirst({
      where: {
        id: itemIdSchema.parse(id),
        OR: [{ renterId: user.id }, { rentalItem: { ownerId: user.id } }],
      },
      select: {
        messages: {
          select: {
            id: true,
            authorId: true,
            author: { select: { name: true } },
            body: true,
            createdAt: true,
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 50,
        },
      },
    });
    if (!conversation) throw new ApiError(404, "Percakapan tidak ditemukan.");
    return json({
      messages: conversation.messages
        .reverse()
        .map(({ id: messageId, author, authorId, body, createdAt }) => ({
          id: messageId,
          author: author.name,
          mine: authorId === user.id,
          body,
          createdAt,
        })),
    });
  });
}
import { connection } from "next/server";
