import { createHash } from "node:crypto";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { agreementPdf } from "@/lib/agreement/pdf";
import { draw, exampleValues, TEMPLATES, type Values } from "@/lib/agreement/templates";
import { segment } from "@/lib/contract/segment";
import { certificateName, certificatePdf, certifiedDigest, checkLink, linkedDigest } from "@/lib/integrity/certificate";
import { align, compareContracts, markWords, shorten } from "@/lib/integrity/compare";
import { digestOf, firstDifference, groupsOf, readDigest } from "@/lib/integrity/digest";
import { rosette } from "@/lib/integrity/seal";
import { pagesOf } from "@/lib/pdf/extract";
import { textOf } from "@/lib/pdf/layout";

const bytes = (text: string) => new TextEncoder().encode(text);
const ABC = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const freelance = TEMPLATES[0]!;
const contractPdf = async (changes: Values = {}) => (await agreementPdf(draw(freelance, { ...exampleValues(freelance), ...changes }))).output("arraybuffer");
async function read(pdf: ArrayBuffer) {
  const pages = await pagesOf(await getDocument({ data: new Uint8Array(pdf.slice(0)) }).promise, () => undefined);
  return { raw: pages.map((page) => page.pieces.map((piece) => piece.text).join("\n")).join("\n"), contract: segment(textOf(pages)) };
}

describe("digest", () => {
  it("agrees with the published test values", async () => {
    expect(await digestOf(bytes("abc"))).toBe(ABC);
    expect(await digestOf(bytes(""))).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("agrees with another implementation on a real PDF", async () => {
    const pdf = await contractPdf();
    expect(await digestOf(pdf)).toBe(createHash("sha256").update(new Uint8Array(pdf)).digest("hex"));
  });
  it("notices a single changed bit anywhere in a contract", async () => {
    const pdf = await contractPdf();
    const digest = await digestOf(pdf);
    expect(await digestOf(pdf.slice(0))).toBe(digest);
    for (const at of [0, 1234, pdf.byteLength - 1]) {
      const forged = pdf.slice(0);
      const view = new Uint8Array(forged);
      view[at] = view[at]! ^ 1;
      expect(await digestOf(forged)).not.toBe(digest);
      expect(firstDifference(pdf, forged)).toBe(at + 1);
    }
  });
  it("finds where files part, also when one only goes on", () => {
    const [a, b] = [bytes("kontrak").buffer as ArrayBuffer, bytes("kontrak!").buffer as ArrayBuffer];
    expect(firstDifference(a, a.slice(0))).toBeNull();
    expect(firstDifference(a, b)).toBe(8);
  });
  it.each([ABC, ABC.toUpperCase(), `  ${ABC}\n`, groupsOf(ABC).join(" "), `${groupsOf(ABC).slice(0, 4).join(" ")}\n${groupsOf(ABC).slice(4).join(" ")}`, `${ABC}  kontrak.pdf`, `SHA256 hash of kontrak.pdf:\n${ABC}\nCertUtil: -hashfile command completed successfully.`, `https://example.com/verify#sha256=${ABC}`, `Kode: ${groupsOf(ABC).join(" ")}, simpan ya`])("reads it from %j", (text) => expect(readDigest(text)).toBe(ABC));
  it.each(["", "abc", ABC.slice(1), `${ABC}0`, ABC.replace("b", "g"), "kode sha1: da39a3ee5e6b4b0d3255bfef95601890afd80709"])("does not take %j for one", (text) => expect(readDigest(text)).toBeNull());
});

describe("rosette", () => {
  it("belongs to its digest and stays in the circle", () => {
    const one = rosette(ABC);
    expect(rosette(ABC)).toEqual(one);
    expect(rosette(ABC.replace(/^b/, "c"))).not.toEqual(one);
    for (const digest of [ABC, "0".repeat(64), "f".repeat(64)]) for (const [x, y] of rosette(digest).flat()) expect(Math.hypot(x, y)).toBeLessThanOrEqual(1.005);
  });
});

describe("certificate", () => {
  const subject = { name: "Perjanjian “Kerja” – Müller.pdf", size: 11163, pages: 3, digest: ABC };
  const make = async (more: Partial<typeof subject> = {}) => (await certificatePdf({ ...subject, ...more }, { origin: "https://deceng-pasal.vercel.app", now: new Date("2027-01-04T03:15:00Z"), zone: "Asia/Jakarta" })).output("arraybuffer");
  it("can be read back", async () => {
    const pdf = await make();
    const { raw } = await read(pdf);
    expect(certifiedDigest(raw)).toBe(ABC);
    expect(raw).toContain("11.163 byte, 3 halaman");
    expect(raw).toMatch(/Senin, 4 Januari 2027 pukul 10\.15\.00 WIB/);
    expect(raw).toContain("bukan tanda tangan elektronik tersertifikasi");
  });
  it("fits on one page with the longest name", async () => {
    const pdf = await make({ name: `${"perjanjian-kerja-sama-".repeat(11)}.pdf` });
    expect((await getDocument({ data: new Uint8Array(pdf) }).promise).numPages).toBe(1);
  });
  it("does not take a contract for a certificate", async () => expect(certifiedDigest((await read(await contractPdf())).raw)).toBeNull());
  it("names its file and its link", () => {
    expect(certificateName(subject.name)).toBe("sertifikat-perjanjian-kerja-muller.pdf");
    expect(certificateName("....pdf")).toBe("sertifikat-dokumen.pdf");
    expect(linkedDigest(new URL(checkLink("https://deceng-pasal.vercel.app", ABC)).hash)).toBe(ABC);
    expect(linkedDigest("#sha256=abc")).toBeNull();
  });
});

describe("comparison", () => {
  const compare = async (changes: Values, before: Values = {}) => compareContracts((await read(await contractPdf(before))).contract, (await read(await contractPdf(changes))).contract);
  it("finds nothing in a file that was only saved again", async () => expect(await compare({})).toEqual({ changes: [], renumbered: false }));
  it("points to the sum that somebody changed", async () => {
    const { changes } = await compare({ fee: "8000000" });
    expect(new Set(changes.map((change) => change.place))).toEqual(new Set(["Pasal 3, Biaya dan pembayaran"]));
    expect(changes[0]).toEqual({ place: "Pasal 3, Biaya dan pembayaran", kind: "CHANGED", parts: [{ kind: "SAME", text: "(1) Biaya pekerjaan adalah" }, { kind: "OLD", text: "Rp18.000.000" }, { kind: "NEW", text: "Rp8.000.000" }, { kind: "SAME", text: "(delapan" }, { kind: "OLD", text: "belas" }, { kind: "SAME", text: "juta rupiah)." }] });
    expect(changes).toHaveLength(4);
  });
  it("sees a clause that went missing, without marking all that follow", async () => {
    const { changes, renumbered } = await compare({ late: "no" });
    expect(renumbered).toBe(true);
    expect(changes.every((change) => change.kind === "REMOVED" && change.place === "Pasal 5, Keterlambatan")).toBe(true);
    expect(changes).toHaveLength(3);
  });
  it("sees a paragraph that was put in", () => {
    const text = (extra: string) => segment(`PERJANJIAN\n\nPasal 1\nJumlah\n(1) Pinjaman sebesar satu juta rupiah.\n${extra}\nPasal 2\nWaktu\nDikembalikan dalam tiga puluh hari.`);
    expect(compareContracts(text(""), text("(2) Bunga sebesar sepuluh persen per bulan.\n"))).toEqual({ renumbered: false, changes: [{ place: "Pasal 1, Jumlah", kind: "ADDED", parts: [{ kind: "NEW", text: "(2) Bunga sebesar sepuluh persen per bulan." }] }] });
  });
  it("does not mind other line breaks or paragraphs", () => {
    const one = segment("Pasal 1\nJumlah\nPinjaman sebesar satu juta rupiah. Dibayar tunai.\n\nPasal 2\nWaktu\nTiga puluh hari.");
    const two = segment("Pasal 1\nJumlah\nPinjaman sebesar satu\njuta rupiah.\n\nDibayar tunai.\n\nPasal 2\nWaktu\nTiga puluh hari.");
    expect(compareContracts(one, two).changes).toEqual([]);
  });
  it("copes with lists that have nothing in common, and with very long ones", () => {
    expect(align(["a"], ["b"])).toEqual([[0, null], [null, 0]]);
    expect(align([], [])).toEqual([]);
    const many = (letter: string) => Array.from({ length: 3000 }, (_, at) => `${letter}${at}`);
    expect(align(many("a"), many("b"))).toHaveLength(6000);
  });
  it("shortens what did not change", () => {
    const long = Array.from({ length: 60 }, (_, at) => `kata${at}`).join(" ");
    const [start, , , end] = shorten(markWords(`${long} lama ${long}`, `${long} baru ${long}`), 5);
    expect(start!.text).toBe("… kata55 kata56 kata57 kata58 kata59");
    expect(end!.text).toBe("kata0 kata1 kata2 kata3 kata4 …");
  });
});
