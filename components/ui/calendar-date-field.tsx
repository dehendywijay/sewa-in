"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { calendarMonthDates, shiftCalendarMonth } from "@/lib/calendar-dates";
import { Button, IconButton } from "./button";
import { Icon } from "./icon";
import { Modal } from "./modal";
import styles from "./calendar-date-field.module.css";
import fieldStyles from "./form-field.module.css";

const dateDisplay = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });
const monthDisplay = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const weekdays = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const arrowSteps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
type LoadDates = (month: string, signal: AbortSignal) => Promise<string[]>;

type CalendarFieldProps = {
  name: string;
  label: string;
  value: string;
  min: string;
  max: string;
  disabled?: boolean;
  hint?: string;
  error?: string;
  loadDates: LoadDates;
  onSelect: (date: string) => void;
};

export function CalendarDateField({ name, label, value, min, max, disabled, hint, error, loadDates, onSelect }: CalendarFieldProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const message = error || hint;

  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return (
    <div className={fieldStyles.field}>
      <label htmlFor={id}>{label}</label>
      <input type="hidden" name={name} value={value} />
      <button ref={trigger} id={id} type="button" className={`${fieldStyles.control} ${styles.trigger}`}
        data-invalid={!!error} data-selected={!!value} aria-haspopup="dialog"
        aria-describedby={message ? `${id}-info` : undefined} disabled={disabled} onClick={() => setOpen(true)}>
        <Icon name="calendar" size={19} />
        {value ? dateDisplay.format(new Date(value)) : "Pilih tanggal"}
      </button>
      {message && <p id={`${id}-info`} className={error ? fieldStyles.error : fieldStyles.hint}>{message}</p>}
      {open && <Modal title={label} onClose={close}>
        <Calendar value={value} min={min} max={max} loadDates={loadDates} onSelect={(date) => { onSelect(date); close(); }} />
      </Modal>}
    </div>
  );
}

function Calendar({ value, min, max, loadDates, onSelect }: Pick<CalendarFieldProps, "value" | "min" | "max" | "loadDates" | "onSelect">) {
  const [month, setMonth] = useState(() => (value && value >= min && value <= max ? value : min).slice(0, 7));
  const [result, setResult] = useState<{ available: Set<string> } | { failed: true } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const first = `${month}-01`;
  const title = monthDisplay.format(new Date(first));
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const dates = calendarMonthDates(month);
  const weeks = Math.ceil((dates.length + offset) / 7);
  const available = result && "available" in result ? result.available : null;

  useEffect(() => {
    const controller = new AbortController();
    loadDates(month, controller.signal)
      .then((dates) => { if (!controller.signal.aborted) setResult({ available: new Set(dates) }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ failed: true }); });
    return () => controller.abort();
  }, [month, loadDates, attempt]);

  function changeMonth(step: -1 | 1) {
    setResult(null);
    setMonth((current) => shiftCalendarMonth(current, step));
  }

  function moveDayFocus(event: KeyboardEvent<HTMLTableElement>) {
    const step = arrowSteps[event.key];
    const day = event.target instanceof HTMLButtonElement ? Number(event.target.dataset.day) : NaN;
    if (!step || !Number.isInteger(day)) return;
    event.preventDefault();
    for (let next = day + step; next >= 1 && next <= dates.length; next += step) {
      const button = event.currentTarget.querySelector<HTMLButtonElement>(`button[data-day="${next}"]:enabled`);
      if (button) { button.focus(); return; }
    }
  }

  return (
    <div className={styles.calendar}>
      <div className={styles.navigation}>
        <IconButton icon="arrowLeft" label="Bulan sebelumnya" disabled={month <= min.slice(0, 7)} onClick={() => changeMonth(-1)} />
        <p aria-live="polite">{title}</p>
        <IconButton icon="arrow" label="Bulan berikutnya" disabled={month >= max.slice(0, 7)} onClick={() => changeMonth(1)} />
      </div>
      <table className={styles.days} aria-label={`Kalender ${title}`} onKeyDown={moveDayFocus}>
        <thead><tr>{weekdays.map((day) => <th scope="col" key={day}>{day}</th>)}</tr></thead>
        <tbody>{Array.from({ length: weeks }, (_, week) => (
          <tr key={week}>{weekdays.map((weekday, column) => {
            const day = week * 7 + column - offset + 1;
            const date = dates[day - 1];
            const enabled = Boolean(date && date >= min && date <= max && available?.has(date));
            return <td key={weekday}>{date && (
              <button type="button" data-day={day} aria-label={`${dateDisplay.format(new Date(date))}${available && !enabled ? ", tidak tersedia" : ""}`}
                aria-pressed={date === value} disabled={!enabled} onClick={() => onSelect(date)}>{day}</button>
            )}</td>;
          })}</tr>
        ))}</tbody>
      </table>
      {!result ? <p className={styles.status} role="status">Memuat ketersediaan tanggal…</p>
        : "failed" in result ? (
          <div className={styles.status}>
            <p role="alert">Ketersediaan tanggal belum bisa dimuat.</p>
            <Button variant="outline" onClick={() => { setResult(null); setAttempt((current) => current + 1); }}>Coba lagi</Button>
          </div>
        ) : <p className={styles.status} role="status">
          {available?.size ? "Tanggal yang dicoret tidak bisa dipilih." : "Tidak ada tanggal tersedia pada bulan ini."}
        </p>}
    </div>
  );
}
