"use client";

import type { Worker } from "tesseract.js";
import type { Page } from "@/lib/pdf/layout";

export type Recogniser = { read: (picture: HTMLCanvasElement, width: number, height: number) => Promise<{ page: Page; confidence: number }>; stop: () => Promise<void> };

/** Starts the text recognition for Indonesian. It, its language file and the pictures all stay on the device. */
export async function startRecogniser(): Promise<Recogniser> {
  const { createWorker, OEM } = await import("tesseract.js");
  const base = `/ocr/${process.env.OCR_VERSION}`;
  // With files of this site only: the defaults of the library would fetch them from a CDN.
  const worker: Worker = await createWorker("ind", OEM.LSTM_ONLY, { workerPath: `${base}/worker.min.js`, corePath: base, langPath: base, workerBlobURL: false, gzip: true, cacheMethod: "none", errorHandler: () => undefined });
  // Decides about black and white around each spot by itself, which is what a photo with a shadow across it needs.
  await worker.setParameters({ thresholding_method: "2", user_defined_dpi: "300" } as Parameters<Worker["setParameters"]>[0]);
  return {
    /** `width` and `height` are those of the page, so that the text comes back in the same measure as the text of a PDF. */
    async read(picture, width, height) {
      const { data } = await worker.recognize(picture, { rotateAuto: true }, { text: false, blocks: true });
      const scale = width / picture.width;
      const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines)).filter((line) => line.confidence > 25 && line.text.trim() !== "");
      const heights = lines.map((line) => line.bbox.y1 - line.bbox.y0).sort((a, b) => a - b);
      const size = (heights[Math.floor(heights.length / 2)] ?? 20) * scale * 0.8;
      return {
        confidence: data.confidence,
        page: {
          width,
          height,
          pieces: lines.map(({ text, bbox, baseline }) => ({ text: text.replace(/\s+/g, " ").trim(), x: bbox.x0 * scale, y: height - ((baseline.y0 + baseline.y1) / 2) * scale, width: (bbox.x1 - bbox.x0) * scale, size })),
        },
      };
    },
    stop: async () => void (await worker.terminate()),
  };
}
