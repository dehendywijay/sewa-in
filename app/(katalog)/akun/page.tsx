import type { Metadata } from "next";
import { AccountDashboard } from "../../_components/account-dashboard";

export const metadata: Metadata = { title: "Akun | Sewa-in" };

export default function AccountPage() {
  return <AccountDashboard />;
}
