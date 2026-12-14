"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useCatalog } from "@/app/_components/catalog-frame";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormField, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { SectionPanel } from "@/components/ui/section-panel";
import { rupiah } from "@/lib/catalog/format";
import type { RentalCheckoutOptions, RentalItem } from "@/lib/catalog/types";
import { apiMessage, ClientApiError, requestApi } from "@/lib/api-client";
import type { Order, RentalQuote } from "@/lib/contracts";
import { fieldErrors, formStrings, limits, rentalDays, rentalFormSchema, rentalSelectionSchema, todayInJakarta } from "@/lib/validation";
import styles from "./rental-checkout.module.css";

const maxDate = "9999-12-31";
const dateDisplay = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });

type Selection = { startDate: string; returnDate: string; service: string };
type QuoteResult = { url: string; quote: RentalQuote; error?: never } | { url: string; quote?: never; error: string };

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
  const { user, sessionPending, sessionError, retrySession, basketPending, addToBasket, refreshBasket } = useCatalog();
  const formId = useId();
  const requestId = useRef<string | null>(null);
  const [selection, setSelection] = useState<Selection>({ startDate: "", returnDate: "", service: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [showOrder, setShowOrder] = useState(false);
  const [pending, setPending] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [quoteResult, setQuoteResult] = useState<QuoteResult | null>(null);
  const [quoteAttempt, setQuoteAttempt] = useState(0);

  const service = options.services.find(({ value }) => value === selection.service);
  const validSelection = rentalSelectionSchema.safeParse(selection);
  const quoteUrl = validSelection.success
    ? `/api/barang/${item.id}/ketersediaan?${new URLSearchParams(validSelection.data)}` : null;
  const currentQuoteResult = quoteResult?.url === quoteUrl ? quoteResult : null;
  const quote = currentQuoteResult?.quote;
  const checking = Boolean(quoteUrl && !currentQuoteResult);
  const unavailable = quote?.available === false;
  const days = quote?.days ?? rentalDays(selection.startDate, selection.returnDate);
  const dailyPrice = quote?.dailyPrice ?? item.price;
  const total = order?.total ?? quote?.total;
  const orderId = order?.id;
  const today = todayInJakarta();

  useEffect(() => {
    if (!quoteUrl || orderId) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      requestApi<{ quote: RentalQuote }>(quoteUrl, "GET", undefined, controller.signal)
        .then(({ quote }) => { if (!controller.signal.aborted) setQuoteResult({ url: quoteUrl, quote }); })
        .catch(() => { if (!controller.signal.aborted) setQuoteResult({ url: quoteUrl, error: "Pengecekan jadwal sedang tidak tersedia." }); });
    }, 250);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [quoteUrl, orderId, quoteAttempt]);

  function retryQuote() {
    setQuoteResult(null);
    setQuoteAttempt((attempt) => attempt + 1);
  }

  function editField(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;

    setValidated(false);
    setOrder(null);
    setSubmitError("");
    requestId.current = null;
    if (field.name === "startDate" || field.name === "returnDate" || field.name === "service") retryQuote();
    setErrors((current) => {
      if (!current[field.name] && !(field.name === "startDate" && current.returnDate)) return current;
      const next = { ...current };
      delete next[field.name];
      if (field.name === "startDate") delete next.returnDate;
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const result = rentalFormSchema.safeParse(formStrings(form));
    setSubmitError("");

    if (!result.success) {
      const invalid = fieldErrors(result.error);
      setErrors(invalid);
      setValidated(false);
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }

    setErrors({});
    setValidated(true);
    if (!(event.nativeEvent instanceof SubmitEvent) || event.nativeEvent.submitter?.getAttribute("value") !== "payment") return;
    if (order) { setShowOrder(true); return; }
    if (!user || !quote?.available) return;
    setPending(true);
    try {
      requestId.current ??= crypto.randomUUID();
      const { order: created } = await requestApi<{ order: Order }>("/api/pemesanan", "POST", { ...result.data, rentalItemId: item.id, requestId: requestId.current });
      setOrder(created);
      setShowOrder(true);
      void refreshBasket();
    } catch (failure) {
      if (failure instanceof ClientApiError) {
        setErrors(failure.fields);
        if (failure.status === 409) retryQuote();
      }
      setSubmitError(apiMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <main id="konten" className={`site-shell ${styles.page}`} tabIndex={-1}>
      <Link className={styles.back} href={`/barang/${item.id}`}><Icon name="arrowLeft" size={18} /> Kembali ke detail barang</Link>
      <h1 className={styles.heading}>Pembayaran sewa</h1>
      <div className={styles.sections}>
        <SectionPanel id="penyewa" title="Penyewa">
          {sessionPending ? <p className={styles.previewNote} role="status">Memeriksa sesi…</p> : sessionError ? (
            <div className={styles.previewNote}>
              <span role="alert">{sessionError}</span>
              <Button variant="outline" onClick={retrySession}>Coba lagi</Button>
            </div>
          ) : !user && <p className={styles.previewNote}><Icon name="info" size={18} /><span><Link className="underline" href={{ pathname: "/login", query: { next: `/barang/${item.id}/pembayaran` } }}>Masuk</Link> sebelum membuat pesanan.</span></p>}
          <form id={formId} method="post" noValidate onSubmit={submit} onInput={editField}>
            <div className={styles.formColumns}>
              <div className={styles.fields}>
                <h3>Informasi pelanggan</h3>
                <FormField name="name" label="Nama lengkap" icon="user" placeholder="Nama lengkap penyewa" autoComplete="name" maxLength={limits.name} error={errors.name} required />
                <FormField name="identity" label="Nomor KTP" icon="card" placeholder="16 digit nomor KTP" inputMode="numeric" pattern="[0-9]{16}" maxLength={limits.identity} autoComplete="off" error={errors.identity} required />
                <FormSelect name="gender" label="Jenis kelamin" icon="user" prompt="Pilih jenis kelamin" options={options.genders} defaultValue="" error={errors.gender} required />
                <div className={styles.birthFields}>
                  <FormField name="birthplace" label="Tempat lahir" icon="pin" placeholder="Kota kelahiran" maxLength={limits.name} error={errors.birthplace} required />
                  <FormField name="birthdate" label="Tanggal lahir" icon="calendar" type="date" max={today} autoComplete="bday" error={errors.birthdate} required />
                </div>
                <FormField name="phone" label="Nomor HP atau WhatsApp" icon="phone" type="tel" placeholder="08xxxxxxxxxx" autoComplete="tel" inputMode="numeric" pattern="[0-9]{8,15}" maxLength={limits.phone} error={errors.phone} required />
              </div>
              <div className={styles.fields}>
                <FormField name="email" label="Email (opsional)" icon="mail" type="email" placeholder="nama@email.com" autoComplete="email" maxLength={limits.email} error={errors.email} />
                <FormTextarea name="address" label="Alamat lengkap" icon="pin" placeholder="Nama jalan, nomor, dan kota" rows={2} autoComplete="street-address" maxLength={limits.address} error={errors.address} required />
                <h3>Informasi penyewaan</h3>
                <FormField name="startDate" label="Tanggal mulai sewa" icon="calendar" type="date" min={today} max={maxDate} value={selection.startDate}
                  onChange={({ target }) => setSelection((current) => ({ ...current, startDate: target.value }))} error={errors.startDate} required />
                <FormField name="returnDate" label="Tanggal pengembalian" icon="calendar" type="date" max={maxDate} min={selection.startDate || undefined} value={selection.returnDate}
                  onChange={({ target }) => setSelection((current) => ({ ...current, returnDate: target.value }))} error={errors.returnDate} required />
                <FormSelect name="service" label="Pilihan layanan" icon="bag" prompt="Pilih layanan" options={options.services} value={selection.service}
                  onChange={({ target }) => setSelection((current) => ({ ...current, service: target.value }))} error={errors.service} required />
              </div>
            </div>
            <div className={styles.formActions}>
              <Button type="submit" disabled={pending}>Periksa data</Button>
              <Button variant="outline" onClick={() => void addToBasket(item.id)} disabled={pending || sessionPending || basketPending}>Tambah ke keranjang</Button>
              <p role="status">{validated && "Data formulir sudah valid."}</p>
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
            <p className={styles.availability} role="status" data-unavailable={unavailable && !order}>
              {order ? "Pesanan sudah dibuat." : checking ? "Mengecek ketersediaan…" : currentQuoteResult?.error
                ?? (quote ? (unavailable ? "Barang sedang dipesan untuk tanggal ini." : "Barang tersedia untuk tanggal ini.") : "")}
            </p>
            {currentQuoteResult?.error && <Button variant="outline" onClick={retryQuote}>Cek lagi</Button>}
          </SectionPanel>
          <SectionPanel id="harga-detail" title="Harga Detail">
            <dl className={styles.prices}>
              <div><dt>{item.name}{days > 0 && ` × ${days} hari`}<small>{rupiah.format(dailyPrice)} / hari</small></dt><dd>{quote ? rupiah.format(quote.subtotal) : "—"}</dd></div>
              <div><dt>{service?.label ?? "Biaya layanan"}</dt><dd>{quote ? rupiah.format(quote.serviceFee) : "—"}</dd></div>
              <div><dt>Pajak</dt><dd>{quote ? rupiah.format(quote.tax) : "—"}</dd></div>
              <div className={styles.total}><dt>Total bayar</dt><dd aria-live="polite">{total !== undefined ? rupiah.format(total) : "—"}</dd></div>
            </dl>
            <Button className={styles.payButton} variant="secondary" type="submit" form={formId} value="payment"
              disabled={!user || pending || (!order && (checking || unavailable || Boolean(currentQuoteResult?.error)))}>
              {pending ? "Memproses…" : "Buat pesanan"} <Icon name="arrow" size={18} />
            </Button>
            {submitError && <p className={styles.submitError} role="alert">{submitError}</p>}
          </SectionPanel>
        </div>
      </div>

      {showOrder && order && (
        <Modal title="Pesanan dibuat" onClose={() => setShowOrder(false)}>
          <div className={styles.paymentPreview}>
            <p>{order.item.name} · {days} hari sewa</p>
            <strong>{rupiah.format(order.total)}</strong>
            <p className={styles.previewText}>Menunggu pembayaran. Buka halaman akun untuk melihat status pesanan.</p>
            <ButtonLink variant="secondary" href="/akun" onClick={() => setShowOrder(false)}>Lihat pesanan</ButtonLink>
          </div>
        </Modal>
      )}
    </main>
  );
}
