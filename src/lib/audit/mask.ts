import type { Contract } from "@/lib/contract/types";

const HIDDEN = "[disamarkan]";
const PATTERNS: readonly RegExp[] = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu,
  // Numbers of ID cards, tax cards and accounts. Sums such as Rp25.000.000 have dots every three digits and "Rp" in front.
  /\b\d{2}\.\d{3}\.\d{3}\.\d-\d{3}\.\d{3}\b/gu,
  /(?<!rp\.?\s?|\d[.,])\b\d{9,20}\b(?![.,]\d)/giu,
  /(?<![\d.,])(?:\+62|62|0)8\d{1,3}(?:[\s-]?\d{3,4}){2,3}\b/gu,
  /(?<=\b(?:rekening|rek\.?|nik|ktp|npwp|telepon|telp\.?|hp|paspor)\b[^.\d]{0,30})\d[\d\s.-]{5,}\d/giu,
];

/** People are named in the opening and in the signatures. Those parts are never sent, but their names may turn up inside a clause again. */
function names(contract: Contract): string[] {
  const text = [...contract.opening, ...contract.closing].join("\n");
  const found = [...text.matchAll(/(?:^|\n)\s*(?:\d[.)]\s*)?nama\s*(?:lengkap)?\s*:\s*([^\n,;:]{4,60})/giu), ...text.matchAll(/(?:^|\n)\s*(?:\d[.)]\s*)?((?:\p{Lu}[\p{L}'.]+\s){1,4}\p{Lu}[\p{L}'.]+),\s/gu), ...text.matchAll(/diwakili oleh\s+((?:\p{Lu}[\p{L}'.]+\s){0,3}\p{Lu}[\p{L}'.]+)/gu)].map((match) => match[1]!.trim());
  return [...new Set(found)].filter((name) => name.length >= 4).sort((a, b) => b.length - a.length);
}

/** Takes out what identifies a person before a text leaves the device. */
export function masker(contract: Contract): (text: string) => string {
  const people = names(contract);
  return (text) => PATTERNS.reduce((left, pattern) => left.replace(pattern, HIDDEN), people.reduce((left, name) => left.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu"), HIDDEN), text));
}
