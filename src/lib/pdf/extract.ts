"use client";

import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { startRecogniser, type Recogniser } from "@/lib/ocr/recognise";
import { textOf, type Page } from "./layout";

type PdfJs = typeof import("pdfjs-dist");
let library: Promise<PdfJs> | null = null;

/** The build for older browsers, because many phones are a few years behind. It and its worker come from this site and never from another one. */
function pdfjs(): Promise<PdfJs> {
  library ??= import("pdfjs-dist/legacy/build/pdf.mjs").then((module) => {
    const loaded = module as PdfJs;
    loaded.GlobalWorkerOptions.workerSrc = `/pdfjs/${loaded.version}/pdf.worker.min.mjs`;
    return loaded;
  });
  // A connection that broke off must not spoil the next try.
  library.catch(() => (library = null));
  return library;
}

export const LARGEST = 25 * 1024 * 1024;
export const MOST_PAGES = 80;
/** Reading a picture takes seconds, not milliseconds. */
export const MOST_PICTURES = 30;
export type Trouble = "NOT_READABLE" | "TOO_LARGE" | "TOO_LONG" | "TOO_MANY_PICTURES" | "MIXED" | "LOCKED" | "DAMAGED" | "NO_TEXT";
export class DocumentTrouble extends Error {
  constructor(readonly kind: Trouble) {
    super(kind);
  }
}

/** What is going on, for the person who waits. */
export type Step = { doing: "PREPARING" | "TEXT" | "PICTURES"; done: number; all: number };
export type Reading = { text: string; pages: number; /** Read from pictures, so letters may be wrong. */ seen: boolean; /** The pictures were hard to read. */ blurred: boolean };
type Watch = { onStep: (step: Step) => void; signal: AbortSignal };

const lettersOf = (page: Page) => page.pieces.reduce((sum, piece) => sum + piece.text.replace(/\s/g, "").length, 0);
const FEW = 40;

async function piecesOf(page: PDFPageProxy): Promise<Page> {
  const { width, height } = page.getViewport({ scale: 1 });
  const { items } = await page.getTextContent();
  return {
    width,
    height,
    pieces: items.flatMap((item) => ("str" in item ? [{ text: item.str, x: item.transform[4] as number, y: item.transform[5] as number, width: item.width, size: Math.hypot(item.transform[2] as number, item.transform[3] as number) || item.height || 10 }] : [])),
  };
}
/** The pieces of text on every page, with their places. */
export async function pagesOf(pdf: Pick<PDFDocumentProxy, "numPages" | "getPage">, onPage: (done: number, all: number) => void): Promise<Page[]> {
  const pages: Page[] = [];
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number);
    pages.push(await piecesOf(page));
    page.cleanup();
    onPage(number, pdf.numPages);
  }
  return pages;
}

/** Whether a page shows a picture. A page with a picture and next to no text is a scan. */
async function hasPicture(page: PDFPageProxy, { OPS }: PdfJs): Promise<boolean> {
  const { fnArray } = await page.getOperatorList();
  return fnArray.some((operator) => operator === OPS.paintImageXObject || operator === OPS.paintInlineImageXObject || operator === OPS.paintImageMaskXObject);
}

const SIDE = 2300;
function canvasOf(width: number, height: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new DocumentTrouble("DAMAGED");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

/** Reads pictures one after the other, with one recogniser that is stopped in any case. */
async function recogniseAll(count: number, picture: (index: number) => Promise<{ canvas: HTMLCanvasElement; width: number; height: number }>, { onStep, signal }: Watch): Promise<{ pages: Page[]; confidence: number }> {
  let recogniser: Recogniser | null = null;
  const stop = () => void recogniser?.stop();
  onStep({ doing: "PREPARING", done: 0, all: count });
  try {
    recogniser = await startRecogniser();
    signal.addEventListener("abort", stop);
    const pages: Page[] = [];
    let confidence = 0;
    for (let index = 0; index < count; index += 1) {
      signal.throwIfAborted();
      onStep({ doing: "PICTURES", done: index, all: count });
      const { canvas, width, height } = await picture(index);
      const running = recogniser.read(canvas, width, height);
      // A recogniser that was stopped never answers, so the wait has to end by the signal.
      const read = await Promise.race([running, new Promise<never>((_, refuse) => signal.addEventListener("abort", () => refuse(signal.reason), { once: true }))]);
      canvas.width = 0;
      pages.push(read.page);
      confidence += read.confidence;
    }
    return { pages, confidence: confidence / count };
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}

const CLEAR_ENOUGH = 70;

async function readPdf(file: File, watch: Watch): Promise<Reading> {
  const data = new Uint8Array(await file.arrayBuffer());
  const { onStep, signal } = watch;
  onStep({ doing: "TEXT", done: 0, all: 0 });
  const library = await pdfjs();
  const base = `/pdfjs/${library.version}`;
  const task = library.getDocument({ data, cMapUrl: `${base}/cmaps/`, wasmUrl: `${base}/wasm/` });
  try {
    const pdf = await task.promise.catch((problem: unknown) => {
      throw new DocumentTrouble(problem instanceof Error && problem.name === "PasswordException" ? "LOCKED" : "DAMAGED");
    });
    if (pdf.numPages > MOST_PAGES) throw new DocumentTrouble("TOO_LONG");
    const pages = await pagesOf(pdf, (done, all) => {
      signal.throwIfAborted();
      onStep({ doing: "TEXT", done, all });
    });
    const scans: number[] = [];
    for (const [index, page] of pages.entries()) if (lettersOf(page) < FEW && (await hasPicture(await pdf.getPage(index + 1), library))) scans.push(index);
    let confidence = 100;
    if (scans.length > 0) {
      if (scans.length > MOST_PICTURES) throw new DocumentTrouble("TOO_MANY_PICTURES");
      const read = await recogniseAll(scans.length, async (at) => {
        const page = await pdf.getPage(scans[at]! + 1);
        const { width, height } = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: SIDE / Math.max(width, height) });
        const { canvas } = canvasOf(viewport.width, viewport.height);
        await page.render({ canvas, viewport }).promise;
        page.cleanup();
        return { canvas, width, height };
      }, watch);
      scans.forEach((index, at) => (pages[index] = read.pages[at]!));
      confidence = read.confidence;
    }
    if (pages.reduce((sum, page) => sum + lettersOf(page), 0) < FEW) throw new DocumentTrouble("NO_TEXT");
    return { text: textOf(pages), pages: pages.length, seen: scans.length > 0, blurred: confidence < CLEAR_ENOUGH };
  } finally {
    void task.destroy();
  }
}

/** Photos of a paper contract, one for each page, in the order of their names. */
async function readPictures(files: readonly File[], watch: Watch): Promise<Reading> {
  if (files.length > MOST_PICTURES) throw new DocumentTrouble("TOO_MANY_PICTURES");
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, "id", { numeric: true }));
  const { pages, confidence } = await recogniseAll(sorted.length, async (at) => {
    const bitmap = await createImageBitmap(sorted[at]!).catch(() => {
      throw new DocumentTrouble("NOT_READABLE");
    });
    const scale = Math.min(2, SIDE / Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = canvasOf(bitmap.width * scale, bitmap.height * scale);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    // In the measure of a sheet of A4, because the layout knows how wide its gaps are there.
    return { canvas, width: 595, height: (595 * canvas.height) / canvas.width };
  }, watch);
  if (pages.reduce((sum, page) => sum + lettersOf(page), 0) < FEW) throw new DocumentTrouble("NO_TEXT");
  return { text: textOf(pages), pages: pages.length, seen: true, blurred: confidence < CLEAR_ENOUGH };
}

/** The first bytes say what a file is, whatever its name claims. */
export async function isPdf(file: Blob): Promise<boolean> {
  return new TextDecoder("latin1").decode(await file.slice(0, 1024).arrayBuffer()).includes("%PDF-");
}

/** What a PDF says, for the comparison of two versions. Its digest does not need any of this, so trouble is an answer here and not an error. */
export type Glance = { pages: number | null; /** The text as it was drawn, page after page. */ raw: string; text: string | null; why: "SCAN" | "LOCKED" | "DAMAGED" | "TOO_LONG" | null };
export async function glance(bytes: ArrayBuffer): Promise<Glance> {
  if (bytes.byteLength > LARGEST) return { pages: null, raw: "", text: null, why: "TOO_LONG" };
  const { getDocument, version } = await pdfjs();
  // pdf.js takes the bytes away from whoever hands them over, so it gets a copy.
  const task = getDocument({ data: new Uint8Array(bytes.slice(0)), cMapUrl: `/pdfjs/${version}/cmaps/`, wasmUrl: `/pdfjs/${version}/wasm/` });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > MOST_PAGES) return { pages: pdf.numPages, raw: "", text: null, why: "TOO_LONG" };
    const pages = await pagesOf(pdf, () => undefined);
    const raw = pages.map((page) => page.pieces.map((piece) => piece.text).join("\n")).join("\n");
    const bare = pages.reduce((sum, page) => sum + lettersOf(page), 0) < FEW;
    return bare ? { pages: pages.length, raw, text: null, why: "SCAN" } : { pages: pages.length, raw, text: textOf(pages), why: null };
  } catch (problem) {
    return { pages: null, raw: "", text: null, why: problem instanceof Error && problem.name === "PasswordException" ? "LOCKED" : "DAMAGED" };
  } finally {
    void task.destroy();
  }
}

/** Reads one PDF, or one or more photos, in the memory of this tab. Nothing is sent anywhere and nothing is stored. */
export async function readDocument(files: readonly File[], watch: Watch): Promise<Reading> {
  if (files.some((file) => file.size > LARGEST)) throw new DocumentTrouble("TOO_LARGE");
  const pdfs = await Promise.all(files.map(isPdf));
  if (files.length === 1 && pdfs[0]) return readPdf(files[0]!, watch);
  if (pdfs.some(Boolean)) throw new DocumentTrouble("MIXED");
  if (files.some((file) => !/^image\//.test(file.type))) throw new DocumentTrouble("NOT_READABLE");
  return readPictures(files, watch);
}
