"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormField, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { apiMessage, ClientApiError, requestApi } from "@/lib/api-client";
import { maxGalleryPhotos } from "@/lib/catalog/photo-input";
import { createProductSchema, maxUnitCount } from "@/lib/catalog/product-input";
import { categoryLabels, type ProductPhoto, type RentalItem } from "@/lib/catalog/types";
import type { ManagedRentalStore } from "@/lib/contracts";
import { fieldErrors, formStrings } from "@/lib/validation";
import styles from "../admin.module.css";

const categoryOptions = Object.values(categoryLabels).map((label) => ({ value: label, label }));
type PhotoDraft = ProductPhoto & { key: number };

export function ProductEditor({ store, item, onSave, onCancel }: {
  store: ManagedRentalStore;
  item?: RentalItem;
  onSave: (item: RentalItem) => void;
  onCancel: () => void;
}) {
  const [photos, setPhotos] = useState<PhotoDraft[]>(() => (item?.gallery ?? []).map((photo, key) => ({ ...photo, key })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const nextPhotoKey = useRef(photos.length);

  function editPhoto(key: number, field: keyof ProductPhoto, value: string) {
    setPhotos((current) => current.map((photo) => photo.key === key ? { ...photo, [field]: value } : photo));
  }

  function addPhoto() {
    const key = nextPhotoKey.current++;
    setPhotos((current) => [...current, { key, src: "", alt: "" }]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const fields = formStrings(form);
    const price = String(fields.price).trim();
    const units = String(fields.unitCount).trim();
    const unitCount = /^\d+$/.test(units) ? Number(units) : NaN;
    const payload = {
      name: fields.name,
      category: fields.category,
      location: fields.location,
      price: /^\d+$/.test(price) ? Number(price) : NaN,
      ...(unitCount !== item?.unitCount && { unitCount }),
      description: fields.description,
      image: fields.image,
      included: String(fields.included ?? "").split(/\r?\n/).map((part) => part.trim()).filter(Boolean),
      keywords: String(fields.keywords ?? "").trim() || null,
      gallery: photos.filter(({ src, alt }) => src.trim() || alt.trim()).map(({ src, alt }) => ({ src, alt })),
    };
    const validation = createProductSchema.safeParse(payload);
    setMessage("");
    if (!validation.success) {
      setErrors(fieldErrors(validation.error));
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const { item: saved } = item
        ? await requestApi<{ item: RentalItem }>(`/api/barang/${item.id}`, "PATCH", payload)
        : await requestApi<{ item: RentalItem }>("/api/barang", "POST", { ...payload, storeId: store.id });
      onSave(saved);
    } catch (failure) {
      if (failure instanceof ClientApiError) setErrors(failure.fields);
      setMessage(apiMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={styles.editor} onSubmit={submit} noValidate>
      <div className={styles.editorGrid}>
        <FormField label="Nama barang" name="name" icon="bag" defaultValue={item?.name} maxLength={100} error={errors.name} required />
        <FormSelect label="Kategori" name="category" icon="basket" options={categoryOptions} prompt="Pilih kategori"
          defaultValue={item?.category ?? ""} error={errors.category} required />
        <FormField label="Lokasi barang" name="location" icon="pin" defaultValue={item?.location ?? store.location ?? ""}
          maxLength={140} error={errors.location} required />
        <FormField label="Tarif per hari (Rp)" name="price" icon="card" inputMode="numeric" pattern="[0-9]*" maxLength={10}
          defaultValue={item?.price} error={errors.price} required />
        <FormField label="Jumlah unit aktif" name="unitCount" icon="bag" type="number" min={0} max={maxUnitCount} step={1}
          defaultValue={item?.unitCount ?? 1} error={errors.unitCount} required />
      </div>
      <FormField label="Alamat foto utama" name="image" icon="eye" defaultValue={item?.image} maxLength={500}
        hint="Masukkan URL publik dari bucket product-photos di Supabase." error={errors.image} required />
      <FormTextarea label="Deskripsi barang" name="description" icon="info" defaultValue={item?.description ?? ""}
        maxLength={2000} rows={3} error={errors.description} required />
      <FormTextarea label="Kelengkapan" name="included" icon="bag" defaultValue={item?.included.join("\n") ?? ""}
        hint="Satu kelengkapan per baris, maksimal 12." rows={2} error={errors.included} />
      <FormField label="Kata kunci" name="keywords" icon="search" defaultValue={item?.keywords ?? ""}
        maxLength={200} error={errors.keywords} />
      <fieldset className={styles.photoList}>
        <legend>Galeri foto</legend>
        {photos.map((photo, index) => (
          <div className={styles.photoRow} key={photo.key}>
            <FormField label={`Alamat foto ${index + 1}`} name={`photo-src-${photo.key}`} icon="eye" maxLength={500} value={photo.src}
              onChange={(event) => editPhoto(photo.key, "src", event.target.value)} />
            <FormField label={`Deskripsi foto ${index + 1}`} name={`photo-alt-${photo.key}`} icon="info" maxLength={120} value={photo.alt}
              onChange={(event) => editPhoto(photo.key, "alt", event.target.value)} />
            <Button variant="outline" aria-label={`Hapus foto ${index + 1}`} disabled={pending}
              onClick={() => setPhotos((current) => current.filter(({ key }) => photo.key !== key))}>Hapus</Button>
          </div>
        ))}
        {errors.gallery && <p className={styles.error} role="alert">{errors.gallery}</p>}
        <Button variant="outline" disabled={pending || photos.length >= maxGalleryPhotos} onClick={addPhoto}>Tambah foto</Button>
      </fieldset>
      {message && <p className={styles.error} role="alert">{message}</p>}
      <div className={styles.formActions}>
        <Button variant="outline" disabled={pending} onClick={onCancel}>Batal</Button>
        <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : item ? "Simpan perubahan" : "Simpan barang"}</Button>
      </div>
    </form>
  );
}
