import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { ApiError, applicationOrigin } from "./http";

const cookieName = "sewain_session";
const sessionSeconds = 60 * 60 * 24 * 7;
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
export const publicUser = { id: true, name: true, email: true, role: true } as const;

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 64, scryptOptions, (error, key) => error ? reject(error) : resolve(key)));
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored?: string) {
  const [salt, hash] = stored?.split(":") ?? [];
  const usable = Boolean(salt && /^[a-f0-9]{32}$/.test(salt) && hash && /^[a-f0-9]{128}$/.test(hash));
  const derived = await derive(password, usable ? salt : "0".repeat(32));
  return timingSafeEqual(derived, Buffer.from(usable ? hash : "0".repeat(128), "hex")) && usable;
}

export async function limitAuth(mode: "login" | "register", email: string) {
  const now = new Date();
  const expires = new Date(now.getTime() + 15 * 60_000);
  for (const [key, limit] of [[`${mode}:global`, 180], [`${mode}:${digest(email)}`, 8]] as const) {
    const [row] = await db().$queryRaw<{ attempts: number }[]>`
      INSERT INTO "AuthThrottle" ("key", "attempts", "expiresAt") VALUES (${key}, 1, ${expires})
      ON CONFLICT ("key") DO UPDATE SET
        "attempts" = CASE WHEN "AuthThrottle"."expiresAt" <= ${now} THEN 1 ELSE "AuthThrottle"."attempts" + 1 END,
        "expiresAt" = CASE WHEN "AuthThrottle"."expiresAt" <= ${now} THEN ${expires} ELSE "AuthThrottle"."expiresAt" END
      RETURNING "attempts"`;
    if (row.attempts > limit) throw new ApiError(429, "Terlalu banyak percobaan. Coba lagi nanti.");
  }
}

export async function startSession(userId: string, request: Request) {
  const url = applicationOrigin(request);
  const token = randomBytes(32).toString("base64url");
  const cookieStore = await cookies();
  const previous = cookieStore.get(cookieName)?.value;
  await db().$transaction([
    db().session.deleteMany({ where: { OR: [{ expiresAt: { lte: new Date() } }, ...(previous ? [{ tokenHash: digest(previous) }] : [])] } }),
    db().session.create({ data: { tokenHash: digest(token), userId, expiresAt: new Date(Date.now() + sessionSeconds * 1000) } }),
  ]);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  cookieStore.set(cookieName, token, { httpOnly: true, secure: url.protocol === "https:" || !local, sameSite: "lax", path: "/", maxAge: sessionSeconds });
}

export async function currentUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-zA-Z0-9_-]{43}$/.test(token)) return null;
  const session = await db().session.findUnique({ where: { tokenHash: digest(token), expiresAt: { gt: new Date() } }, select: { user: { select: publicUser } } });
  return session?.user ?? null;
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "Masuk untuk melanjutkan.");
  return user;
}

export async function requirePageUser(returnPath: string) {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnPath)}`);
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new ApiError(403, "Akses admin diperlukan.");
  return user;
}

export async function endSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (token) await db().session.deleteMany({ where: { tokenHash: digest(token) } });
  cookieStore.delete(cookieName);
}
