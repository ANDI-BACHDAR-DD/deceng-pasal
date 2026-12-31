import type { jsPDF } from "jspdf";
import { printable } from "@/lib/agreement/pdf";
import { digits } from "@/lib/words";
import { groupsOf } from "./digest";
import { rosette } from "./seal";

export type Subject = { name: string; size: number; pages: number | null; digest: string };
const PAGE = { width: 595.28, height: 841.89 };
const LEFT = 74;
const RIGHT = PAGE.width - LEFT;
const GOLD = [150, 108, 12] as const;

export const checkLink = (origin: string, digest: string): string => `${origin}/verify#sha256=${digest}`;
export const linkedDigest = (fragment: string): string | null => /^#sha256=([0-9a-f]{64})$/i.exec(fragment)?.[1]?.toLowerCase() ?? null;

const WHEN = (zone?: string) => new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short", ...(zone ? { timeZone: zone } : {}) });

/** A page that names a file and its digest, for the folder in which the signed contract lies. */
export async function certificatePdf({ name, size, pages, digest }: Subject, { origin, now, zone }: { origin: string; now: Date; zone?: string }): Promise<jsPDF> {
  const { jsPDF: Pdf } = await import("jspdf");
  const doc = new Pdf({ unit: "pt", format: "a4", compress: true });
  doc.setProperties({ title: "Sertifikat Integritas Dokumen", subject: `SHA-256 ${digest}`, creator: "Deceng Pasal" });
  const middle = PAGE.width / 2;

  doc.setDrawColor(...GOLD).setLineWidth(1.2).rect(34, 34, PAGE.width - 68, PAGE.height - 68).setLineWidth(0.4).rect(39, 39, PAGE.width - 78, PAGE.height - 78);
  doc.setLineWidth(0.35);
  const radius = 66;
  for (const line of rosette(digest)) {
    const [first, ...rest] = line;
    let [x, y] = first!;
    const steps = rest.map(([nextX, nextY]) => {
      const step: [number, number] = [(nextX - x) * radius, (nextY - y) * radius];
      [x, y] = [nextX, nextY];
      return step;
    });
    doc.lines(steps, middle + first![0] * radius, 136 + first![1] * radius, [1, 1], "S", true);
  }

  doc.setTextColor(20).setFont("times", "bold").setFontSize(19).text("SERTIFIKAT INTEGRITAS DOKUMEN", middle, 242, { align: "center" });
  doc.setTextColor(70).setFont("times", "normal").setFontSize(11.5).text("Halaman ini mencatat sidik jari digital sebuah berkas PDF.", middle, 261, { align: "center" });

  let y = 296;
  const row = (label: string, value: string) => {
    doc.setFont("times", "normal").setFontSize(11.5).setTextColor(90).text(label, LEFT, y);
    doc.setTextColor(20);
    const lines = (doc.splitTextToSize(printable(value), RIGHT - LEFT - 96) as string[]).slice(0, 3);
    doc.text(lines, LEFT + 96, y, { lineHeightFactor: 1.35 });
    y += lines.length * 15.5 + 5;
  };
  row("Nama berkas", name);
  row("Ukuran", `${digits(size)} byte${pages ? `, ${pages} halaman` : ""}`);
  row("Dicatat", `${WHEN(zone).format(now)}, menurut jam perangkat`);

  y += 8;
  doc.setFillColor(250, 245, 230).setDrawColor(...GOLD).setLineWidth(0.6).roundedRect(LEFT, y, RIGHT - LEFT, 84, 4, 4, "FD");
  doc.setFont("times", "bold").setFontSize(11.5).setTextColor(20).text("SHA-256", middle, y + 21, { align: "center" });
  doc.setFont("courier", "bold").setFontSize(12.5);
  const groups = groupsOf(digest);
  doc.text(groups.slice(0, 4).join(" "), middle, y + 45, { align: "center" });
  doc.text(groups.slice(4).join(" "), middle, y + 65, { align: "center" });
  y += 116;

  const heading = (text: string) => {
    doc.setFont("times", "bold").setFontSize(12).setTextColor(20).text(text, LEFT, y);
    y += 17;
  };
  const say = (text: string, font: "times" | "courier" = "times") => {
    doc.setFont(font, "normal").setFontSize(font === "times" ? 11.5 : 9.5).setTextColor(45);
    const lines = doc.splitTextToSize(printable(text), RIGHT - LEFT) as string[];
    doc.text(lines, LEFT, y, { lineHeightFactor: 1.35 });
    y += lines.length * 15.5 + 3;
  };
  heading("Cara memeriksa");
  say(`Buka ${origin.replace(/^https?:\/\//, "")}/verify, lalu masukkan PDF aslinya dan sertifikat ini. Berkasnya diperiksa di perangkat Anda dan tidak diunggah.`);
  doc.setFont("times", "normal").setFontSize(11.5).setTextColor(...GOLD).textWithLink("Buka halaman pemeriksaan dengan kode ini", LEFT, y, { url: checkLink(origin, digest) });
  y += 18.5;
  say("Tanpa situs ini, jalankan salah satu perintah berikut. Hasilnya harus sama dengan kode di atas.");
  say("macOS atau Linux:  shasum -a 256 kontrak.pdf", "courier");
  say("Windows:           certutil -hashfile kontrak.pdf SHA256", "courier");
  y += 12;
  heading("Yang dibuktikan dan yang tidak");
  say("Kode yang sama berarti isi kedua berkas sama sampai byte terakhir. Satu huruf yang diganti sudah menghasilkan kode yang lain.");
  say("Siapa pun dapat membuat halaman ini. Halaman ini bukan tanda tangan elektronik tersertifikasi, bukan cap waktu tepercaya, dan tidak membuktikan siapa yang menandatangani. Kirim kodenya kepada pihak lain segera setelah penandatanganan, supaya kedua pihak memegang catatan yang sama.");
  doc.setFont("times", "normal").setFontSize(9).setTextColor(110).text("Dibuat di browser dengan Deceng Pasal", middle, PAGE.height - 54, { align: "center" });
  return doc;
}
export const certificateName = (name: string): string => `sertifikat-${name.replace(/\.pdf$/i, "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "dokumen"}.pdf`;

/** The digest that a certificate holds, or null if the PDF is something else. `raw` is its text as it was drawn. */
export function certifiedDigest(raw: string): string | null {
  const plain = raw.replace(/\s+/g, "");
  return plain.includes("SERTIFIKATINTEGRITASDOKUMEN") ? (/SHA-256([0-9a-f]{64})/i.exec(plain)?.[1]?.toLowerCase() ?? null) : null;
}
