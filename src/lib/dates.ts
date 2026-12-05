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
