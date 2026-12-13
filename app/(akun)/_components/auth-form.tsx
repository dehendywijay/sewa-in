"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Icon } from "@/components/ui/icon";
import styles from "../auth.module.css";

const minimumPasswordLength = 8;

function getError(input: HTMLInputElement, password: string) {
  switch (input.name) {
    case "name":
      return input.value.trim() ? "" : "Masukkan nama lengkapmu.";
    case "email":
      if (input.validity.valueMissing) return "Masukkan alamat emailmu.";
      return input.validity.typeMismatch ? "Masukkan alamat email yang valid." : "";
    case "password":
      if (!input.value) return "Masukkan kata sandimu.";
      return input.minLength > input.value.length ? `Gunakan minimal ${input.minLength} karakter.` : "";
    case "confirmation":
      if (!input.value) return "Masukkan ulang kata sandimu.";
      return input.value === password ? "" : "Kata sandi belum sama.";
    default:
      return "";
  }
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState(false);
  const registering = mode === "register";
  const action = registering ? "Daftar" : "Masuk";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Array.from(event.currentTarget.querySelectorAll("input"));
    const password = fields.find((field) => field.name === "password")?.value ?? "";
    const nextErrors: Record<string, string> = {};

    for (const field of fields) {
      const error = getError(field, password);
      if (error) nextErrors[field.name] = error;
    }

    const firstInvalid = fields.find((field) => nextErrors[field.name]);
    setErrors(nextErrors);
    setValidated(!firstInvalid);

    if (firstInvalid) requestAnimationFrame(() => firstInvalid.focus());
  }

  function clearFeedback(event: FormEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLInputElement)) return;
    const fieldName = event.target.name;
    setValidated(false);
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
      <form className={styles.form} method="post" noValidate onSubmit={submit} onInput={clearFeedback}>
        {registering && <FormField name="name" label="Nama lengkap" icon="user" placeholder="Nama lengkapmu"
          autoComplete="name" error={errors.name} required />}
        <FormField name="email" type="email" label="Email" icon="mail" placeholder="nama@email.com"
          autoComplete={registering ? "email" : "username"} error={errors.email} required />
        <FormField name="password" type="password" label="Kata sandi" icon="lock"
          placeholder="Masukkan kata sandi" autoComplete={registering ? "new-password" : "current-password"}
          minLength={registering ? minimumPasswordLength : undefined}
          hint={registering ? `Minimal ${minimumPasswordLength} karakter.` : undefined} error={errors.password} required />
        {registering && <FormField name="confirmation" type="password" label="Konfirmasi kata sandi" icon="lock"
          placeholder="Masukkan ulang kata sandi" autoComplete="new-password" error={errors.confirmation} required />}
        <Button className={styles.submit} type="submit">{action}<Icon name="arrow" size={18} /></Button>
      </form>
      <div role="status">
        {validated && <p className={styles.notice}><Icon name="info" size={19} /> Formulir lengkap. Ini pratinjau halaman akun.</p>}
      </div>
      <p className={styles.switch}>
        {registering ? "Sudah punya akun? " : "Baru di Sewa-in? "}
        <Link href={registering ? "/login" : "/register"}>{registering ? "Masuk" : "Daftar sekarang"}</Link>
      </p>
    </section>
  );
}
