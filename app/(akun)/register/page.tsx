import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "../_components/auth-form";

export const metadata: Metadata = { title: "Daftar | Sewa-in" };

export default function RegisterPage() {
  return <Suspense fallback={<p role="status">Memuat formulir daftar…</p>}><AuthForm mode="register" /></Suspense>;
}
