import { connection } from "next/server";
import { currentUser } from "@/lib/server/auth";
import { api, json } from "@/lib/server/http";
import { getPartnerStore } from "@/lib/server/stores";

export async function GET() {
  await connection();
  return api(async () => {
    const user = await currentUser();
    return json({ user, hasRentalStore: Boolean(user && await getPartnerStore(user.id)) });
  });
}
