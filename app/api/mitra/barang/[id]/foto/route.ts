import { maxProductPhotoBytes, uploadProductPhotoSchema } from "@/lib/catalog/photo-input";
import { requireUser } from "@/lib/server/auth";
import { api, ApiError, json, readBody, sameOrigin } from "@/lib/server/http";
import { requireOwnedPhotoListing, uploadPartnerPhoto } from "@/lib/server/partner-photos";
import { itemIdSchema } from "@/lib/validation";

const maxMultipartBytes = maxProductPhotoBytes + 16 * 1024;

async function photoForm(request: Request) {
  const contentType = request.headers.get("content-type");
  if (contentType?.split(";")[0].trim().toLowerCase() !== "multipart/form-data") {
    throw new ApiError(415, "Kirim foto sebagai formulir unggahan.");
  }
  const bytes = await readBody(request, maxMultipartBytes);
  try {
    return await new Response(new Uint8Array(bytes), { headers: { "Content-Type": contentType } }).formData();
  } catch {
    throw new ApiError(400, "Formulir unggahan tidak valid.");
  }
}

export function POST(request: Request, { params }: RouteContext<"/api/mitra/barang/[id]/foto">) {
  return api(async () => {
    sameOrigin(request);
    const user = await requireUser();
    const id = itemIdSchema.parse((await params).id);
    await requireOwnedPhotoListing(user.id, id);
    const input = uploadProductPhotoSchema.parse(Object.fromEntries(await photoForm(request)));
    return json(await uploadPartnerPhoto(user.id, id, input));
  });
}
