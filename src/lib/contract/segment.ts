import type { Clause, Contract } from "./types";

const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };
function numberOf(text: string): number | null {
  if (/^\d{1,3}$/.test(text)) return Number(text);
  const letters = [...text.toLowerCase()].map((letter) => ROMAN[letter]);
  if (letters.length === 0 || letters.some((value) => value === undefined)) return null;
  return (letters as number[]).reduce((sum, value, at, all) => sum + (value < (all[at + 1] ?? 0) ? -value : value), 0);
}

const WORDED = /^(pasal|article|klausul|clause|section)\s+(\d{1,3}|[ivxlc]{1,7})\b(?!\s*(?:ayat|huruf|\())[\s.:)–—-]*(.*)$/i;
const NUMBERED = /^(\d{1,2}|[IVX]{1,5})[.)]\s+(\p{L}.{1,80})$/u;
/** A new paragraph starts here even without an empty line: "(1)", "1.", "a.", "•". */
const MARKER = /^(?:\(\d{1,2}\)|\(?[a-z]\)|\d{1,2}(?:\.\d{1,2})*[.)]|[a-z][.)]|[ivx]{1,4}[.)]|[•●▪–—-])\s+/i;
/** "Nama : Siti" and "Alamat : Jalan Melati" are lines of a form and not one sentence. */
const FIELD = /^\p{Lu}[\p{L}/.-]*(?:\s[\p{L}/.-]+){0,3}\s*:\s*\S/u;
const CLOSING = /^(?:demikian(?:lah)?\b|perjanjian ini dibuat dan ditandatangani|in witness whereof)/i;

const shouts = (text: string) => /\p{L}/u.test(text) && text === text.toUpperCase();
/** Whether a line can be the name of a clause and not its first sentence. */
const isTitle = (text: string) => text.length <= 90 && !/[.;,:]$/.test(text) && !MARKER.test(text) && (shouts(text) || (text.split(/\s+/).length <= 9 && /^\p{Lu}/u.test(text)));

/** Joins the lines of a page into paragraphs. An empty line separates two of them. */
export function paragraphs(lines: readonly string[]): string[] {
  const out: string[] = [];
  let open = false;
  let before = "";
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (line === "") {
      open = false;
      continue;
    }
    const last = out.at(-1);
    if (!open || last === undefined || MARKER.test(line) || FIELD.test(line) || (shouts(before) && !shouts(line))) out.push(line);
    // "per-" at the end of a line is a word cut in two, but "sewa-" before "menyewa" keeps its hyphen.
    else if (/\p{Ll}-$/u.test(last) && /^\p{Ll}/u.test(line)) out[out.length - 1] = last + line;
    else out[out.length - 1] = `${last} ${line}`;
    open = true;
    before = line;
  }
  return out;
}

type Heading = { at: number; label: string; title: string; number: number; word: string; lines: number };

/** Headings count only while their numbers go on. That tells "Pasal 7" from a sentence that begins with "Pasal 1338 KUHPerdata". */
function follow(found: readonly Heading[]): { headings: Heading[]; end: number | null } {
  const headings: Heading[] = [];
  for (const heading of found) {
    const last = headings.at(-1);
    if (!last) {
      if (heading.number <= 1) headings.push(heading);
    } else if (heading.word === last.word && heading.number > last.number && heading.number <= last.number + 2) headings.push(heading);
    // "Article 1" after "Pasal 12": the same contract once more, in another language.
    else if (heading.number === 1 && headings.length >= 3 && heading.word !== last.word) return { headings, end: heading.at };
  }
  return { headings, end: null };
}

function worded(lines: readonly string[]): Heading[] {
  return lines.flatMap((line, at) => {
    const match = WORDED.exec(line);
    const number = match ? numberOf(match[2]!) : null;
    if (!match || number === null) return [];
    const word = match[1]!.toLowerCase();
    const same = match[3]!.trim();
    const label = `${word[0]!.toUpperCase()}${word.slice(1)} ${match[2]!.toUpperCase()}`;
    if (same !== "") return isTitle(same) ? [{ at, label, title: same, number, word, lines: 1 }] : [];
    const step = lines[at + 1] === "" ? 2 : 1;
    const next = lines[at + step] ?? "";
    const after = lines[at + step + 1] ?? "";
    // A name of two lines, such as "HAK DAN KEWAJIBAN" and "PARA PIHAK".
    if (isTitle(next) && !WORDED.test(next)) return shouts(next) && shouts(after) && isTitle(after) && !WORDED.test(after) ? [{ at, label, title: `${next} ${after}`, number, word, lines: step + 2 }] : [{ at, label, title: next, number, word, lines: step + 1 }];
    return [{ at, label, title: "", number, word, lines: 1 }];
  });
}
function numbered(lines: readonly string[]): Heading[] {
  return lines.flatMap((line, at) => {
    const match = NUMBERED.exec(line);
    const number = match ? numberOf(match[1]!) : null;
    if (!match || number === null || !isTitle(match[2]!)) return [];
    return [{ at, label: `Butir ${match[1]}`, title: match[2]!, number, word: /\d/.test(match[1]!) ? "digit" : "roman", lines: 1 }];
  });
}

const pretty = (title: string) => {
  const clean = title.replace(/\s+/g, " ").replace(/^[\s:–—-]+/, "").trim();
  if (!shouts(clean)) return clean;
  const lower = clean.toLowerCase().replace(/\b(pkwt|pkwtt|phk|bpjs|nda|ppn|pph|thr)\b/g, (word) => word.toUpperCase());
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

/** Cuts the text of a contract into its clauses. */
export function segment(text: string): Contract {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\u00ad/g, "").split("\n").map((line) => line.replace(/\s+/g, " ").trim());
  let { headings, end } = follow(worded(lines));
  if (headings.length < 2) {
    const other = follow(numbered(lines));
    if (other.headings.length >= 3) ({ headings, end } = other);
  }

  const stop = end ?? lines.length;
  const first = headings[0]?.at ?? stop;
  const opening = paragraphs(lines.slice(0, first));
  const title = opening.find((line) => shouts(line) && line.length <= 160) ?? "";
  const clauses: Clause[] = headings.map((heading, index) => ({
    id: `c${index + 1}`,
    label: heading.label,
    title: pretty(heading.title),
    paragraphs: paragraphs(lines.slice(heading.at + heading.lines, headings[index + 1]?.at ?? stop)),
  }));

  // The signatures belong to the contract and not to its last clause.
  const last = clauses.at(-1);
  const cut = last?.paragraphs.findIndex((line) => CLOSING.test(line)) ?? -1;
  const closing = last && cut >= 0 ? last.paragraphs.splice(cut) : [];

  if (clauses.length === 0) {
    // No headings at all: every paragraph is a part of its own.
    const parts = opening.filter((line) => line !== title);
    return { title: pretty(title), opening: [], clauses: parts.map((line, index) => ({ id: `c${index + 1}`, label: `Bagian ${index + 1}`, title: "", paragraphs: [line] })), closing: [], rest: [] };
  }
  return { title: pretty(title), opening: opening.filter((line) => line !== title), clauses, closing, rest: end === null ? [] : paragraphs(lines.slice(end)) };
}

export const wordsOf = (contract: Contract): number => [...contract.opening, ...contract.clauses.flatMap((clause) => [clause.title, ...clause.paragraphs]), ...contract.closing, ...contract.rest].join(" ").split(/\s+/).filter(Boolean).length;
