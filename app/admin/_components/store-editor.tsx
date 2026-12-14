"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormField, FormTextarea } from "@/components/ui/form-field";
import { apiMessage, ClientApiError, requestApi } from "@/lib/api-client";
import { createStoreSchema, storeLimits, updateStoreSchema } from "@/lib/catalog/store-input";
import type { ManagedRentalStore } from "@/lib/contracts";
import { fieldErrors, formStrings, limits } from "@/lib/validation";
import styles from "../admin.module.css";

export function StoreEditor({ store, onSave, onCancel }: {
  store?: ManagedRentalStore;
  onSave: (store: ManagedRentalStore) => void;
  onCancel: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const schema = store ? updateStoreSchema : createStoreSchema;
    const input = schema.safeParse(formStrings(form));
    setError("");
    if (!input.success) {
      setErrors(fieldErrors(input.error));
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const { store: saved } = store
        ? await requestApi<{ store: ManagedRentalStore }>(`/api/toko/${store.id}`, "PATCH", input.data)
        : await requestApi<{ store: ManagedRentalStore }>("/api/toko", "POST", input.data);
      onSave(saved);
    } catch (failure) {
      if (failure instanceof ClientApiError) setErrors(failure.fields);
      setError(apiMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={styles.editor} onSubmit={submit} noValidate>
      <FormField label="Nama toko" name="name" icon="bag" defaultValue={store?.name} maxLength={storeLimits.name}
        placeholder="Rental Mobil Dago" error={errors.name} required />
      {!store && <FormField label="Email pemilik" name="ownerEmail" icon="mail" type="email" maxLength={limits.email}
        hint="Gunakan email akun penyedia yang sudah terdaftar." error={errors.ownerEmail} required />}
      <FormField label="Lokasi toko" name="location" icon="pin" defaultValue={store?.location ?? ""} maxLength={storeLimits.location}
        placeholder="Dago, Bandung" error={errors.location} />
      <FormField label="Jam operasional" name="openingHours" icon="calendar" defaultValue={store?.openingHours ?? ""}
        maxLength={storeLimits.openingHours} placeholder="Senin–Sabtu, 08.00–18.00 WIB" error={errors.openingHours} />
      <FormTextarea label="Deskripsi toko" name="description" icon="info" rows={3} defaultValue={store?.description ?? ""}
        maxLength={storeLimits.description} error={errors.description} />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.formActions}>
        <Button variant="outline" disabled={pending} onClick={onCancel}>Batal</Button>
        <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : store ? "Simpan profil" : "Buat toko"}</Button>
      </div>
    </form>
  );
}
