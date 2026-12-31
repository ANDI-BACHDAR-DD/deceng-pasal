import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { gapsIn, toText } from "@/lib/agreement/model";
import { agreementPdf, printable } from "@/lib/agreement/pdf";
import { draw, exampleValues, sectionsOf, startValues, TEMPLATES } from "@/lib/agreement/templates";
import { contextOf } from "@/lib/audit/context";
import { auditOffline } from "@/lib/audit/offline";
import { segment } from "@/lib/contract/segment";
import type { Kind } from "@/lib/contract/types";
import { pagesOf } from "@/lib/pdf/extract";
import { textOf } from "@/lib/pdf/layout";
import { count, inWords, longDate, rupiahInWords, weekday } from "@/lib/words";

const KIND: Record<string, Kind> = { freelance: "SERVICE", sewa: "RENT", pinjaman: "LOAN", "jual-beli": "OTHER", nda: "OTHER" };
const cases = TEMPLATES.map((template) => [template.id, template] as const);

/** Every choice of a template once, on top of the example. */
function variants(id: string) {
  const template = TEMPLATES.find((one) => one.id === id)!;
  const base = exampleValues(template);
  const choices = sectionsOf(template).flatMap((section) => section.fields).flatMap((field) => (field.type === "choice" ? field.options.map(([value]) => ({ ...base, [field.id]: value })) : []));
  const zeros = sectionsOf(template).flatMap((section) => section.fields).flatMap((field) => (field.type === "number" && field.min === 0 ? [{ ...base, [field.id]: "0" }] : []));
  const empties = ["deposit", "collateral", "facilities", "number"].map((field) => ({ ...base, [field]: "" }));
  return [base, ...choices, ...zeros, ...empties].map((values) => draw(template, values));
}

describe("templates", () => {
  it.each(cases)("%s: every variant is complete, and no rule of this app objects to it", (id) => {
    for (const agreement of variants(id)) {
      expect(gapsIn(agreement)).toEqual([]);
      const contract = segment(toText(agreement));
      expect(contract.clauses.map((clause) => clause.title.toLowerCase())).toEqual(agreement.clauses.map((clause) => clause.title.toLowerCase()));
      expect(auditOffline(contract, contextOf(contract, KIND[id]!)).findings.map((finding) => `${finding.headline}: ${finding.excerpt}`)).toEqual([]);
      // Numbered paragraphs run on without a hole.
      for (const { paragraphs } of agreement.clauses) {
        const numbers = paragraphs.flatMap((paragraph) => /^\((\d)\)/.exec(paragraph)?.[1] ?? []).map(Number);
        expect(numbers).toEqual(numbers.map((_, index) => index + 1));
        expect(numbers.length).not.toBe(1);
      }
    }
  });
  it.each(cases)("%s: an empty form names its gaps instead of breaking", (_, template) => {
    const agreement = draw(template, startValues(template));
    expect(gapsIn(agreement).length).toBeGreaterThan(5);
    expect(toText(agreement)).not.toMatch(/undefined|NaN|null|Invalid/);
  });
  it("refers to clauses that exist with the right content", () => {
    const text = (id: string) => variants(id)[0]!.clauses.map((clause) => clause.title);
    expect(text("freelance")[0]).toBe("Ruang lingkup pekerjaan");
    expect(text("jual-beli")[0]).toBe("Barang yang dijual");
    expect(text("nda")[0]).toBe("Tujuan");
  });
  it("instalments add up to the whole", () => {
    const loan = TEMPLATES[2]!;
    const text = toText(draw(loan, { ...exampleValues(loan), amount: "10000000", months: "3" }));
    expect(text).toContain("Rp3.333.333 (tiga juta tiga ratus tiga puluh tiga ribu tiga ratus tiga puluh tiga rupiah) setiap bulan, dan Rp3.333.334");
    const work = TEMPLATES[0]!;
    expect(toText(draw(work, { ...exampleValues(work), fee: "1000001" }))).toMatch(/Rp400\.000 .*;\n\nb\. 30% atau Rp300\.000 .*;\n\nc\. 30% atau Rp300\.001/);
  });
  it("counts the end of a lease", () => {
    const lease = TEMPLATES[1]!;
    expect(toText(draw(lease, exampleValues(lease)))).toContain("sejak 1 Februari 2027 sampai dengan 31 Januari 2028");
  });
});

describe("the PDF", () => {
  it.each(cases)("%s: reads back as the same agreement", async (_, template) => {
    const agreement = draw(template, { ...exampleValues(template), witness1: "Saksi Satu", witness2: "Saksi Dua" });
    const doc = await agreementPdf(agreement);
    const pdf = await getDocument({ data: new Uint8Array(doc.output("arraybuffer")), verbosity: 0 }).promise;
    const pages = await pagesOf(pdf, () => undefined);
    // Nothing is printed beyond the margins.
    for (const page of pages) for (const piece of page.pieces) {
      expect(piece.x).toBeGreaterThan(60);
      expect(piece.x + piece.width).toBeLessThan(page.width - 60);
      expect(piece.y).toBeGreaterThan(30);
    }
    const all = pages.flatMap((page) => page.pieces.map((piece) => piece.text)).join(" ");
    for (const words of ["e-METERAI", "Rp 10.000", "PIHAK PERTAMA", "PIHAK KEDUA", "Saksi Satu", `Halaman 1 dari ${pages.length}`]) expect(all).toContain(words);
    // The page with the signatures also carries words of the agreement.
    expect(pages.at(-1)!.pieces.map((piece) => piece.text).join(" ")).toContain("Demikian");
    const contract = segment(textOf(pages));
    expect(contract.clauses.map((clause) => clause.title.toLowerCase())).toEqual(agreement.clauses.map((clause) => clause.title.toLowerCase()));
    const flat = (text: string) => printable(text).replace(/[\s-]+/g, "");
    expect(contract.clauses.slice(0, 3).map((clause) => flat(clause.paragraphs.join(" ")))).toEqual(agreement.clauses.slice(0, 3).map((clause) => flat(clause.paragraphs.join(" "))));
  });
  it("prints gaps as dotted lines and replaces signs that the font does not have", () => {
    expect(printable("⟦nama⟧, “José” – Łukasz 李")).toBe('........................, "José" - ?ukasz ?');
  });
});

describe("numbers and days in words", () => {
  it.each([[0, "nol"], [11, "sebelas"], [14, "empat belas"], [20, "dua puluh"], [100, "seratus"], [115, "seratus lima belas"], [1000, "seribu"], [1001, "seribu satu"], [2500, "dua ribu lima ratus"], [100_000, "seratus ribu"], [1_000_000, "satu juta"], [21_011_110, "dua puluh satu juta sebelas ribu seratus sepuluh"], [1_000_000_000, "satu miliar"], [2_000_000_001_000, "dua triliun seribu"]])("%i", (value, words) => expect(inWords(value)).toBe(words));
  it("in contracts", () => {
    expect(rupiahInWords(18_000_000)).toBe("Rp18.000.000 (delapan belas juta rupiah)");
    expect(count(14, "hari")).toBe("14 (empat belas) hari");
    expect(`${weekday("2027-01-04")}, ${longDate("2027-01-04")}`).toBe("Senin, 4 Januari 2027");
    expect(longDate("2027-02-30")).toBeNull();
    expect(() => inWords(-1)).toThrow();
  });
});
