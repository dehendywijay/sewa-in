import { z } from "zod";
import { rentalCheckout } from "./catalog/content";

export const limits = { name: 100, email: 254, passwordMin: 15, passwordMax: 128, phone: 15, identity: 16, address: 300, message: 1000 };
export const todayInJakarta = () => new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date());

export function rentalDays(start: string, end: string) {
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000;
  return days > 0 ? days : 0;
}

const email = z.string().trim().toLowerCase().max(limits.email, "Email terlalu panjang.").pipe(z.email("Masukkan alamat email yang valid."));
const hasLetter = new RegExp("\\p{L}", "u");
const controlCharacter = new RegExp("[\\p{Cc}\\p{Cf}]", "u");
const placeName = new RegExp("^\\p{L}[\\p{L}\\p{M}]*(?:(?: +|['’\\-])\\p{L}[\\p{L}\\p{M}]*)*$", "u");
const name = z.string().trim().min(2, "Isi nama lengkap minimal 2 karakter.").max(limits.name, "Nama terlalu panjang.")
  .refine((value) => hasLetter.test(value) && !controlCharacter.test(value), "Masukkan nama yang valid.");
const password = z.string().min(1, "Masukkan kata sandimu.").max(limits.passwordMax, "Kata sandi terlalu panjang.");
const passwordLength = (value: string) => Array.from(value).length;
export const loginSchema = z.strictObject({ email, password });
export const registerSchema = loginSchema.extend({
  name,
  password: password.refine((value) => passwordLength(value) >= limits.passwordMin, `Gunakan minimal ${limits.passwordMin} karakter.`),
  confirmation: password,
}).superRefine(({ password, confirmation }, context) => {
  if (password !== confirmation) context.addIssue({ code: "custom", path: ["confirmation"], message: "Kata sandi belum sama." });
});

export const itemIdSchema = z.string().regex(/^[a-z0-9-]{1,64}$/, "Barang tidak valid.");
export const storeIdSchema = z.string().regex(/^[a-z0-9-]{1,64}$/, "Toko tidak valid.");
export const calendarDate = z.iso.date("Masukkan tanggal yang valid.").refine((value) => Number(value.slice(0, 4)) >= 1900, "Masukkan tahun yang valid.");
export const maxRentalDays = 90;
const rentalStartDate = calendarDate.refine((value) => value >= todayInJakarta(), "Pilih tanggal mulai hari ini atau setelahnya.");

const rentalSelectionFields = {
  startDate: rentalStartDate,
  returnDate: calendarDate,
  service: z.enum(rentalCheckout.services.map(({ value }) => value), "Pilih layanan penyewaan."),
};

function validateRentalDuration({ startDate, returnDate }: { startDate: string; returnDate: string }, context: z.RefinementCtx) {
  const days = rentalDays(startDate, returnDate);
  if (days < 1 || days > maxRentalDays) {
    context.addIssue({ code: "custom", path: ["returnDate"], message: `Gunakan durasi sewa antara 1 dan ${maxRentalDays} hari.` });
  }
}

export const rentalQuoteSchema = z.strictObject({ ...rentalSelectionFields, service: rentalSelectionFields.service.optional() })
  .superRefine(validateRentalDuration);
export type RentalQuoteSelection = z.output<typeof rentalQuoteSchema>;

export const rentalCalendarSchema = z.strictObject({
  month: z.string().regex(/^(?:19\d{2}|[2-9]\d{3})-(?:0[1-9]|1[0-2])$/, "Bulan kalender tidak valid."),
  startDate: rentalStartDate.optional(),
});
export type RentalCalendarSelection = z.output<typeof rentalCalendarSchema>;

export const rentalFormSchema = z.strictObject({
  name,
  identity: z.string().regex(/^\d{16}$/, "Isi nomor KTP dengan 16 digit."),
  gender: z.enum(rentalCheckout.genders.map(({ value }) => value), "Pilih jenis kelamin."),
  birthplace: z.string().trim().min(2, "Isi tempat lahir.").max(limits.name, "Tempat lahir terlalu panjang.")
    .regex(placeName, "Gunakan huruf untuk tempat lahir. Angka tidak diperbolehkan."),
  birthdate: calendarDate.refine((value) => value <= todayInJakarta(), "Tanggal lahir harus hari ini atau sebelumnya."),
  phone: z.string().regex(/^[0-9]{8,15}$/, "Nomor telepon harus berisi 8–15 angka."),
  email: z.union([z.literal(""), email]),
  address: z.string().trim().min(5, "Isi alamat lengkap minimal 5 karakter.").max(limits.address, "Alamat terlalu panjang."),
  ...rentalSelectionFields,
}).superRefine(validateRentalDuration);

export const createOrderSchema = rentalFormSchema.safeExtend({ rentalItemId: itemIdSchema, requestId: z.uuid() });
export const basketSchema = z.strictObject({ rentalItemId: itemIdSchema });
const chatBody = z.string().trim().min(1, "Isi pesanmu.").max(limits.message, "Pesan terlalu panjang.");
export const chatSchema = z.union([
  z.strictObject({ rentalItemId: itemIdSchema, body: chatBody }),
  z.strictObject({ conversationId: itemIdSchema, body: chatBody }),
]);

export function fieldErrors(error: z.ZodError) {
  return Object.fromEntries(error.issues.map((issue) => [String(issue.path[0] ?? "form"), issue.message]).reverse());
}

export function formStrings(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries());
}

export function paymentReturnOrderId(payment: unknown, orderId: unknown) {
  const candidate = payment ?? (typeof orderId === "string" ? orderId.replace(/^sewa-/, "") : null);
  const id = itemIdSchema.safeParse(candidate);
  return id.success ? id.data : null;
}

export function accountReturnPath(path: string | null) {
  const paymentPrefix = "/akun?payment=";
  if (path?.startsWith(paymentPrefix)) {
    return paymentReturnOrderId(path.slice(paymentPrefix.length), null) ? path : "/";
  }
  return path && (
    path === "/akun" || path === "/admin" || path === "/admin/pesanan" || path === "/mitra" || path === "/mitra/pesanan" ||
    /^\/admin\/toko\/[a-z0-9-]{1,64}$/.test(path) ||
    /^\/barang\/[a-z0-9-]+(?:\/pembayaran)?$/.test(path)
  ) ? path : "/";
}
