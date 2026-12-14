"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Icon } from "@/components/ui/icon";
import { apiMessage, ClientApiError, requestApi } from "@/lib/api-client";
import { accountReturnPath, fieldErrors, formStrings, limits, loginSchema, registerSchema } from "@/lib/validation";
import styles from "../auth.module.css";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const next = accountReturnPath(useSearchParams().get("next"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const registering = mode === "register";
  const action = registering ? "Daftar" : "Masuk";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const result = (registering ? registerSchema : loginSchema).safeParse(formStrings(form));
    setMessage("");
    if (!result.success) {
      const invalid = fieldErrors(result.error);
      setErrors(invalid);
      requestAnimationFrame(() => Array.from(form.querySelectorAll("input")).find(({ name }) => invalid[name])?.focus());
      return;
    }
    setErrors({});
    setPending(true);
    try {
      await requestApi(`/api/auth/${mode}`, "POST", result.data);
      setFormVersion((version) => version + 1);
      router.replace(next);
      router.refresh();
    } catch (error) {
      if (error instanceof ClientApiError) setErrors(error.fields);
      setMessage(apiMessage(error));
    } finally {
      setPending(false);
    }
  }

  function clearFeedback(event: FormEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLInputElement)) return;
    const fieldName = event.target.name;
    setMessage("");
    setErrors((current) => {
      if (!current[fieldName] && !(fieldName === "password" && current.confirmation)) return current;
      const next = { ...current };
      delete next[fieldName];
      if (fieldName === "password") delete next.confirmation;
      return next;
    });
  }

  return (
    <section className={styles.card} aria-labelledby="auth-title">
      <div className={styles.cardHeader}>
        <span className={styles.headingIcon}><Icon name={registering ? "userPlus" : "lock"} size={24} /></span>
        <h1 id="auth-title">{registering ? "Buat akun Sewa-in" : "Masuk ke Sewa-in"}</h1>
        <p>{registering ? "Daftar untuk mulai mencari dan menyimpan barang sewaan pilihanmu." : "Selamat datang kembali! Masuk untuk melanjutkan."}</p>
      </div>
      <form key={formVersion} className={styles.form} method="post" noValidate onSubmit={submit} onInput={clearFeedback}>
        {registering && <FormField name="name" label="Nama lengkap" icon="user" placeholder="Nama lengkapmu"
          autoComplete="name" maxLength={limits.name} error={errors.name} required />}
        <FormField name="email" type="email" label="Email" icon="mail" placeholder="nama@email.com"
          autoComplete={registering ? "email" : "username"} maxLength={limits.email} error={errors.email} required />
        <FormField name="password" type="password" label="Kata sandi" icon="lock"
          placeholder="Masukkan kata sandi" autoComplete={registering ? "new-password" : "current-password"}
          minLength={registering ? limits.passwordMin : undefined} maxLength={limits.passwordMax}
          hint={registering ? `Minimal ${limits.passwordMin} karakter.` : undefined} error={errors.password} required />
        {registering && <FormField name="confirmation" type="password" label="Konfirmasi kata sandi" icon="lock"
          placeholder="Masukkan ulang kata sandi" autoComplete="new-password" maxLength={limits.passwordMax} error={errors.confirmation} required />}
        <Button className={styles.submit} type="submit" disabled={pending}>{pending ? "Memproses…" : action}<Icon name="arrow" size={18} /></Button>
      </form>
      <div role="status">
        {message && <p className={styles.notice}><Icon name="info" size={19} /> {message}</p>}
      </div>
      <p className={styles.switch}>
        {registering ? "Sudah punya akun? " : "Baru di Sewa-in? "}
        <Link href={{ pathname: registering ? "/login" : "/register", query: next === "/" ? {} : { next } }}>{registering ? "Masuk" : "Daftar sekarang"}</Link>
      </p>
    </section>
  );
}
