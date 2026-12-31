// Puts what loads at run time under public/, straight from the installed packages: pdf.js, and tesseract.js for photos and scans.
// Each lies in a folder with its version, which is the one that the app asks for, so a library and its worker can never be of different versions.
import { cpSync, mkdirSync, readFileSync, rmSync } from "node:fs";

/** @param {string} path */
const from = (path) => new URL(`../node_modules/${path}`, import.meta.url);
/** @param {string} name */
const versionOf = (name) => JSON.parse(readFileSync(from(`${name}/package.json`), "utf8")).version;
/** @param {string} name @param {string} version */
function fresh(name, version) {
  const root = new URL(`../public/${name}/`, import.meta.url);
  rmSync(root, { recursive: true, force: true });
  const target = new URL(`${version}/`, root);
  mkdirSync(target, { recursive: true });
  return target;
}

const pdfjs = fresh("pdfjs", versionOf("pdfjs-dist"));
cpSync(from("pdfjs-dist/legacy/build/pdf.worker.min.mjs"), new URL("pdf.worker.min.mjs", pdfjs));
// Character tables for text, and decoders for the picture formats that scanners write.
cpSync(from("pdfjs-dist/cmaps"), new URL("cmaps", pdfjs), { recursive: true });
cpSync(from("pdfjs-dist/wasm"), new URL("wasm", pdfjs), { recursive: true, filter: (path) => !path.includes("quickjs") });

const ocr = fresh("ocr", versionOf("tesseract.js"));
cpSync(from("tesseract.js/dist/worker.min.js"), new URL("worker.min.js", ocr));
// The worker takes the fastest of the three that the processor understands.
for (const core of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) cpSync(from(`tesseract.js-core/tesseract-core-${core}.wasm.js`), new URL(`tesseract-core-${core}.wasm.js`, ocr));
cpSync(from("@tesseract.js-data/ind/4.0.0_best_int/ind.traineddata.gz"), new URL("ind.traineddata.gz", ocr));
