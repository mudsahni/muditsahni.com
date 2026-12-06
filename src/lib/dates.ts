// Fixed month names in UTC: Intl's en-GB short months vary by ICU version ("Sep" vs "Sept").
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const day = (d: Date) => d.getUTCDate();
const month = (d: Date) => MONTHS[d.getUTCMonth()];

export function formatShort(d: Date): string {
  return `${day(d)} ${month(d).slice(0, 3)} ${d.getUTCFullYear()}`;
}

export function formatLong(d: Date): string {
  return `${day(d)} ${month(d)} ${d.getUTCFullYear()}`;
}

export function formatDayMonth(d: Date): string {
  return `${day(d)} ${month(d).slice(0, 3)}`;
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** The date a note's filename starts with ("2026-12-06-1432" → 6 Dec 2026), if it is a real date. */
export function dateFromId(id: string): Date | undefined {
  const ymd = /^(\d{4}-\d{2}-\d{2})/.exec(id)?.[1];
  if (!ymd) return undefined;
  const d = new Date(`${ymd}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && isoDate(d) === ymd ? d : undefined;
}
