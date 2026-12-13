import { Prisma } from "@/app/generated/prisma/client";
import { registerSchema } from "@/lib/validation";
import { hashPassword, limitAuth, publicUser, startSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, api, body, json } from "@/lib/server/http";

export function POST(request: Request) {
  return api(async () => {
    const { name, email, password } = registerSchema.parse(await body(request));
    await limitAuth("register", email);
    const passwordHash = await hashPassword(password);
    const user = await db().user.create({ data: { name, email, passwordHash }, select: publicUser }).catch((error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ApiError(409, "Email sudah terdaftar.");
      throw error;
    });
    await startSession(user.id, request);
    return json({ user }, 201);
  });
}
