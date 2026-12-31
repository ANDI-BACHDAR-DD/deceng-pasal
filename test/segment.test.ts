import { describe, expect, it } from "vitest";
import { paragraphs, segment, wordsOf } from "@/lib/contract/segment";

const labels = (text: string) => segment(text).clauses.map((clause) => `${clause.label}|${clause.title}`);

describe("segment", () => {
  it("takes the title from the same line or the next one", () => {
    expect(labels("SURAT PERJANJIAN\nPasal 1: Upah\nUpah dibayar.\nPASAL 2\n\nCUTI TAHUNAN\nCuti 12 hari.\nPasal 3\n(1) Tanpa judul.")).toEqual(["Pasal 1|Upah", "Pasal 2|Cuti tahunan", "Pasal 3|"]);
  });
  it("joins a title of two lines", () => {
    expect(labels("PASAL 1\nHAK DAN KEWAJIBAN\nPARA PIHAK\nPara pihak wajib.\nPASAL 2\nUPAH\nUpah.")).toEqual(["Pasal 1|Hak dan kewajiban para pihak", "Pasal 2|Upah"]);
  });
  it("does not take a reference to a law for a heading", () => {
    const contract = segment("PASAL 1\nDASAR\nPara pihak tunduk pada\nPasal 1338 KUHPerdata dan\nPasal 5 perjanjian ini.\nPASAL 2\nUPAH\nUpah dibayar.");
    expect(contract.clauses).toHaveLength(2);
    expect(contract.clauses[0]!.paragraphs.join(" ")).toContain("Pasal 1338 KUHPerdata dan Pasal 5 perjanjian ini.");
  });
  it("reads Roman numerals and numbered headings", () => {
    expect(labels("Pasal I\nMaksud\nIsi.\nPasal II\nTujuan\nIsi.\nPasal III\nBiaya\nIsi.")).toEqual(["Pasal I|Maksud", "Pasal II|Tujuan", "Pasal III|Biaya"]);
    expect(labels("KONTRAK\n1. Ruang Lingkup\nIsi satu.\n2. Pembayaran\nIsi dua.\n3. Garansi\nIsi tiga.")).toEqual(["Butir 1|Ruang Lingkup", "Butir 2|Pembayaran", "Butir 3|Garansi"]);
  });
  it("keeps an English version apart", () => {
    const contract = segment("PASAL 1\nUPAH\nSatu.\nPASAL 2\nCUTI\nDua.\nPASAL 3\nLAIN-LAIN\nTiga.\nARTICLE 1\nWAGES\nOne.\nARTICLE 2\nLEAVE\nTwo.");
    expect(contract.clauses).toHaveLength(3);
    expect(contract.rest.join(" ")).toContain("ARTICLE 1");
  });
  it("keeps signatures out of the last clause", () => {
    const contract = segment("PASAL 1\nA\nSatu.\nPASAL 2\nB\nDua.\n\nDemikian perjanjian ini dibuat.\n\nPihak Pertama");
    expect(contract.clauses[1]!.paragraphs).toEqual(["Dua."]);
    expect(contract.closing).toEqual(["Demikian perjanjian ini dibuat.", "Pihak Pertama"]);
  });
  it("falls back to paragraphs", () => {
    expect(labels("Saya meminjam uang.\n\nSaya membayar bulan depan.")).toEqual(["Bagian 1|", "Bagian 2|"]);
    expect(segment("").clauses).toEqual([]);
  });
  it("loses no words", () => {
    const text = "SURAT\n\nPembuka satu.\n\nPASAL 1\nUPAH\nUpah dua.\n\nPASAL 2\nCUTI\nCuti tiga.\n\nDemikian selesai.";
    expect(wordsOf(segment(text))).toBe(text.split(/\s+/).length - 5); // without "SURAT", "PASAL 1" and "PASAL 2"
  });
});
describe("paragraphs", () => {
  it("joins lines and starts anew at markers", () => {
    expect(paragraphs(["Upah dibayar setiap", "bulan.", "(1) Pertama", "lanjutan.", "a. huruf", "", "Baru."])).toEqual(["Upah dibayar setiap bulan.", "(1) Pertama lanjutan.", "a. huruf", "Baru."]);
  });
  it("keeps the lines of a form apart", () => {
    expect(paragraphs(["Nama : Siti Rahmawati", "NIK : 34", "Alamat: Jalan Melati nomor", "dua belas"])).toEqual(["Nama : Siti Rahmawati", "NIK : 34", "Alamat: Jalan Melati nomor dua belas"]);
  });
  it("keeps the hyphen of a repeated word", () => {
    expect(paragraphs(["sewa-", "menyewa"])).toEqual(["sewa-menyewa"]);
  });
});
