import type { Basis } from "@/lib/contract/types";
import { addDays, addMonths, digits, rupiah } from "@/lib/words";

export type Tenure = { years: number; months: number; days: number };
export type Line = { name: string; formula: string; amount: number; basis: Basis };
export type Outcome = { lines: Line[]; total: number; notes: string[] };

const law = (article: string, says: string): Basis => ({ law: "UU27", article: `Pasal ${article}`, says });

/** Months of service, with days as thirtieths of a month. */
export const monthsOf = ({ years, months, days }: Tenure): number => years * 12 + months + days / 30;
export const fullYears = (tenure: Tenure): number => Math.floor(monthsOf(tenure) / 12 + 1e-9);

/** From the first to the last day of work, both included: 4 January 2027 to 3 January 2028 is one year. Null if the days are the wrong way round. */
export function tenureBetween(first: string, last: string): Tenure | null {
  const end = addDays(last, 1);
  if (!end || !addDays(first, 0) || end <= first) return null;
  let months = 0;
  while (addMonths(first, months + 1)! <= end) months += 1;
  const from = addMonths(first, months)!;
  return { years: Math.floor(months / 12), months: months % 12, days: Math.round((Date.parse(end) - Date.parse(from)) / 86_400_000) };
}

/** Article 232 (2): one month of wages for every year begun, up to nine. */
export const severanceMonths = (years: number): number => Math.min(9, Math.floor(years) + 1);
/** Article 232 (3): nothing before three years, then one month more every three years, and ten from the 24th year on. */
export const serviceMonths = (years: number): number => (years < 3 ? 0 : years >= 24 ? 10 : Math.floor(years / 3) + 1);

export type Contracted = { wage: number; tenure: Tenure };
/** What an employer owes when a fixed-term contract ends. */
export function compensation({ wage, tenure }: Contracted): Outcome {
  const months = monthsOf(tenure);
  const basis: Basis = { law: "PP35", article: "Pasal 16", says: "Masa kerja dibagi 12, dikali satu bulan upah. Diberikan kepada pekerja dengan masa kerja paling sedikit satu bulan terus-menerus." };
  if (months < 1) return { lines: [], total: 0, notes: ["Uang kompensasi diberikan untuk masa kerja paling sedikit satu bulan terus-menerus."] };
  const shown = digits(Math.floor(months)) + (tenure.days > 0 ? ` bulan ${tenure.days} hari` : " bulan");
  const amount = Math.round((wage * months) / 12);
  const notes = ["Kalau kontrak diperpanjang, uang kompensasi dibayar pada akhir setiap jangka waktu, bukan hanya sekali di akhir."];
  if (months > 60) notes.unshift("Masa kerja ini melebihi batas PKWT. Tanyakan apakah hubungan kerjanya sudah menjadi tetap.");
  return { lines: [{ name: "Uang kompensasi", formula: `${shown} ÷ 12 × ${rupiah(wage)}`, amount, basis }], total: amount, notes };
}

export type Reason = { id: string; name: string; group: "Keputusan atau keadaan perusahaan" | "Keadaan pekerja" | "Pengunduran diri dan pelanggaran"; severance: number; service: number; /** Separation pay instead of severance. */ parting: boolean; article: string };
/** Reasons for the end of employment and what each multiplies the basic sums with: articles 236 to 249 of UU 27/2026. */
export const REASONS: readonly Reason[] = [
  { id: "loss", name: "Perusahaan tutup karena rugi terus-menerus 2 tahun", group: "Keputusan atau keadaan perusahaan", severance: 1, service: 1, parting: false, article: "237" },
  { id: "closed", name: "Perusahaan tutup permanen atas keputusan pemilik", group: "Keputusan atau keadaan perusahaan", severance: 1, service: 1.5, parting: false, article: "238" },
  { id: "force", name: "Perusahaan tutup karena keadaan memaksa", group: "Keputusan atau keadaan perusahaan", severance: 1, service: 1, parting: false, article: "239" },
  { id: "bankrupt", name: "Perusahaan pailit atau menunda pembayaran utang", group: "Keputusan atau keadaan perusahaan", severance: 1, service: 1, parting: false, article: "240" },
  { id: "merger-refused", name: "Perusahaan bergabung atau diambil alih dan tidak menerima Anda", group: "Keputusan atau keadaan perusahaan", severance: 2, service: 1, parting: false, article: "236" },
  { id: "merger-leave", name: "Perusahaan bergabung atau diambil alih dan Anda tidak bersedia lanjut", group: "Keputusan atau keadaan perusahaan", severance: 1, service: 1, parting: false, article: "236" },
  { id: "employer-fault", name: "Anda meminta PHK karena perusahaan melanggar kewajibannya", group: "Keputusan atau keadaan perusahaan", severance: 2, service: 1, parting: false, article: "241" },
  { id: "pension", name: "Memasuki usia pensiun", group: "Keadaan pekerja", severance: 2, service: 1, parting: false, article: "247" },
  { id: "illness", name: "Sakit berkepanjangan atau disabilitas akibat kecelakaan kerja lebih dari 12 bulan", group: "Keadaan pekerja", severance: 2, service: 2, parting: false, article: "246" },
  { id: "death", name: "Pekerja meninggal dunia, dibayarkan kepada ahli waris", group: "Keadaan pekerja", severance: 2, service: 1, parting: false, article: "249" },
  { id: "resigned", name: "Mengundurkan diri atas kemauan sendiri", group: "Pengunduran diri dan pelanggaran", severance: 0, service: 0, parting: true, article: "242" },
  { id: "warned", name: "Melanggar aturan setelah tiga surat peringatan", group: "Pengunduran diri dan pelanggaran", severance: 1, service: 1, parting: false, article: "244" },
  { id: "absent", name: "Mangkir 5 hari kerja dan sudah dipanggil dua kali", group: "Pengunduran diri dan pelanggaran", severance: 0, service: 0, parting: true, article: "243" },
  { id: "detained", name: "Ditahan pihak berwajib, tanpa kerugian bagi perusahaan", group: "Pengunduran diri dan pelanggaran", severance: 0, service: 1, parting: false, article: "245" },
  { id: "detained-loss", name: "Ditahan pihak berwajib, dengan kerugian bagi perusahaan", group: "Pengunduran diri dan pelanggaran", severance: 0, service: 0, parting: true, article: "245" },
];
export const reasonOf = (id: string): Reason => REASONS.find((reason) => reason.id === id) ?? REASONS[0]!;

export type Permanent = { wage: number; tenure: Tenure; reason: Reason; /** Days of annual leave that were not taken. */ leave: number; workdays: 5 | 6; /** The way home to where the employee was hired. */ travel: number; /** Separation pay by the rules of the company. */ parting: number };
const times = (factor: number) => String(factor).replace(".", ",");

/** What an employer owes when a permanent employment ends: severance, long-service pay and compensation of rights. */
export function severance({ wage, tenure, reason, leave, workdays, travel, parting }: Permanent): Outcome {
  const years = fullYears(tenure);
  const lines: Line[] = [];
  const add = (name: string, months: number, factor: number, basis: Basis) => {
    if (months > 0 && factor > 0) lines.push({ name, formula: `${months} bulan × ${rupiah(wage)}${factor === 1 ? "" : ` × ${times(factor)}`}`, amount: Math.round(wage * months * factor), basis });
  };
  add("Uang pesangon", severanceMonths(years), reason.severance, law("232 ayat (2)", `Satu bulan upah untuk setiap tahun yang dimulai, paling banyak 9. Pengalinya ${times(reason.severance)} menurut Pasal ${reason.article}.`));
  add("Uang penghargaan masa kerja", serviceMonths(years), reason.service, law("232 ayat (3)", `Mulai masa kerja 3 tahun, 2 sampai 10 bulan upah. Pengalinya ${times(reason.service)} menurut Pasal ${reason.article}.`));
  if (reason.parting) {
    const least = Math.max(wage, parting);
    lines.push({ name: "Uang pisah", formula: parting > wage ? "Menurut aturan perusahaan" : `Paling sedikit 1 bulan × ${rupiah(wage)}`, amount: least, basis: law("233", "Besarnya diatur dalam perjanjian kerja atau peraturan perusahaan. Kalau tidak diatur, paling sedikit satu bulan upah.") });
  }
  if (leave > 0) lines.push({ name: "Cuti yang belum diambil", formula: `${digits(leave)} hari × ${rupiah(wage)} ÷ ${workdays === 6 ? 25 : 21}`, amount: Math.round((wage * leave) / (workdays === 6 ? 25 : 21)), basis: law("232 ayat (4)", "Uang penggantian hak mencakup cuti tahunan yang belum diambil dan belum gugur. Upah sehari dihitung dengan pembagi 25 atau 21 menurut PP 36/2021 Pasal 17.") });
  if (travel > 0) lines.push({ name: "Ongkos pulang", formula: "Biaya nyata untuk Anda dan keluarga", amount: Math.round(travel), basis: law("232 ayat (4)", "Uang penggantian hak mencakup ongkos pulang ke tempat pekerja diterima bekerja.") });
  const notes = ["Hak lain yang disebut di perjanjian kerja, peraturan perusahaan, atau perjanjian kerja bersama ditambahkan di luar hitungan ini."];
  if (reason.severance > 0 && years < 3) notes.unshift("Uang penghargaan masa kerja baru ada mulai masa kerja 3 tahun.");
  return { lines, total: lines.reduce((sum, line) => sum + line.amount, 0), notes };
}
