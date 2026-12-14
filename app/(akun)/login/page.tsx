import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "../_components/auth-form";

export const metadata: Metadata = { title: "Masuk | Sewa-in" };

export default function LoginPage() {
  return <Suspense fallback={<p role="status">Memuat formulir masuk…</p>}><AuthForm mode="login" /></Suspense>;
}
