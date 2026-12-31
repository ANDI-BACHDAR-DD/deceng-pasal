import type { Contract, Kind } from "@/lib/contract/types";

/** The two sides under the names that the contract gives them. `weak` is the side that usually has to accept the terms. */
export type Roles = { strong: string; weak: string };
export type Context = { kind: Kind; /** A fixed-term employment contract, for which stricter rules hold. */ fixedTerm: boolean; roles: Roles; /** Words that stand for either side. */ strong: RegExp; weak: RegExp };

export const KIND_NAMES: Record<Kind, string> = { EMPLOYMENT: "Kontrak kerja", RENT: "Sewa-menyewa", SERVICE: "Jasa atau proyek", LOAN: "Pinjam-meminjam", OTHER: "Kontrak lain" };
const USUAL: Record<Kind, Roles> = {
  EMPLOYMENT: { strong: "Perusahaan", weak: "Karyawan" },
  RENT: { strong: "Pemilik", weak: "Penyewa" },
  SERVICE: { strong: "Klien", weak: "Pelaksana" },
  LOAN: { strong: "Pemberi Pinjaman", weak: "Peminjam" },
  OTHER: { strong: "Pihak Pertama", weak: "Pihak Kedua" },
};
const SIGNS: Record<Exclude<Kind, "OTHER">, RegExp> = {
  EMPLOYMENT: /\b(?:perjanjian kerja(?!\s?sama)|kontrak kerja|pkwtt?|karyawan|pekerja|buruh|upah|gaji|lembur|masa percobaan|hubungan kerja|ijazah)\b/giu,
  RENT: /\b(?:sewa|menyewa|menyewakan|penyewa|kos|kost|ruko|kontrakan|uang jaminan sewa|deposit|kamar|bangunan)\b/giu,
  SERVICE: /\b(?:jasa|freelance|freelancer|lepas|klien|pengembang|desainer|proyek|revisi|pekerjaan|konsultan|vendor|serah terima|termin|hak cipta)\b/giu,
  LOAN: /\b(?:pinjam|pinjaman|meminjam|peminjam|utang|hutang|kreditur|debitur|bunga|angsuran|cicilan|agunan|jatuh tempo)\b/giu,
};

const textOf = (contract: Contract) => [...contract.opening, ...contract.clauses.flatMap((clause) => [clause.title, ...clause.paragraphs]), ...contract.closing].join("\n");

/** Guesses what kind of contract it is. Words in its title count for more, because a contract for a service also speaks of work and wages. */
export function kindOf(contract: Contract): Kind {
  const body = textOf(contract);
  const points = (Object.keys(SIGNS) as Exclude<Kind, "OTHER">[]).map((kind) => ({ kind, points: (body.match(SIGNS[kind])?.length ?? 0) + (contract.title.match(SIGNS[kind])?.length ?? 0) * 25 }));
  const best = points.sort((a, b) => b.points - a.points)[0]!;
  return best.points >= 3 ? best.kind : "OTHER";
}

const NAMED = /selanjutnya(?:\s+dalam\s+perjanjian\s+ini)?\s+(?:disebut|dinamakan)(?:\s+juga)?(?:\s+sebagai)?\s*[:"“'‘(]*\s*(\p{Lu}[\p{L}]*(?:\s+\p{Lu}[\p{L}]*){0,3})/giu;
const WEAK = /^(?:karyawan|karyawati|pekerja|penyewa|pengembang|pelaksana|freelancer|pekerja lepas|kontraktor|desainer|konsultan|vendor|penyedia jasa|penerima (?:kerja|tugas|pinjaman|informasi)|peminjam|debitur|pihak kedua|pihak ii)$/iu;
const STRONG = /^(?:perusahaan|pengusaha|pemberi (?:kerja|tugas|pinjaman|informasi|sewa)|pemilik|klien|pemesan|pengguna jasa|kreditur|pihak pertama|pihak kesatu|pihak i)$/iu;

export function rolesOf(contract: Contract, kind: Kind): Roles {
  const names = [...new Set([...contract.opening.join("\n").matchAll(NAMED)].map((match) => match[1]!.trim()))].filter((name) => !/^para pihak$/iu.test(name));
  const usual = USUAL[kind];
  const weak = names.find((name) => WEAK.test(name));
  const strong = names.find((name) => STRONG.test(name) && name !== weak);
  return { strong: strong ?? names.find((name) => name !== weak) ?? usual.strong, weak: weak ?? names.find((name) => name !== (strong ?? names[0])) ?? usual.weak };
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function contextOf(contract: Contract, kind: Kind = kindOf(contract)): Context {
  const roles = rolesOf(contract, kind);
  const body = `${contract.title}\n${textOf(contract)}`;
  return {
    kind,
    fixedTerm: kind === "EMPLOYMENT" && /\bpkwt\b|waktu tertentu/iu.test(body) && !/\bpkwtt\b|waktu tidak tertentu/iu.test(contract.title),
    roles,
    strong: new RegExp(`\\b(?:${escape(roles.strong)}|perusahaan|pengusaha|pemberi kerja|pemberi tugas|pemberi pinjaman|kreditur|pemilik|pemberi sewa|yang menyewakan|klien|pemesan|pihak pertama|pihak kesatu)\\b`, "iu"),
    weak: new RegExp(`\\b(?:${escape(roles.weak)}|karyawan|pekerja|penyewa|pengembang|pelaksana|penerima kerja|penerima tugas|penyedia jasa|peminjam|penerima pinjaman|debitur|pihak kedua)\\b`, "iu"),
  };
}
