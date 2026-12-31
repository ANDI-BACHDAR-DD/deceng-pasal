import { jsPDF } from "jspdf";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { segment } from "@/lib/contract/segment";
import { pagesOf } from "@/lib/pdf/extract";
import { textOf } from "@/lib/pdf/layout";
import { SAMPLES } from "@/lib/samples";
import { pkwtText } from "@/lib/samples/pkwt";

async function read(doc: jsPDF): Promise<string> {
  const pdf = await getDocument({ data: new Uint8Array(doc.output("arraybuffer")), verbosity: 0 }).promise;
  return textOf(await pagesOf(pdf, () => undefined));
}
/** Prints a text as a word processor would: justified to a width, with a letterhead and a page number on every page. */
function print(text: string): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  let y = 0;
  let page = 0;
  const start = () => {
    page += 1;
    if (page > 1) doc.addPage();
    doc.setFontSize(9).text("PT Langkah Cepat Digital (contoh)", 72, 40).text(`Halaman ${page}`, 480, 810);
    doc.setFontSize(12);
    y = 90;
  };
  start();
  for (const line of text.split("\n")) {
    if (line === "") {
      y += 12;
      continue;
    }
    for (const part of doc.splitTextToSize(line, 450) as string[]) {
      if (y > 760) start();
      doc.text(part, 72, y);
      y += 16;
    }
  }
  return doc;
}

describe("text of a PDF", () => {
  it("comes back as the same contract, clause by clause", async () => {
    const contract = segment(await read(print(pkwtText)));
    const sample = SAMPLES[0]!.contract;
    expect(contract.clauses.map(({ label, title }) => [label, title])).toEqual(sample.clauses.map(({ label, title }) => [label, title]));
    const flat = (value: string[]) => value.join(" ");
    expect(contract.clauses.map((clause) => flat(clause.paragraphs))).toEqual(sample.clauses.map((clause) => flat(clause.paragraphs)));
    expect(contract.closing[0]).toMatch(/^Demikian/);
  });
  it("has no letterhead and no page numbers in it", async () => {
    const text = await read(print(`${pkwtText}\n${pkwtText}`));
    expect(text).not.toMatch(/Halaman \d/);
    expect(text).not.toMatch(/^PT Langkah Cepat Digital \(contoh\)$/m);
  });
  it("reads two languages side by side one after the other", async () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" }).setFontSize(10);
    const rows: [string, string][] = [1, 2, 3].flatMap((n): [string, string][] => [[`PASAL ${n}`, `ARTICLE ${n}`], [["UPAH", "CUTI", "SENGKETA"][n - 1]!, ["WAGES", "LEAVE", "DISPUTES"][n - 1]!], ["Perusahaan membayar kepada", "The company pays the"], ["Karyawan setiap bulan.", "employee every month."]]);
    rows.forEach(([left, right], index) => doc.text(left, 60, 80 + index * 15).text(right, 320, 80 + index * 15));
    const contract = segment(await read(doc));
    expect(contract.clauses.map(({ title, paragraphs }) => [title, ...paragraphs])).toEqual([["Upah", "Perusahaan membayar kepada Karyawan setiap bulan."], ["Cuti", "Perusahaan membayar kepada Karyawan setiap bulan."], ["Sengketa", "Perusahaan membayar kepada Karyawan setiap bulan."]]);
    expect(contract.rest.join(" ")).toContain("The company pays the employee every month.");
  });
});
