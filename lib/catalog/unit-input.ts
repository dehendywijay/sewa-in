import { z } from "zod";
import { calendarDate, todayInJakarta } from "../validation";

export const unitIdSchema = z.string().regex(/^[a-z0-9-]{1,90}$/, "Unit tidak valid.");
export const serviceBlockIdSchema = z.string().regex(/^[a-z0-9-]{1,64}$/, "Jadwal servis tidak valid.");
export const unitActivationSchema = z.strictObject({ active: z.boolean("Pilih status unit yang valid.") });

export const unitServiceSchema = z.strictObject({
  startDate: calendarDate.refine((value) => value >= todayInJakarta(), "Pilih tanggal mulai hari ini atau setelahnya."),
  endDate: calendarDate,
  note: z.string().trim().max(200, "Catatan servis maksimal 200 karakter.").optional(),
}).refine(({ startDate, endDate }) => endDate >= startDate, {
  path: ["endDate"],
  message: "Tanggal terakhir servis harus sama atau setelah tanggal mulai.",
});

export type UnitServiceInput = z.output<typeof unitServiceSchema>;
