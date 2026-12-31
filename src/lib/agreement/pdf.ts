import type { jsPDF } from "jspdf";
import { GAP, signerOf, type Agreement, type Party } from "./model";

const PAGE = { width: 595.28, height: 841.89 };
const LEFT = 71;
const WIDTH = PAGE.width - LEFT * 2;
const TOP = 68;
const BOTTOM = PAGE.height - 84;
const SIZE = 11.5;
const LEADING = 16.6;
const MARKER = /^(\(\d{1,2}\)|\d{1,2}\.|[a-z]\.)\s+(.*)$/s;

/** The built-in fonts of PDF know the Latin letters of Western Europe. Others would come out as wrong signs, so they lose their accents or become a question mark. */
export const printable = (text: string): string =>
  text
    .replace(GAP, "........................")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\u00a0/g, " ")
    .replace(/[^\x20-\x7e\u00a1-\u00ff]/g, (sign) => sign.normalize("NFD").replace(/[^\x20-\x7e]/g, "") || "?");

/** Sets an agreement on A4 as Indonesian letters look: centred headings, justified text, initials on every page, and signatures with room for the duty stamp. */
export async function agreementPdf(agreement: Agreement): Promise<jsPDF> {
  const { jsPDF: Pdf } = await import("jspdf");
  const doc = new Pdf({ unit: "pt", format: "a4", compress: true });
  doc.setProperties({ title: printable(agreement.title), subject: "Perjanjian", creator: "Deceng Pasal" });
  let y = TOP;

  const font = (style: "normal" | "bold" | "italic", size = SIZE) => doc.setFont("times", style).setFontSize(size);
  const need = (height: number) => {
    if (y + height <= BOTTOM) return;
    doc.addPage();
    y = TOP;
  };
  const centre = (text: string, style: "normal" | "bold" = "bold", size = SIZE) => {
    font(style, size);
    for (const line of doc.splitTextToSize(printable(text), WIDTH) as string[]) {
      doc.text(line, PAGE.width / 2, y, { align: "center" });
      y += size * 1.4;
    }
  };
  /** Words are placed one by one so that both edges are straight. The last line keeps its natural width. */
  const justify = (text: string, x: number, width: number) => {
    font("normal");
    const lines = doc.splitTextToSize(printable(text), width) as string[];
    lines.forEach((line, index) => {
      // Never one lonely line at the foot of a page.
      need(index === 0 && lines.length > 1 ? LEADING * 2 : LEADING);
      const words = line.trim().split(/\s+/);
      const own = words.reduce((sum, word) => sum + doc.getTextWidth(word), 0);
      const space = doc.getTextWidth(" ");
      const wide = (width - own) / Math.max(1, words.length - 1);
      if (index === lines.length - 1 || words.length < 3 || wide > space * 3.2) doc.text(line.trim(), x, y);
      else {
        let at = x;
        for (const word of words) {
          doc.text(word, at, y);
          at += doc.getTextWidth(word) + wide;
        }
      }
      y += LEADING;
    });
  };
  const paragraph = (text: string) => {
    const match = MARKER.exec(text);
    if (!match) justify(text, LEFT, WIDTH);
    else {
      const letter = /^[a-z]/.test(match[1]!);
      const indent = letter ? 44 : 24;
      need(LEADING);
      font("normal").text(match[1]!, LEFT + (letter ? 26 : 0), y);
      justify(match[2]!, LEFT + indent, WIDTH - indent);
    }
    y += 4.5;
  };

  centre(agreement.title, "bold", 14);
  if (agreement.number) centre(`Nomor: ${agreement.number}`, "normal");
  y += 14;
  agreement.opening.forEach(paragraph);
  agreement.clauses.forEach((clause, index) => {
    // A heading stays with the beginning of its clause.
    need(LEADING * 4.8);
    y += 11;
    centre(`PASAL ${index + 1}`);
    centre(clause.title.toUpperCase());
    y += 5;
    clause.paragraphs.forEach(paragraph);
  });
  // The signatures never stand on a page of their own: a sheet with nothing but signatures could be put behind another text.
  font("normal");
  const closing = (doc.splitTextToSize(printable(agreement.closing), WIDTH) as string[]).length * LEADING;
  need(8 + closing + 4.5 + 164 + (agreement.witnesses.length > 0 ? 92 : 0));
  y += 8;
  paragraph(agreement.closing);
  y += 12;
  font("normal").text(printable(`${agreement.place}, ${agreement.date}`), PAGE.width / 2, y, { align: "center" });
  y += 24;
  const half = WIDTH / 2;
  const signature = (party: Party, side: "FIRST" | "SECOND", x: number) => {
    const middle = x + half / 2;
    font("bold").text(side === "FIRST" ? "PIHAK PERTAMA" : "PIHAK KEDUA", middle, y, { align: "center" });
    font("normal", 10).text(printable(party.role), middle, y + 13, { align: "center" });
    if (agreement.stamp === side || agreement.stamp === "BOTH") {
      doc.setDrawColor(130).setLineWidth(0.7).setLineDashPattern([3, 2.5], 0).roundedRect(middle - 88, y + 24, 78, 62, 3, 3).setLineDashPattern([], 0);
      doc.setTextColor(110);
      font("normal", 7.5);
      doc.text(["TEMPEL", "e-METERAI", "Rp 10.000"], middle - 49, y + 48, { align: "center", lineHeightFactor: 1.35 });
      doc.setTextColor(0);
    }
    const name = printable(signerOf(party));
    font("bold", SIZE);
    const lines = (doc.splitTextToSize(name, half - 24) as string[]).slice(0, 2);
    doc.text(lines, middle, y + 108, { align: "center" });
    doc.setDrawColor(0).setLineWidth(0.6).line(middle - 82, y + 111 + (lines.length - 1) * 13, middle + 82, y + 111 + (lines.length - 1) * 13);
    if (party.position) font("normal", 10).text(printable(party.position), middle, y + 124 + (lines.length - 1) * 13, { align: "center" });
  };
  signature(agreement.first, "FIRST", LEFT);
  signature(agreement.second, "SECOND", LEFT + half);
  y += 152;
  if (agreement.witnesses.length > 0) {
    font("normal").text("Saksi-saksi", PAGE.width / 2, y, { align: "center" });
    agreement.witnesses.slice(0, 2).forEach((name, index) => {
      const middle = LEFT + half * index + half / 2;
      font("normal", 10.5).text(printable(name), middle, y + 66, { align: "center" });
      doc.setLineWidth(0.6).line(middle - 70, y + 69, middle + 70, y + 69);
    });
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setTextColor(95);
    font("normal", 8.5);
    doc.text(`Halaman ${page} dari ${pages}`, LEFT, PAGE.height - 40);
    // The page with the signatures needs no initials.
    if (page < pages) doc.text("Paraf Pihak Pertama: ............    Paraf Pihak Kedua: ............", PAGE.width - LEFT, PAGE.height - 40, { align: "right" });
    doc.setTextColor(0);
  }
  return doc;
}
export const fileNameOf = (agreement: Agreement): string => `${agreement.title.toLowerCase().replace(/[^a-z]+/g, "-")}.pdf`;
