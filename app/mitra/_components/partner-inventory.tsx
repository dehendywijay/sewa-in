"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { ManagementRequestState, useManagementResource } from "@/app/_components/management-resource";
import styles from "@/app/admin/admin.module.css";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormField, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { apiMessage, ClientApiError, requestApi } from "@/lib/api-client";
import type { RentalStoreSummary } from "@/lib/catalog/types";
import { unitServiceSchema } from "@/lib/catalog/unit-input";
import type { ManagedRentalItem, ManagedRentalUnit, UnitServiceBlock } from "@/lib/contracts";
import { fieldErrors, formStrings, todayInJakarta } from "@/lib/validation";
import partnerStyles from "../partner.module.css";
import { PartnerProductPhotos } from "./partner-product-photos";

const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });

type StockAction =
  | { type: "service" | "toggle"; unit: ManagedRentalUnit }
  | { type: "release"; unit: ManagedRentalUnit; block: UnitServiceBlock };

function loadListings(signal: AbortSignal) {
  return requestApi<{ items: ManagedRentalItem[] }>("/api/barang?scope=mine", "GET", undefined, signal);
}

function serviceDates(block: UnitServiceBlock) {
  const start = day.format(new Date(block.startDate));
  return block.startDate === block.endDate ? start : `${start} – ${day.format(new Date(block.endDate))}`;
}

export function PartnerInventory({ store }: { store: RentalStoreSummary }) {
  const { data, error, retry, setData } = useManagementResource(loadListings);
  const [selection, setSelection] = useState("");
  const listings = data?.items.filter((item) => !item.deletedAt && item.store.id === store.id) ?? [];
  const listing = listings.find(({ id }) => id === selection) ?? listings[0];

  return (
    <>
      <div className={styles.pageHeading}>
        <div><p className={styles.muted}>{store.name}</p><h1>Stok dan servis</h1></div>
        <ButtonLink href={`/toko/${store.id}`} variant="outline">Lihat toko</ButtonLink>
      </div>
      {!data ? <ManagementRequestState error={error} loading="Memuat listing toko…" onRetry={retry} />
        : listing ? (
          <>
            <section className={`${styles.panel} ${partnerStyles.inventory}`} aria-label="Pilih barang">
              <div className={partnerStyles.listingFilter}>
                <FormSelect label="Listing" name="listing" icon="bag" prompt="Pilih listing"
                  options={listings.map(({ id, name }) => ({ value: id, label: name }))}
                  value={listing.id} onChange={(event) => setSelection(event.currentTarget.value)} />
              </div>
            </section>
            <UnitInventory key={listing.id} listing={listing} />
            <PartnerProductPhotos key={"photos-" + listing.id} listing={listing} onSaved={(photos) => {
              setData((current) => current && {
                items: current.items.map((item) => item.id === listing.id ? { ...item, ...photos } : item),
              });
            }} />
          </>
        ) : <p className={styles.notice}>Belum ada listing aktif di toko ini.</p>}
    </>
  );
}

function UnitInventory({ listing }: { listing: ManagedRentalItem }) {
  const endpoint = `/api/mitra/barang/${listing.id}/unit`;
  const load = useCallback((signal: AbortSignal) => requestApi<{ units: ManagedRentalUnit[] }>(endpoint, "GET", undefined, signal), [endpoint]);
  const { data, error: loadError, retry, setData } = useManagementResource(load);
  const [action, setAction] = useState<StockAction | null>(null);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const addRequestId = useRef<string | null>(null);
  const today = todayInJakarta();

  function openAction(next: StockAction) {
    setErrors({});
    setError("");
    setNotice("");
    setAction(next);
  }

  async function updateUnit(url: string, method: "POST" | "PATCH" | "DELETE", message: string, payload?: unknown) {
    if (pending) return;
    setPending(true);
    setError("");
    setErrors({});
    setNotice("");
    try {
      const { unit } = await requestApi<{ unit: ManagedRentalUnit }>(url, method, payload);
      setData((current) => {
        if (!current) return current;
        const existing = current.units.some(({ id }) => id === unit.id);
        return { units: existing ? current.units.map((entry) => entry.id === unit.id ? unit : entry) : [...current.units, unit] };
      });
      setAction(null);
      setNotice(message);
      return true;
    } catch (failure) {
      if (failure instanceof ClientApiError) setErrors(failure.fields);
      setError(apiMessage(failure));
    } finally {
      setPending(false);
    }
  }

  async function addUnit() {
    addRequestId.current ??= crypto.randomUUID();
    if (await updateUnit(endpoint, "POST", "Unit baru ditambahkan.", { requestId: addRequestId.current })) {
      addRequestId.current = null;
    }
  }

  function submitService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action?.type !== "service" || pending) return;
    const result = unitServiceSchema.safeParse(formStrings(event.currentTarget));
    if (!result.success) {
      setError("");
      setErrors(fieldErrors(result.error));
      return;
    }
    void updateUnit(`${endpoint}/${action.unit.id}/servis`, "POST", "Jadwal servis disimpan.", result.data);
  }

  function confirmAction() {
    if (!action || action.type === "service") return;
    const url = `${endpoint}/${action.unit.id}`;
    if (action.type === "release") {
      void updateUnit(`${url}/servis/${action.block.id}`, "DELETE", "Jadwal servis dibuka kembali.");
    } else {
      const active = !action.unit.active;
      void updateUnit(url, "PATCH", active ? "Unit diaktifkan." : "Unit dinonaktifkan.", { active });
    }
  }

  const modalTitle = action?.type === "service" ? "Jadwalkan servis" : action?.type === "release" ? "Buka jadwal servis"
    : action?.unit.active ? "Nonaktifkan unit" : "Aktifkan unit";

  return (
    <section className={`${styles.panel} ${partnerStyles.inventory}`} aria-labelledby="unit-heading">
      <div className={styles.panelHeading}>
        <div>
          <h2 id="unit-heading" className={partnerStyles.inventoryTitle}>{listing.name}</h2>
          {data && <p className={styles.muted}>{data.units.filter(({ active }) => active).length} unit aktif</p>}
        </div>
        <Button disabled={!data || pending} onClick={() => void addUnit()}>Tambah unit</Button>
      </div>
      {notice && <p className={styles.success} role="status">{notice}</p>}
      {!action && error && <p className={styles.error} role="alert">{error}</p>}
      {!data ? <ManagementRequestState error={loadError} loading="Memuat daftar unit…" onRetry={retry} />
        : data.units.length ? (
          <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="Tabel unit dan servis">
            <table className={styles.table}>
              <thead><tr><th scope="col">Unit</th><th scope="col">Status</th><th scope="col">Jadwal servis</th><th scope="col">Aksi</th></tr></thead>
              <tbody>{data.units.map((unit) => {
                const servicing = unit.serviceBlocks.some((block) => block.startDate <= today && block.endDate >= today);
                return (
                  <tr key={unit.id}>
                    <th scope="row">Unit {unit.number}</th>
                    <td><span className={`${styles.status} ${partnerStyles.unitStatus}`} data-state={!unit.active ? undefined : servicing ? "service" : "active"}>
                      {!unit.active ? "Nonaktif" : servicing ? "Sedang servis" : "Aktif"}
                    </span></td>
                    <td>{unit.serviceBlocks.length ? <ul className={partnerStyles.serviceList}>
                      {unit.serviceBlocks.map((block) => (
                        <li key={block.id}>
                          <div><span className={partnerStyles.serviceDates}>{serviceDates(block)}</span>{block.note && <span className={styles.muted}>{block.note}</span>}</div>
                          <Button variant="outline" disabled={pending} onClick={() => openAction({ type: "release", unit, block })}
                            aria-label={`Buka jadwal servis Unit ${unit.number}, ${serviceDates(block)}`}>Buka jadwal</Button>
                        </li>
                      ))}
                    </ul> : <span className={styles.muted}>Belum dijadwalkan</span>}</td>
                    <td>
                      <div className={`${styles.rowActions} ${partnerStyles.inventoryActions}`}>
                        <Button variant="outline" disabled={pending} onClick={() => openAction({ type: "service", unit })}
                          aria-label={`Jadwalkan servis Unit ${unit.number}`}>Jadwalkan servis</Button>
                        <Button variant="outline" disabled={pending} onClick={() => openAction({ type: "toggle", unit })}
                          aria-label={`${unit.active ? "Nonaktifkan" : "Aktifkan"} Unit ${unit.number}`}>{unit.active ? "Nonaktifkan" : "Aktifkan"}</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <p className={styles.empty}>Listing ini belum memiliki unit.</p>}
      {action && <Modal title={modalTitle} onClose={() => { if (!pending) setAction(null); }}>
        {action.type === "service" ? (
          <form className={styles.editor} onSubmit={submitService} noValidate>
            <p>{listing.name} · Unit {action.unit.number}</p>
            <div className={styles.editorGrid}>
              <FormField label="Tanggal mulai servis" name="startDate" icon="calendar" type="date" min={today} defaultValue={today}
                error={errors.startDate} required />
              <FormField label="Tanggal terakhir servis" name="endDate" icon="calendar" type="date" min={today} defaultValue={today}
                error={errors.endDate} hint="Unit tersedia lagi mulai hari berikutnya." required />
            </div>
            <FormTextarea label="Catatan servis (opsional)" name="note" icon="info" rows={2} maxLength={200} error={errors.note} />
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.formActions}>
              <Button variant="outline" disabled={pending} onClick={() => setAction(null)}>Batal</Button>
              <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan jadwal servis"}</Button>
            </div>
          </form>
        ) : (
          <>
            <p className={styles.confirmText}>{listing.name} · Unit {action.unit.number}{action.type === "release" && ` · ${serviceDates(action.block)}`}</p>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.formActions}>
              <Button variant="outline" disabled={pending} onClick={() => setAction(null)}>Batal</Button>
              <Button disabled={pending} onClick={confirmAction}>{pending ? "Menyimpan…" : modalTitle}</Button>
            </div>
          </>
        )}
      </Modal>}
    </section>
  );
}
