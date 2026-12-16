const dayMs = 86_400_000;
export const lastCalendarDate = "9999-12-31";

export function addCalendarDays(date: string, days: number) {
  return new Date(Math.min(Date.parse(date) + days * dayMs, Date.parse(lastCalendarDate))).toISOString().slice(0, 10);
}

export function calendarMonthDates(month: string) {
  const first = new Date(`${month}-01T00:00:00Z`);
  const last = new Date(first);
  last.setUTCMonth(first.getUTCMonth() + 1, 0);
  return Array.from({ length: last.getUTCDate() }, (_, index) => addCalendarDays(`${month}-01`, index));
}

export function shiftCalendarMonth(month: string, step: -1 | 1) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + step);
  return date.toISOString().slice(0, 7);
}
