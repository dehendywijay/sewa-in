"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import adminStyles from "@/app/admin/admin.module.css";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { apiMessage, ClientApiError, requestApi } from "@/lib/api-client";
import {
  maxGalleryPhotos, productPhotoAccept, productPhotoHint, uploadProductPhotoSchema,
  type ProductImages, type UploadProductPhoto,
} from "@/lib/catalog/photo-input";
import type { RentalItem } from "@/lib/catalog/types";
import { fieldErrors } from "@/lib/validation";
import styles from "../partner.module.css";

type PhotoKind = UploadProductPhoto["kind"];
type UploadFeedback = { kind: PhotoKind; fields?: Record<string, string>; error?: string; success?: string };

export function PartnerProductPhotos({ listing, onSaved }: {
  listing: Pick<RentalItem, "id" | "name" | "image" | "gallery">;
  onSaved: (photos: ProductImages) => void;
}) {
  const [pending, setPending] = useState<PhotoKind | null>(null);
  const [feedback, setFeedback] = useState<UploadFeedback | null>(null);
  const gallery = listing.gallery ?? [];

  async function submit(event: FormEvent<HTMLFormElement>, kind: PhotoKind) {
    event.preventDefault();
    if (pending || (kind === "gallery" && gallery.length >= maxGalleryPhotos)) return;

    const form = event.currentTarget;
    const payload = new FormData(form);
    payload.set("kind", kind);
    const validation = uploadProductPhotoSchema.safeParse(Object.fromEntries(payload));
    if (!validation.success) {
      setFeedback({ kind, fields: fieldErrors(validation.error) });
      return;
    }

    setPending(kind);
    setFeedback(null);
    try {
      const photos = await requestApi<ProductImages>(`/api/mitra/barang/${listing.id}/foto`, "POST", payload);
      onSaved(photos);
      form.reset();
      setFeedback({ kind, success: kind === "cover" ? "Foto utama diperbarui." : "Foto galeri disimpan." });
    } catch (error) {
      setFeedback({ kind, error: apiMessage(error), fields: error instanceof ClientApiError ? error.fields : undefined });
    } finally {
      setPending(null);
    }
  }

  return (
    <section className={`${adminStyles.panel} ${styles.inventory}`} aria-labelledby="photo-heading">
      <div className={adminStyles.panelHeading}>
        <div><h2 id="photo-heading">Foto produk</h2><p className={adminStyles.muted}>{listing.name}</p></div>
      </div>
      <div className={styles.productPhotoGrid}>
        <div className={styles.productPhotoSection}>
          <h3>Foto utama</h3>
          <div className={styles.productCover}>
            <Image src={listing.image} alt={listing.name} fill sizes="(max-width: 720px) 100vw, 340px" />
          </div>
          <PhotoUploadForm kind="cover" pending={pending} feedback={feedback} onSubmit={submit} />
        </div>
        <div className={styles.productPhotoSection}>
          <h3>Galeri <span className={adminStyles.muted}>{gallery.length}/{maxGalleryPhotos}</span></h3>
          {gallery.length ? (
            <ul className={styles.productGallery}>
              {gallery.map(({ src, alt }, index) => (
                <li key={`${src}-${index}`} title={alt}>
                  <Image src={src} alt={alt} fill sizes="112px" />
                </li>
              ))}
            </ul>
          ) : <p className={adminStyles.muted}>Galeri masih kosong.</p>}
          {gallery.length < maxGalleryPhotos
            ? <PhotoUploadForm kind="gallery" pending={pending} feedback={feedback} onSubmit={submit} />
            : <p className={adminStyles.muted}>Galeri sudah berisi {maxGalleryPhotos} foto.</p>}
          {gallery.length === maxGalleryPhotos && feedback?.kind === "gallery" && feedback.success &&
            <p className={adminStyles.success} role="status">{feedback.success}</p>}
        </div>
      </div>
    </section>
  );
}

function PhotoUploadForm({ kind, pending, feedback, onSubmit }: {
  kind: PhotoKind;
  pending: PhotoKind | null;
  feedback: UploadFeedback | null;
  onSubmit: (event: FormEvent<HTMLFormElement>, kind: PhotoKind) => Promise<void>;
}) {
  const result = feedback?.kind === kind ? feedback : null;
  const cover = kind === "cover";
  return (
    <form className={styles.photoUploadForm} onSubmit={(event) => void onSubmit(event, kind)} noValidate>
      <FormField label={cover ? "Pilih foto utama" : "Pilih foto galeri"} name="file" type="file" icon="eye"
        accept={productPhotoAccept} hint={productPhotoHint} error={result?.fields?.file} disabled={!!pending} required />
      {!cover && <FormField label="Deskripsi foto" name="alt" icon="info" maxLength={120} placeholder="Contoh: Kamera tampak samping"
        error={result?.fields?.alt} disabled={!!pending} required />}
      {result?.error && <p className={adminStyles.error} role="alert">{result.error}</p>}
      {result?.success && <p className={adminStyles.success} role="status">{result.success}</p>}
      <Button type="submit" disabled={!!pending}>
        {pending === kind ? "Mengunggah…" : cover ? "Ganti foto utama" : "Tambah foto galeri"}
      </Button>
    </form>
  );
}
