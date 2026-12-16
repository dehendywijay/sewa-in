import "server-only";
import { z } from "zod";
import { fieldErrors } from "@/lib/validation";

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function api(handler: () => Promise<Response>) {
  try { return await handler(); }
  catch (error) {
    if (error instanceof ApiError) return json({ error: error.message, fields: error.fields }, error.status);
    if (error instanceof z.ZodError) return json({ error: "Periksa isianmu.", fields: fieldErrors(error) }, 422);
    const code = error instanceof Error && "code" in error && typeof error.code === "string"
      && /^(?:P\d{4}|ENOENT|ENOTDIR|EACCES)$/.test(error.code) ? ` (${error.code})` : "";
    const name = error instanceof Error ? error.name : "UnknownError";
    console.error(`Sewa-in API request failed: ${name}${code}`);
    return json({ error: "Layanan sedang tidak tersedia. Coba lagi nanti." }, 503);
  }
}

export function applicationOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  // Next.js can put its internal listening hostname in request.url.
  const target = process.env.APP_ORIGIN || (host ? `${url.protocol}//${host}` : url.origin);
  try {
    return new URL(target);
  } catch {
    throw new ApiError(403, "Permintaan tidak diizinkan.");
  }
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== applicationOrigin(request).origin)) {
    throw new ApiError(403, "Permintaan tidak diizinkan.");
  }
}

export function body(request: Request) {
  sameOrigin(request);
  return jsonBody(request);
}

export async function jsonBody(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ApiError(415, "Gunakan format JSON.");
  }
  const bytes = await readBody(request, 8192);
  try { return JSON.parse(bytes.toString("utf8")) as unknown; }
  catch { throw new ApiError(400, "Data JSON tidak valid."); }
}

export async function readBody(request: Request, maxBytes: number) {
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "Data permintaan kosong.");

  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      throw new ApiError(413, "Data permintaan terlalu besar.");
    }
    parts.push(value);
  }
  return Buffer.concat(parts, size);
}
