"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useCatalog } from "@/app/_components/catalog-frame";
import { Button, ButtonLink } from "@/components/ui/button";
import { CalendarDateField } from "@/components/ui/calendar-date-field";
import { FormField, FormSelect, FormTextarea } from "@/components/ui/form-field";
import { Icon } from "@/components/ui/icon";
import { PaymentMethodPicker } from "@/components/ui/payment-method-picker";
import { SectionPanel } from "@/components/ui/section-panel";
import { addCalendarDays, lastCalendarDate } from "@/lib/calendar-dates";
import { rupiah } from "@/lib/catalog/format";
import type { RentalCheckoutOptions, RentalItem } from "@/lib/catalog/types";
import { apiMessage, ClientApiError, requestApi } from "@/lib/api-client";
import type { Order, RentalQuote } from "@/lib/contracts";
import type { PaymentMethod } from "@/lib/payment-methods";
import { fieldErrors, formStrings, limits, maxRentalDays, rentalDays, rentalFormSchema, rentalQuoteSchema, todayInJakarta } from "@/lib/validation";
import styles from "./rental-checkout.module.css";

const dateDisplay = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });

type Selection = { startDate: string; returnDate: string; service: string };
type QuoteResult = { url: string; quote: RentalQuote; error?: never } | { url: string; quote?: never; error: string };

async function loadCalendarDates(itemId: string, month: string, signal: AbortSignal, startDate?: string) {
  const query = new URLSearchParams({ month, ...(startDate ? { startDate } : {}) });
  const { availableDates } = await requestApi<{ availableDates: string[] }>(
    `/api/barang/${itemId}/ketersediaan/kalender?${query}`, "GET", undefined, signal,
  );
  return availableDates;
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
  const { user, sessionPending, sessionError, retrySession, basketPending, addToBasket, refreshBasket } = useCatalog();
  const formId = useId();
  const requestId = useRef<string | null>(null);
  const [selection, setSelection] = useState<Selection>({ startDate: "", returnDate: "", service: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [pending, setPending] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [quoteResult, setQuoteResult] = useState<QuoteResult | null>(null);
  const [quoteAttempt, setQuoteAttempt] = useState(0);

  const service = options.services.find(({ value }) => value === selection.service);
  const query = { startDate: selection.startDate, returnDate: selection.returnDate, ...(service && { service: service.value }) };
  const validSelection = rentalQuoteSchema.safeParse(query);
  const quoteUrl = validSelection.success
    ? `/api/barang/${item.id}/ketersediaan?${new URLSearchParams(query)}` : null;
  const currentQuoteResult = quoteResult?.url === quoteUrl ? quoteResult : null;
  const quote = currentQuoteResult?.quote;
  const checking = Boolean(quoteUrl && !currentQuoteResult);
  const unavailable = quote?.available === false;
  const days = quote?.days ?? rentalDays(selection.startDate, selection.returnDate);
  const dailyPrice = quote?.dailyPrice ?? item.price;
  const total = order?.total ?? quote?.total;
  const orderId = order?.id;
  const today = todayInJakarta();
  const loadStartDates = useCallback((month: string, signal: AbortSignal) => loadCalendarDates(item.id, month, signal), [item.id]);
  const loadReturnDates = useCallback((month: string, signal: AbortSignal) => (
    loadCalendarDates(item.id, month, signal, selection.startDate)
  ), [item.id, selection.startDate]);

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

  useEffect(() => {
    if (!quoteUrl || orderId) return;
    function refreshWhenFocused() {
      setQuoteResult(null);
      setQuoteAttempt((attempt) => attempt + 1);
    }
    window.addEventListener("focus", refreshWhenFocused);
    return () => window.removeEventListener("focus", refreshWhenFocused);
  }, [quoteUrl, orderId]);

  function retryQuote() {
    setQuoteResult(null);
    setQuoteAttempt((attempt) => attempt + 1);
  }

  function resetFieldFeedback(name: string) {
    setValidated(false);
    setSubmitError("");
    requestId.current = null;
    if (name === "startDate" || name === "returnDate" || name === "service") retryQuote();
    setErrors((current) => {
      if (!current[name] && !(name === "startDate" && current.returnDate)) return current;
      const next = { ...current };
      delete next[name];
      if (name === "startDate") delete next.returnDate;
      return next;
    });
  }

  function selectRentalDate(field: "startDate" | "returnDate", date: string) {
    if (selection[field] === date) return;
    setSelection((current) => field === "startDate"
      ? { ...current, startDate: date, returnDate: "" }
      : { ...current, returnDate: date });
    resetFieldFeedback(field);
  }

  function editField(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) {
      resetFieldFeedback(field.name);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    setSubmitError("");
    const paying = event.nativeEvent instanceof SubmitEvent && event.nativeEvent.submitter?.getAttribute("value") === "payment";
    let payableOrder = order;

    const result = payableOrder ? null : rentalFormSchema.safeParse(formStrings(form));
    if (result) {
      if (!result.success) {
        setErrors(fieldErrors(result.error));
        setValidated(false);
        requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true], button[data-invalid=true]")?.focus());
        return;
      }
      setErrors({});
      setValidated(true);
    }

    if (!paying || !user || !paymentMethod) return;
    setPending(true);
    try {
      if (!payableOrder && result?.success && quote?.available) {
        requestId.current ??= crypto.randomUUID();
        const { order: created } = await requestApi<{ order: Order }>("/api/pemesanan", "POST", { ...result.data, rentalItemId: item.id, requestId: requestId.current });
        payableOrder = created;
        setOrder(created);
        setValidated(false);
        void refreshBasket();
      }
      if (!payableOrder) return;
      if (!payableOrder.canPay) {
        setSubmitError("Pembayaran belum bisa dibuka untuk pesanan ini.");
        return;
      }
      const { checkoutUrl } = await requestApi<{ checkoutUrl: string }>(`/api/pemesanan/${payableOrder.id}/pembayaran`, "POST", { method: paymentMethod });
      setOrder({ ...payableOrder, canCancel: false, hasPaymentSession: true });
      window.location.assign(checkoutUrl);
    } catch (failure) {
      if (!payableOrder && failure instanceof ClientApiError) {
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
          <form id={formId} method="post" noValidate onSubmit={submit} onChange={editField}>
            <fieldset className={styles.formColumns} aria-label="Data penyewa dan penyewaan" disabled={pending || !!order}>
              <div className={styles.fields}>
                <h3>Informasi pelanggan</h3>
                <FormField name="name" label="Nama lengkap" icon="user" placeholder="Nama lengkap penyewa" autoComplete="name" maxLength={limits.name} error={errors.name} required />
                <FormField name="identity" label="Nomor KTP" icon="card" placeholder="16 digit nomor KTP" inputMode="numeric" pattern="[0-9]{16}" maxLength={limits.identity} autoComplete="off" error={errors.identity} required />
                <FormSelect name="gender" label="Jenis kelamin" icon="user" prompt="Pilih jenis kelamin" options={options.genders} defaultValue="" error={errors.gender} required />
                <div className={styles.birthFields}>
                  <FormField name="birthplace" label="Tempat lahir" icon="pin" placeholder="Contoh: Bandung" maxLength={limits.name}
                    hint="Gunakan huruf tanpa angka." error={errors.birthplace} required onBlur={(event) => {
                      const value = event.currentTarget.value;
                      if (!value.trim()) return;
                      const result = rentalFormSchema.shape.birthplace.safeParse(value);
                      if (!result.success) setErrors((current) => ({ ...current, birthplace: result.error.issues[0].message }));
                    }} />
                  <FormField name="birthdate" label="Tanggal lahir" icon="calendar" type="date" max={today} autoComplete="bday" error={errors.birthdate} required />
                </div>
                <FormField name="phone" label="Nomor HP atau WhatsApp" icon="phone" type="tel" placeholder="08xxxxxxxxxx" autoComplete="tel" inputMode="numeric" pattern="[0-9]{8,15}" maxLength={limits.phone} error={errors.phone} required />
              </div>
              <div className={styles.fields}>
                <FormField name="email" label="Email (opsional)" icon="mail" type="email" placeholder="nama@email.com" autoComplete="email" maxLength={limits.email} error={errors.email} />
                <FormTextarea name="address" label="Alamat lengkap" icon="pin" placeholder="Nama jalan, nomor, dan kota" rows={2} autoComplete="street-address" maxLength={limits.address} error={errors.address} required />
                <h3>Informasi penyewaan</h3>
                <CalendarDateField name="startDate" label="Tanggal mulai sewa" min={today} max={addCalendarDays(lastCalendarDate, -1)}
                  value={selection.startDate} loadDates={loadStartDates} onSelect={(date) => selectRentalDate("startDate", date)}
                  error={errors.startDate} disabled={pending} />
                <CalendarDateField name="returnDate" label="Tanggal pengembalian"
                  min={selection.startDate ? addCalendarDays(selection.startDate, 1) : today}
                  max={selection.startDate ? addCalendarDays(selection.startDate, maxRentalDays) : lastCalendarDate}
                  value={selection.returnDate} loadDates={loadReturnDates} onSelect={(date) => selectRentalDate("returnDate", date)}
                  error={errors.returnDate} hint={selection.startDate ? undefined : "Pilih tanggal mulai sewa dulu."}
                  disabled={pending || !selection.startDate} />
                <FormSelect name="service" label="Pilihan layanan" icon="bag" prompt="Pilih layanan" options={options.services} value={selection.service}
                  onChange={(event) => {
                    const service = event.currentTarget.value;
                    setSelection((current) => ({ ...current, service }));
                  }} error={errors.service} required />
              </div>
            </fieldset>
            {!order && <div className={styles.formActions}>
              <Button type="submit" disabled={pending}>Periksa data</Button>
              <Button variant="outline" onClick={() => void addToBasket(item.id)} disabled={pending || sessionPending || basketPending}>Tambah ke keranjang</Button>
              <p role="status">{validated && "Data formulir sudah valid."}</p>
            </div>}
          </form>
        </SectionPanel>

        <div className={styles.summaryGrid}>
          <div className={styles.summaryColumn}>
            <SectionPanel id="ringkasan-sewa" title="Ringkasan sewa">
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
                  ?? (quote ? (unavailable ? "Tidak ada unit tersedia untuk tanggal ini." : `${quote.availableUnits} unit tersedia untuk tanggal ini.`) : "")}
              </p>
              {currentQuoteResult?.error && <Button variant="outline" onClick={retryQuote}>Cek lagi</Button>}
            </SectionPanel>
            <SectionPanel id="metode-pembayaran" title="Metode pembayaran">
              <PaymentMethodPicker value={paymentMethod} disabled={pending || order?.hasPaymentSession || order?.canPay === false} onChange={(method) => {
                setPaymentMethod(method);
                setSubmitError("");
              }} />
            </SectionPanel>
          </div>
          <SectionPanel id="harga-detail" title="Rincian biaya">
            <dl className={styles.prices}>
              <div><dt>{item.name}{days > 0 && ` × ${days} hari`}<small>{rupiah.format(dailyPrice)} / hari</small></dt><dd>{quote ? rupiah.format(quote.subtotal) : "—"}</dd></div>
              <div><dt>{service?.label ?? "Biaya layanan"}</dt><dd>{quote?.serviceFee != null ? rupiah.format(quote.serviceFee) : "—"}</dd></div>
              <div><dt>Pajak</dt><dd>{quote ? rupiah.format(quote.tax) : "—"}</dd></div>
              <div className={styles.total}><dt>Total bayar</dt><dd aria-live="polite">{total != null ? rupiah.format(total) : "—"}</dd></div>
            </dl>
            <Button className={styles.payButton} variant="secondary" type="submit" form={formId} value="payment"
              disabled={!user || !paymentMethod || pending || (order ? !order.canPay : !service || quote?.available !== true || total == null)}>
              {pending ? "Menyiapkan pembayaran…" : order ? "Lanjutkan pembayaran" : "Bayar sekarang"} <Icon name="arrow" size={18} />
            </Button>
            <p className={styles.gatewayNote}><Icon name="lock" size={15} /> Instruksi pembayaran dibuka di Midtrans.</p>
            {submitError && <p className={styles.submitError} role="alert">{submitError}</p>}
            {order && <ButtonLink className={styles.viewOrder} variant="outline" href="/akun#pesanan">Lihat pesanan</ButtonLink>}
          </SectionPanel>
        </div>
      </div>
    </main>
  );
}
