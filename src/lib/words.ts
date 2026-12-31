const UNITS = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];

function spell(value: number): string {
  if (value < 12) return UNITS[value]!;
  if (value < 20) return `${spell(value - 10)} belas`;
  const steps: [number, string, string | null][] = [[100, "puluh", null], [1000, "ratus", "seratus"], [1_000_000, "ribu", "seribu"], [1_000_000_000, "juta", null], [1_000_000_000_000, "miliar", null], [1_000_000_000_000_000, "triliun", null]];
  const [limit, name, one] = steps.find(([top]) => value < top)!;
  const size = limit === 100 ? 10 : limit === 1000 ? 100 : limit / 1000;
  const many = Math.floor(value / size);
  return `${many === 1 && one ? one : `${spell(many)} ${name}`} ${spell(value % size)}`.trim();
}
/** A whole number in Indonesian words, as contracts write it in brackets. */
export function inWords(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0 || value >= 1_000_000_000_000_000) throw new RangeError("Not a number that a contract would hold");
  return value === 0 ? "nol" : spell(value);
}

const grouped = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
export const digits = (value: number): string => grouped.format(value);
export const rupiah = (value: number): string => `Rp${digits(value)}`;
export const rupiahInWords = (value: number): string => `${rupiah(value)} (${inWords(value)} rupiah)`;
/** "14 (empat belas) hari" */
export const count = (value: number, unit: string): string => `${value} (${inWords(value)}) ${unit}`;

const DAY = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" });
const DATE = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const parse = (iso: string): Date | null => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00Z`) : null;
  return date && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? date : null;
};
export const longDate = (iso: string): string | null => {
  const date = parse(iso);
  return date && DATE.format(date);
};
export const weekday = (iso: string): string | null => {
  const date = parse(iso);
  return date && DAY.format(date);
};
/** The day that lies some months later. 31 January and one month make 28 or 29 February. */
export function addMonths(iso: string, months: number): string | null {
  const date = parse(iso);
  if (!date) return null;
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, Math.min(date.getUTCDate(), last))).toISOString().slice(0, 10);
}
export function addDays(iso: string, days: number): string | null {
  const date = parse(iso);
  return date && new Date(date.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}
