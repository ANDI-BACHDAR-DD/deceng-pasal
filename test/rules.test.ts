import { describe, expect, it } from "vitest";
import { contextOf, kindOf, rolesOf } from "@/lib/audit/context";
import { auditOffline, sentences } from "@/lib/audit/offline";
import { RULES } from "@/lib/audit/rules";
import { segment } from "@/lib/contract/segment";
import type { Kind } from "@/lib/contract/types";
import { isArticle } from "@/lib/law/articles";
import { SAMPLES } from "@/lib/samples";

const TITLES: Record<Kind, string> = { EMPLOYMENT: "PERJANJIAN KERJA WAKTU TERTENTU", RENT: "PERJANJIAN SEWA RUMAH", SERVICE: "PERJANJIAN JASA DESAIN", LOAN: "PERJANJIAN PINJAM MEMINJAM UANG", OTHER: "PERJANJIAN KERJA SAMA" };
/** The headline ids that a single sentence brings up. */
function ids(kind: Kind, sentence: string, title = TITLES[kind]): string[] {
  const contract = segment(`${title}\n\nPASAL 1\nKETENTUAN\n\n${sentence}\n\nPASAL 2\nPENUTUP\n\nLain-lain diatur kemudian.`);
  const heads = auditOffline(contract, contextOf(contract, kind)).findings.map((finding) => finding.headline);
  return RULES.filter((rule) => heads.includes(rule.headline)).map((rule) => rule.id);
}

/** [kind, a sentence that takes something away, the rule that must notice, a sentence with the same words that is harmless] */
const PAIRS: [Kind, string, string, string][] = [
  ["EMPLOYMENT", "Karyawan menitipkan ijazah asli kepada Perusahaan selama masa kontrak.", "documents-held", "Perusahaan tidak akan menahan ijazah asli Karyawan."],
  ["EMPLOYMENT", "BPKB kendaraan Pekerja disimpan oleh Perusahaan sampai kontrak selesai.", "documents-held", "Karyawan menyerahkan fotokopi ijazah terakhir."],
  ["EMPLOYMENT", "Karyawati yang hamil dianggap mengundurkan diri.", "family-ban", "Karyawati yang melahirkan berhak atas cuti melahirkan selama 3 bulan."],
  ["EMPLOYMENT", "Karyawan tidak diperkenankan menikah selama masa kontrak.", "family-ban", "Karyawan yang menikah mendapat cuti 3 hari."],
  ["EMPLOYMENT", "Pekerja tidak berhak atas uang lembur.", "overtime-unpaid", "Lembur dibayar sesuai peraturan perundang-undangan."],
  ["EMPLOYMENT", "Kerja lembur sudah termasuk dalam gaji bulanan.", "overtime-unpaid", "Lembur tanpa persetujuan atasan tidak dibayar."],
  ["EMPLOYMENT", "Karyawan wajib menjalani masa percobaan selama 3 bulan.", "probation-in-fixed-term", "Perjanjian ini tidak mensyaratkan masa percobaan."],
  ["EMPLOYMENT", "Jika Karyawan resign sebelum kontrak berakhir, Karyawan wajib membayar denda sebesar 3 kali gaji.", "resignation-penalty", "Karyawan yang mengundurkan diri tidak dikenakan denda."],
  ["EMPLOYMENT", "Karyawan yang berhenti sebelum 2 tahun wajib mengganti biaya pelatihan.", "training-bond", "Biaya pelatihan ditanggung oleh Perusahaan."],
  ["EMPLOYMENT", "Karyawan tidak berhak menuntut pesangon dalam bentuk apa pun.", "severance-denied", "Perusahaan membayar uang kompensasi sesuai peraturan."],
  ["EMPLOYMENT", "Uang kompensasi dapat diberikan sesuai kemampuan Perusahaan.", "compensation-optional", "Perusahaan wajib membayar uang kompensasi satu bulan upah."],
  ["EMPLOYMENT", "Karyawan bersedia menerima gaji di bawah upah minimum.", "wage-below-minimum", "Upah tidak boleh di bawah upah minimum."],
  ["EMPLOYMENT", "Gaji bulan pertama ditahan sampai kontrak selesai.", "wage-held", "Gaji dibayar setiap tanggal 25."],
  ["EMPLOYMENT", "Karyawan kontrak tidak didaftarkan BPJS Ketenagakerjaan.", "no-social-security", "Perusahaan mendaftarkan Karyawan pada BPJS sejak hari pertama."],
  ["EMPLOYMENT", "Selama kontrak Karyawan tidak mendapatkan cuti tahunan.", "no-leave", "Karyawan mendapat cuti tahunan 12 hari kerja."],
  ["EMPLOYMENT", "Waktu kerja adalah 12 (dua belas) jam sehari.", "long-hours", "Waktu kerja adalah 8 jam sehari dan 40 jam seminggu."],
  ["EMPLOYMENT", "Perjanjian ini berlaku selama 5 (lima) tahun.", "fixed-term-too-long", "Perjanjian ini berlaku selama 2 (dua) tahun."],
  ["EMPLOYMENT", "Perusahaan berhak memindahkan Karyawan ke cabang lain sewaktu-waktu.", "transfer-at-will", "Perusahaan tidak dapat memindahkan Karyawan ke cabang lain secara sepihak."],
  ["EMPLOYMENT", "Karyawan dilarang bekerja di perusahaan pesaing selama 2 tahun setelah kontrak berakhir.", "non-compete", "Setelah kontrak berakhir Karyawan bebas bekerja di mana pun."],
  ["EMPLOYMENT", "Perusahaan dapat memutuskan hubungan kerja secara sepihak.", "dismissal-at-will", "Perusahaan tidak dapat memutuskan hubungan kerja secara sepihak."],
  ["RENT", "Uang deposit tidak dapat dikembalikan.", "deposit-forfeited", "Uang jaminan dikembalikan paling lambat 14 hari setelah sewa berakhir."],
  ["RENT", "Deposit akan dikembalikan setelah kamar diperiksa.", "deposit-no-deadline", "Deposit dikembalikan pada hari penyerahan kunci."],
  ["RENT", "Pemilik dapat menyesuaikan harga sewa sewaktu-waktu.", "rent-raise-at-will", "Harga sewa tidak akan mengalami kenaikan selama masa sewa."],
  ["RENT", "Segala kerusakan bangunan menjadi tanggung jawab Penyewa.", "all-repairs", "Kerusakan akibat kelalaian Penyewa menjadi tanggung jawab Penyewa."],
  ["RENT", "Pemilik berhak masuk ke kamar kapan saja.", "entry-at-will", "Pemilik tidak boleh masuk ke kamar tanpa izin Penyewa."],
  ["RENT", "Uang sewa yang telah dibayar tidak dapat diminta kembali.", "rent-not-refunded", "Pemilik mengembalikan uang sewa yang belum dijalani."],
  ["RENT", "Jika rumah dijual, Penyewa wajib mengosongkan rumah.", "sale-ends-rent", "Penjualan rumah tidak mengakhiri sewa."],
  ["RENT", "Pemilik berhak menyita barang milik Penyewa yang menunggak.", "tenant-goods-seized", "Pemilik tidak berhak menahan barang Penyewa."],
  ["RENT", "Pemilik dapat mengakhiri sewa dengan pemberitahuan 3 (tiga) hari sebelumnya.", "termination-at-will", "Kedua belah pihak dapat mengakhiri sewa dengan pemberitahuan 60 hari sebelumnya."],
  ["SERVICE", "Klien dapat menghentikan proyek tanpa membayar pekerjaan yang sudah berjalan.", "cancel-without-pay", "Jika proyek dibatalkan, Klien membayar pekerjaan yang telah selesai."],
  ["SERVICE", "Pelunasan dilakukan setelah Klien puas.", "paid-when-satisfied", "Pelunasan dilakukan 7 hari setelah serah terima."],
  ["SERVICE", "Desainer mengerjakan revisi tidak terbatas.", "unlimited-revisions", "Desainer mengerjakan paling banyak dua kali revisi."],
  ["SERVICE", "Hak cipta beralih kepada Klien sejak perjanjian ditandatangani.", "rights-before-payment", "Hak cipta beralih kepada Klien setelah pelunasan."],
  ["SERVICE", "Biaya dibayar sekaligus setelah seluruh pekerjaan selesai.", "paid-only-at-end", "Biaya dibayar dalam tiga termin."],
  ["LOAN", "Jika terlambat, sepeda motor jaminan menjadi milik Pemberi Pinjaman.", "collateral-becomes-theirs", "Jaminan dikembalikan setelah utang lunas."],
  ["LOAN", "Pemberi Pinjaman berhak menarik kendaraan di mana pun berada.", "repossession-at-will", "Pemberi Pinjaman tidak boleh menarik kendaraan secara sepihak."],
  ["LOAN", "Kreditur dapat menghubungi keluarga dan atasan Peminjam.", "debt-shaming", "Pemberi Pinjaman tidak akan menyebarkan data Peminjam."],
  ["LOAN", "Peminjam yang melunasi lebih awal tetap membayar seluruh bunga.", "early-payoff-punished", "Pelunasan lebih awal tidak dikenai denda."],
  ["LOAN", "Pinjaman dikenai jasa sebesar 4% (empat persen) setiap bulan.", "high-interest", "Pinjaman tidak dikenakan bunga."],
  ["LOAN", "Pinjaman dikenai bunga 5% per bulan.", "high-interest", "Pinjaman dikenai bunga 6% per tahun."],
  ["LOAN", "Keterlambatan dikenai denda Rp50.000 per hari.", "penalty-uncapped", "Keterlambatan dikenai denda 0,1% per hari, paling banyak 5%."],
  ["SERVICE", "Pelaksana menanggung segala kerugian Klien tanpa batas.", "liability-unlimited", "Pelaksana tidak bertanggung jawab atas kerugian tidak langsung."],
  ["OTHER", "Pihak Pertama dapat mengubah ketentuan perjanjian ini sewaktu-waktu.", "terms-changed-at-will", "Perjanjian ini tidak dapat diubah tanpa persetujuan kedua pihak."],
  ["OTHER", "Pihak Kedua melepaskan segala hak untuk menuntut Pihak Pertama.", "right-to-sue-waived", "Para pihak dapat mengajukan gugatan ke pengadilan negeri."],
  ["OTHER", "Para pihak sepakat mengesampingkan Pasal 1266 KUHPerdata.", "court-skipped", "Para pihak tunduk pada KUHPerdata."],
  ["OTHER", "Perjanjian ini diperpanjang secara otomatis setiap tahun.", "renews-by-itself", "Perjanjian ini tidak diperpanjang secara otomatis."],
  ["OTHER", "Keputusan Pihak Pertama bersifat final.", "one-side-decides", "Putusan pengadilan bersifat final."],
  ["OTHER", "Pihak Kedua membayar sebesar Rp............... setiap bulan.", "left-blank", "Pihak Kedua membayar sebesar Rp1.000.000 setiap bulan."],
];

describe("predatory clauses", () => {
  it.each(PAIRS)("%s: %s", (kind, bad, rule, good) => {
    expect(ids(kind, bad)).toContain(rule);
    expect(ids(kind, good), good).toEqual([]);
  });
  it("has a pair of sentences for every rule", () => {
    expect(RULES.map((rule) => rule.id).filter((id) => id !== "probation-too-long" && !PAIRS.some((pair) => pair[2] === id))).toEqual([]);
  });
  it("allows three months of probation in a permanent contract, but not six", () => {
    const title = "PERJANJIAN KERJA WAKTU TIDAK TERTENTU";
    expect(ids("EMPLOYMENT", "Karyawan menjalani masa percobaan selama 3 (tiga) bulan.", title)).toEqual([]);
    expect(ids("EMPLOYMENT", "Karyawan menjalani masa percobaan selama 6 (enam) bulan.", title)).toEqual(["probation-too-long"]);
  });
  it("names laws that exist in the catalogue, and fills in the names of the parties", () => {
    for (const rule of RULES) {
      expect(rule.basis.length).toBeGreaterThan(0);
      expect(rule.basis.every(isArticle)).toBe(true);
    }
    const contract = segment("PERJANJIAN SEWA\n\n1. Budi, selanjutnya disebut sebagai PIHAK PERTAMA.\n\n2. Sari, selanjutnya disebut PIHAK KEDUA.\n\nPASAL 1\nDEPOSIT\n\nUang deposit tidak dapat dikembalikan.\n\nPASAL 2\nLAIN\n\nLain-lain.");
    expect(auditOffline(contract).findings[0]!.ask!.revision).toMatch(/^PIHAK PERTAMA mengembalikan/);
  });
});

describe("the sample contracts", () => {
  it.each(SAMPLES.map((sample) => [sample.slug, sample] as const))("%s: the rules find the same clauses as the notes written by hand", (_, { contract, audit }) => {
    const { findings } = auditOffline(contract);
    const risky = (list: typeof findings) => [...new Set(list.filter((finding) => finding.risk !== "FAIR").map((finding) => finding.clause))].sort();
    expect(risky(findings)).toEqual(risky(audit.findings));
    // Every excerpt stands in its clause word for word, or the page could not underline it.
    for (const finding of findings) expect(contract.clauses.find((clause) => clause.id === finding.clause)!.paragraphs.some((paragraph) => paragraph.includes(finding.excerpt))).toBe(true);
  });
  it("are recognised for what they are", () => {
    expect(SAMPLES.map(({ contract }) => kindOf(contract))).toEqual(["EMPLOYMENT", "RENT", "SERVICE"]);
    expect(SAMPLES.map(({ contract }) => rolesOf(contract, "OTHER"))).toEqual([{ strong: "Perusahaan", weak: "Karyawan" }, { strong: "Pemilik", weak: "Penyewa" }, { strong: "Klien", weak: "Pengembang" }]);
  });
});

describe("a contract without known patterns", () => {
  it("is not called safe", () => {
    const { findings, summary } = auditOffline(segment("PERJANJIAN KERJA SAMA\n\nPASAL 1\nTUJUAN\n\nPara pihak bekerja sama.\n\nPASAL 2\nPENUTUP\n\nSelesai."));
    expect(findings).toEqual([]);
    expect(summary).toContain("belum berarti kontraknya aman");
  });
});
describe("sentences", () => {
  it("does not break at amounts and abbreviations", () => {
    expect(sentences("(1) Upah sebesar Rp5.800.000 dibayar oleh PT. Maju Jaya No. 12. Tunjangan dibayar 10%. Selesai.")).toEqual(["Upah sebesar Rp5.800.000 dibayar oleh PT. Maju Jaya No. 12.", "Tunjangan dibayar 10%.", "Selesai."]);
  });
});

describe("a balanced contract in everyday wording", () => {
  it("raises no alarm", () => {
    const text = `PERJANJIAN KERJA WAKTU TERTENTU

PASAL 1
JANGKA WAKTU

Perjanjian ini berlaku selama 12 (dua belas) bulan dan tidak mensyaratkan masa percobaan.

PASAL 2
UPAH

(1) Perusahaan membayar upah sebesar Rp6.500.000 setiap bulan paling lambat tanggal 28.

(2) Pemotongan upah hanya dilakukan untuk iuran yang diwajibkan peraturan perundang-undangan.

PASAL 3
LEMBUR

Lembur dilakukan atas perintah tertulis Perusahaan dan persetujuan Karyawan, serta dibayar dengan upah lembur.

PASAL 4
KERAHASIAAN

Karyawan menjaga kerahasiaan informasi Perusahaan selama 2 (dua) tahun setelah perjanjian berakhir.

PASAL 5
PERUBAHAN

Perubahan perjanjian ini hanya sah jika dibuat tertulis dan ditandatangani kedua belah pihak. Perusahaan tidak dapat mengubah tugas dan lokasi kerja tanpa persetujuan Karyawan.

PASAL 6
PENGAKHIRAN

(1) Karyawan dapat mengundurkan diri dengan pemberitahuan tertulis 30 (tiga puluh) hari sebelumnya.

(2) Pihak yang mengakhiri perjanjian sebelum waktunya memenuhi kewajibannya sesuai peraturan perundang-undangan.

(3) Pada saat perjanjian berakhir, Perusahaan membayar uang kompensasi sesuai peraturan perundang-undangan.

PASAL 7
DOKUMEN

Karyawan menyerahkan fotokopi KTP dan ijazah. Perusahaan tidak menyimpan dokumen asli milik Karyawan.
`;
    expect(auditOffline(segment(text)).findings).toEqual([]);
  });
  it("is not disturbed by the proposals that this app makes itself", () => {
    // Each proposal is meant to be fair, so no rule may object to it.
    const complaints: string[] = [];
    for (const rule of RULES) {
      if (rule.id === "high-interest") continue; // leaves the rate open on purpose
      for (const kind of rule.kinds ?? (["OTHER"] as const)) {
        const contract = segment(`${rule.id === "probation-too-long" ? "PERJANJIAN KERJA WAKTU TIDAK TERTENTU" : TITLES[kind]}\n\nPASAL 1\nKETENTUAN\n\n${rule.ask.revision.replaceAll("{kuat}", "Pihak Pertama").replaceAll("{lemah}", "Pihak Kedua")}\n\nPASAL 2\nPENUTUP\n\nSelesai.`);
        complaints.push(...auditOffline(contract, contextOf(contract, kind)).findings.map((finding) => `${rule.id}, ${kind}: ${finding.headline}`));
      }
    }
    expect(complaints).toEqual([]);
  });
});
