import { AdminAccessDenied, adminPageUser } from "./_components/admin-access";
import { AdminStoreList } from "./_components/admin-store-list";

export default async function AdminPage() {
  const user = await adminPageUser("/admin");
  return user ? <AdminStoreList key={user.id} /> : <AdminAccessDenied />;
}
