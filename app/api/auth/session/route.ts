import { currentUser } from "@/lib/server/auth";
import { api, json } from "@/lib/server/http";

export async function GET() {
  await connection();
  return api(async () => json({ user: await currentUser() }));
}
import { connection } from "next/server";
