"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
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
export type Trouble = "NOT_PDF" | "TOO_LARGE" | "TOO_LONG" | "LOCKED" | "DAMAGED" | "SCANNED";
export class PdfTrouble extends Error {
  constructor(readonly kind: Trouble) {
    super(kind);
  }
}

/** The pieces of text on every page, with their places. */
export async function pagesOf(pdf: Pick<PDFDocumentProxy, "numPages" | "getPage">, onPage: (done: number, all: number) => void): Promise<Page[]> {
  const pages: Page[] = [];
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number);
    const { width, height } = page.getViewport({ scale: 1 });
    const { items } = await page.getTextContent();
    pages.push({
      width,
      height,
      pieces: items.flatMap((item) => ("str" in item ? [{ text: item.str, x: item.transform[4] as number, y: item.transform[5] as number, width: item.width, size: Math.hypot(item.transform[2] as number, item.transform[3] as number) || item.height || 10 }] : [])),
    });
    page.cleanup();
    onPage(number, pdf.numPages);
  }
  return pages;
}

/** Reads the text of a PDF in the memory of this tab. The file is not sent anywhere and not stored. */
export async function readPdf(file: Blob, onPage: (done: number, all: number) => void = () => undefined): Promise<{ text: string; pages: number }> {
  if (file.size > LARGEST) throw new PdfTrouble("TOO_LARGE");
  const data = new Uint8Array(await file.arrayBuffer());
  // The mark may stand a little behind the start, but not anywhere.
  if (!new TextDecoder("latin1").decode(data.subarray(0, 1024)).includes("%PDF-")) throw new PdfTrouble("NOT_PDF");
  const { getDocument, version } = await pdfjs();
  const task = getDocument({ data, cMapUrl: `/pdfjs/${version}/cmaps/` });
  try {
    const pdf = await task.promise.catch((problem: unknown) => {
      throw new PdfTrouble(problem instanceof Error && problem.name === "PasswordException" ? "LOCKED" : "DAMAGED");
    });
    if (pdf.numPages > MOST_PAGES) throw new PdfTrouble("TOO_LONG");
    const pages = await pagesOf(pdf, onPage);
    const text = textOf(pages);
    // A scan has no text, or only the stamp of the machine that made it.
    if (text.replace(/\s/g, "").length < 40 * pages.length) throw new PdfTrouble("SCANNED");
    return { text, pages: pages.length };
  } finally {
    void task.destroy();
  }
}
