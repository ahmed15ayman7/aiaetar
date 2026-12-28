// Days as the API writes them (YYYY-MM-DD). All arithmetic is in UTC, so a clock change never moves a day.
const at = (iso: string) => new Date(`${iso}T00:00:00Z`);
const write = (date: Date) => date.toISOString().slice(0, 10);

export function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(at(value).getTime()) && write(at(value)) === value;
}

export function addDays(iso: string, days: number): string {
  const date = at(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return write(date);
}

// 31 January and a month is the last day of February, not the first days of March.
export function addMonths(iso: string, months: number): string {
  const date = at(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return write(date);
}

// Days since Saturday, the first day of the week here.
export const weekday = (iso: string) => (at(iso).getUTCDay() + 1) % 7;

// Six weeks, so the calendar keeps its height from one month to the next.
export function monthDays(iso: string): string[] {
  const first = `${iso.slice(0, 8)}01`;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - weekday(first)));
}

export function today(): string {
  const now = new Date();
  return write(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}
