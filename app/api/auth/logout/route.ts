import { endSession } from "@/lib/server/auth";
import { api, body, json } from "@/lib/server/http";

export function POST(request: Request) {
  return api(async () => {
    await body(request);
    await endSession();
    return json({ user: null });
  });
}
