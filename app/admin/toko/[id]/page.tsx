import { notFound } from "next/navigation";
import { storeIdSchema } from "@/lib/validation";
import { AdminAccessDenied, adminPageUser } from "../../_components/admin-access";
import { AdminStoreWorkspace } from "../../_components/admin-store-workspace";

export default async function AdminStorePage({ params }: PageProps<"/admin/toko/[id]">) {
  const { id } = await params;
  if (!storeIdSchema.safeParse(id).success) notFound();

  const user = await adminPageUser(`/admin/toko/${id}`);
  return user ? <AdminStoreWorkspace key={`${user.id}:${id}`} storeId={id} /> : <AdminAccessDenied />;
}
