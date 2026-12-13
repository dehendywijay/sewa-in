"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { useCatalog } from "@/app/_components/catalog-frame";
import { Button } from "@/components/ui/button";
import { FormField, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { SectionPanel } from "@/components/ui/section-panel";
import { rupiah } from "@/lib/catalog/format";
import type { RentalCheckoutOptions, RentalItem } from "@/lib/catalog/types";
import styles from "./rental-checkout.module.css";

const dayInMilliseconds = 86_400_000;
const maxDate = "9999-12-31";
const dateDisplay = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });
const jakartaDate = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Asia/Jakarta" });
const requiredFields = {
  name: "nama lengkap",
  gender: "jenis kelamin",
  birthplace: "tempat lahir",
  birthdate: "tanggal lahir",
  address: "alamat lengkap",
  startDate: "tanggal mulai sewa",
  returnDate: "tanggal pengembalian",
};

type Selection = { startDate: string; returnDate: string; service: string };

function daysBetween(start: string, end: string) {
  const difference = (Date.parse(end) - Date.parse(start)) / dayInMilliseconds;
  return difference > 0 ? difference : 0;
}

function validate(form: HTMLFormElement, serviceSelected: boolean) {
  const data = new FormData(form);
  const read = (key: string) => String(data.get(key) ?? "").trim();
  const errors: Record<string, string> = {};
  const today = jakartaDate.format(new Date());

  for (const [field, label] of Object.entries(requiredFields)) {
    if (!read(field)) errors[field] = `Isi ${label}.`;
  }

  if (!/^\d{16}$/.test(read("identity"))) errors.identity = "Isi nomor KTP dengan 16 digit.";
  if (!/^\+?[\d ().-]+$/.test(read("phone")) || !/^\d{8,15}$/.test(read("phone").replace(/\D/g, ""))) {
    errors.phone = "Masukkan nomor telepon yang valid.";
  }

  const email = form.elements.namedItem("email");
  if (email instanceof HTMLInputElement && email.validity.typeMismatch) errors.email = "Masukkan email yang valid.";

  if (read("birthdate") > today) errors.birthdate = "Tanggal lahir harus hari ini atau sebelumnya.";
  if (read("startDate") && read("startDate") < today) errors.startDate = "Pilih tanggal mulai hari ini atau setelahnya.";
  if (read("startDate") && read("returnDate") && !daysBetween(read("startDate"), read("returnDate"))) {
    errors.returnDate = "Tanggal pengembalian harus setelah tanggal mulai sewa.";
  }
  for (const field of ["birthdate", "startDate", "returnDate"]) {
    const input = form.elements.namedItem(field);
    if (input instanceof HTMLInputElement && input.validity.rangeOverflow) errors[field] = "Masukkan tanggal yang valid.";
  }
  if (!serviceSelected) errors.service = "Pilih layanan penyewaan.";

  return errors;
}

function ScheduleDate({ label, value }: { label: string; value: string }) {
  const date = new Date(value);
  const labelValue = Number.isFinite(date.getTime()) ? <time dateTime={value}>{dateDisplay.format(date)}</time> : "Belum dipilih";

  return (
    <dl className={styles.dateSlot}>
      <dt>{label}</dt>
      <dd>{labelValue}</dd>
    </dl>
  );
}

export function RentalCheckout({ item, options }: { item: RentalItem; options: RentalCheckoutOptions }) {
  const { addToBasket } = useCatalog();
  const formId = useId();
  const [selection, setSelection] = useState<Selection>({ startDate: "", returnDate: "", service: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const service = options.services.find(({ value }) => value === selection.service);
  const days = daysBetween(selection.startDate, selection.returnDate);
  const subtotal = item.price * days;
  const total = subtotal + (service?.fee ?? 0) + options.tax;

  function editField(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;

    setSaved(false);
    setErrors((current) => {
      if (!current[field.name] && !(field.name === "startDate" && current.returnDate)) return current;
      const next = { ...current };
      delete next[field.name];
      if (field.name === "startDate") delete next.returnDate;
      return next;
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = validate(form, Boolean(service));
    const firstInvalid = Array.from(form.elements).find((field) => field instanceof HTMLElement && nextErrors[field.getAttribute("name") ?? ""]);
    setErrors(nextErrors);

    if (firstInvalid instanceof HTMLElement) {
      setSaved(false);
      requestAnimationFrame(() => firstInvalid.focus());
      return;
    }

    setSaved(true);
    if (event.nativeEvent instanceof SubmitEvent && event.nativeEvent.submitter?.getAttribute("value") === "payment") {
      setShowPayment(true);
    }
  }

  return (
    <main id="konten" className={`site-shell ${styles.page}`} tabIndex={-1}>
      <Link className={styles.back} href={`/barang/${item.id}`}><Icon name="arrowLeft" size={18} /> Kembali ke detail barang</Link>
      <h1 className={styles.heading}>Pembayaran sewa</h1>
      <div className={styles.sections}>
        <SectionPanel id="penyewa" title="Penyewa">
          <p className={styles.previewNote}><Icon name="info" size={18} /> Gunakan data contoh untuk mencoba formulir ini.</p>
          <form id={formId} method="post" noValidate onSubmit={submit} onInput={editField}>
            <div className={styles.formColumns}>
              <div className={styles.fields}>
                <h3>Informasi pelanggan</h3>
                <FormField name="name" label="Nama lengkap" icon="user" placeholder="Nama lengkap penyewa" autoComplete="name" error={errors.name} required />
                <FormField name="identity" label="Nomor KTP" icon="card" placeholder="16 digit nomor KTP" inputMode="numeric" maxLength={16} autoComplete="off" error={errors.identity} required />
                <FormSelect name="gender" label="Jenis kelamin" icon="user" prompt="Pilih jenis kelamin" options={options.genders} defaultValue="" error={errors.gender} required />
                <div className={styles.birthFields}>
                  <FormField name="birthplace" label="Tempat lahir" icon="pin" placeholder="Kota kelahiran" error={errors.birthplace} required />
                  <FormField name="birthdate" label="Tanggal lahir" icon="calendar" type="date" max={maxDate} autoComplete="bday" error={errors.birthdate} required />
                </div>
                <FormField name="phone" label="Nomor HP atau WhatsApp" icon="phone" type="tel" placeholder="08xxxxxxxxxx" autoComplete="tel" error={errors.phone} required />
              </div>
              <div className={styles.fields}>
                <FormField name="email" label="Email (opsional)" icon="mail" type="email" placeholder="nama@email.com" autoComplete="email" error={errors.email} />
                <FormTextarea name="address" label="Alamat lengkap" icon="pin" placeholder="Nama jalan, nomor, dan kota" rows={2} autoComplete="street-address" error={errors.address} required />
                <h3>Informasi penyewaan</h3>
                <FormField name="startDate" label="Tanggal mulai sewa" icon="calendar" type="date" max={maxDate} value={selection.startDate}
                  onChange={({ target }) => setSelection((current) => ({ ...current, startDate: target.value }))} error={errors.startDate} required />
                <FormField name="returnDate" label="Tanggal pengembalian" icon="calendar" type="date" max={maxDate} min={selection.startDate || undefined} value={selection.returnDate}
                  onChange={({ target }) => setSelection((current) => ({ ...current, returnDate: target.value }))} error={errors.returnDate} required />
                <FormSelect name="service" label="Pilihan layanan" icon="bag" prompt="Pilih layanan" options={options.services} value={selection.service}
                  onChange={({ target }) => setSelection((current) => ({ ...current, service: target.value }))} error={errors.service} required />
              </div>
            </div>
            <div className={styles.formActions}>
              <Button type="submit">Simpan</Button>
              <p role="status">{saved && "Data formulir tersimpan selama halaman ini terbuka."}</p>
            </div>
          </form>
        </SectionPanel>

        <div className={styles.summaryGrid}>
          <SectionPanel id="ringkasan-sewa" title="Ringkasan Sewa">
            <div className={styles.item}>
              <span className={styles.itemIcon}><Icon name="bag" size={23} /></span>
              <div><p>{item.name}</p><span><Icon name="pin" size={15} /> {item.location}</span></div>
            </div>
            <div className={styles.schedule}>
              <ScheduleDate label="Mulai sewa" value={selection.startDate} />
              <span className={styles.dateArrow}><Icon name="arrow" size={19} /></span>
              <ScheduleDate label="Pengembalian" value={selection.returnDate} />
            </div>
            <p className={styles.duration}>{days ? `${days} hari sewa` : "Pilih tanggal untuk menghitung durasi sewa."}</p>
          </SectionPanel>
          <SectionPanel id="harga-detail" title="Harga Detail">
            <dl className={styles.prices}>
              <div><dt>{item.name}{days > 0 && ` × ${days} hari`}<small>{rupiah.format(item.price)} / hari</small></dt><dd>{days ? rupiah.format(subtotal) : "—"}</dd></div>
              <div><dt>{service?.label ?? "Biaya layanan"}</dt><dd>{service ? rupiah.format(service.fee) : "—"}</dd></div>
              <div><dt>Pajak (contoh)</dt><dd>{rupiah.format(options.tax)}</dd></div>
              <div className={styles.total}><dt>Total bayar</dt><dd aria-live="polite">{days ? rupiah.format(total) : "—"}</dd></div>
            </dl>
            <Button className={styles.payButton} variant="secondary" type="submit" form={formId} value="payment">
              Lanjutkan pembayaran <Icon name="arrow" size={18} />
            </Button>
          </SectionPanel>
        </div>
      </div>

      {showPayment && (
        <Modal title="Pratinjau pembayaran" onClose={() => setShowPayment(false)}>
          <div className={styles.paymentPreview}>
            <p>{item.name} · {days} hari sewa</p>
            <strong>{rupiah.format(total)}</strong>
            <p className={styles.previewText}>Ini estimasi dari data contoh. Kamu bisa menambahkan barang ke keranjang demo.</p>
            <Button variant="secondary" onClick={() => { setShowPayment(false); addToBasket(item); }}>
              <Icon name="basket" size={18} /> Tambah ke keranjang
            </Button>
          </div>
        </Modal>
      )}
    </main>
  );
}
