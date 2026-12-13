import { loginSchema } from "@/lib/validation";
import { limitAuth, startSession, verifyPassword } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, api, body, json } from "@/lib/server/http";

export function POST(request: Request) {
  return api(async () => {
    const { email, password } = loginSchema.parse(await body(request));
    await limitAuth("login", email);
    const user = await db().user.findUnique({ where: { email }, select: { id: true, name: true, email: true, passwordHash: true } });
    if (!(await verifyPassword(password, user?.passwordHash)) || !user) throw new ApiError(401, "Email atau kata sandi tidak sesuai.");
    await startSession(user.id, request);
    return json({ user: { id: user.id, name: user.name, email: user.email } });
  });
}
