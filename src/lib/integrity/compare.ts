import type { Contract } from "@/lib/contract/types";

export type Part = { text: string; kind: "SAME" | "OLD" | "NEW" };
/** One paragraph that is not the same in both versions. `place` says in which clause it stands. */
export type Change = { place: string; kind: "CHANGED" | "ADDED" | "REMOVED"; parts: Part[] };
export type Comparison = { changes: Change[]; /** Clauses have other numbers now, because one was put in or taken out. */ renumbered: boolean };

type Line = { place: string; text: string; key: string; label?: string };
const squeeze = (text: string) => text.replace(/\s+/g, "");

function linesOf({ title, opening, clauses, closing, rest }: Contract): Line[] {
  const make = (place: string, texts: readonly string[]) => texts.filter((text) => text.trim() !== "").map((text): Line => ({ place, text, key: squeeze(text) }));
  return [
    ...make("Judul", [title]),
    ...make("Pembuka", opening),
    ...clauses.flatMap((clause) => {
      const place = clause.title ? `${clause.label}, ${clause.title}` : clause.label;
      // The number is left out of the comparison. Otherwise one new clause would mark all that follow it.
      return [...(clause.title ? [{ place, text: clause.title, key: `#${squeeze(clause.title)}`, label: clause.label }] : []), ...make(place, clause.paragraphs)];
    }),
    ...make("Penutup", closing),
    ...make("Versi bahasa kedua", rest),
  ];
}

/** More pairs than this would freeze a phone. The middle part then counts as replaced as a whole. */
const MOST = 4_000_000;
type Step = [a: number | null, b: number | null];

/** The longest common subsequence: which entries of two lists belong together. */
export function align(a: readonly string[], b: readonly string[]): Step[] {
  let from = 0;
  while (from < a.length && from < b.length && a[from] === b[from]) from += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > from && endB > from && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
  const rows = endA - from;
  const columns = endB - from;
  const steps: Step[] = Array.from({ length: from }, (_, at) => [at, at]);
  if (rows * columns > MOST) {
    for (let at = from; at < endA; at += 1) steps.push([at, null]);
    for (let at = from; at < endB; at += 1) steps.push([null, at]);
  } else {
    const wide = columns + 1;
    const table = new Uint16Array((rows + 1) * wide);
    for (let row = rows - 1; row >= 0; row -= 1) for (let column = columns - 1; column >= 0; column -= 1) table[row * wide + column] = a[from + row] === b[from + column] ? table[(row + 1) * wide + column + 1]! + 1 : Math.max(table[(row + 1) * wide + column]!, table[row * wide + column + 1]!);
    let row = 0;
    let column = 0;
    while (row < rows || column < columns) {
      if (row < rows && column < columns && a[from + row] === b[from + column]) steps.push([from + row++, from + column++]);
      else if (column >= columns || (row < rows && table[(row + 1) * wide + column]! >= table[row * wide + column + 1]!)) steps.push([from + row++, null]);
      else steps.push([null, from + column++]);
    }
  }
  for (let at = 0; at < a.length - endA; at += 1) steps.push([endA + at, endB + at]);
  return steps;
}

const words = (text: string) => text.split(/\s+/).filter(Boolean);
function likeness(a: string, b: string): number {
  const one = words(a);
  const left = new Map<string, number>();
  for (const word of one) left.set(word, (left.get(word) ?? 0) + 1);
  const two = words(b);
  let same = 0;
  for (const word of two) {
    const many = left.get(word) ?? 0;
    if (many > 0) {
      same += 1;
      left.set(word, many - 1);
    }
  }
  return (2 * same) / Math.max(1, one.length + two.length);
}

/** Both versions of a paragraph in one, word by word. */
export function markWords(before: string, after: string): Part[] {
  const a = words(before);
  const b = words(after);
  const parts: Part[] = [];
  const add = (kind: Part["kind"], text: string) => {
    const last = parts.at(-1);
    if (last?.kind === kind) last.text += ` ${text}`;
    else parts.push({ kind, text });
  };
  // Within one change the old words come first and the new ones after them.
  let fresh: string[] = [];
  const flush = () => {
    if (fresh.length > 0) add("NEW", fresh.join(" "));
    fresh = [];
  };
  for (const [one, two] of align(a, b)) {
    if (one !== null && two !== null) {
      flush();
      add("SAME", a[one]!);
    } else if (one !== null) add("OLD", a[one]!);
    else fresh.push(b[two!]!);
  }
  flush();
  return parts;
}

const RELATED = 0.4;
function explain(before: readonly Line[], after: readonly Line[]): Change[] {
  // The same words, only cut into paragraphs in another way.
  if (squeeze(before.map((line) => line.text).join("")) === squeeze(after.map((line) => line.text).join(""))) return [];
  const changes: Change[] = [];
  let next = 0;
  const added = (until: number) => {
    for (; next < until; next += 1) changes.push({ place: after[next]!.place, kind: "ADDED", parts: [{ kind: "NEW", text: after[next]!.text }] });
  };
  for (const line of before) {
    let best = -1;
    let most = RELATED;
    for (let at = next; at < after.length; at += 1) {
      const like = Boolean(after[at]!.label) === Boolean(line.label) ? likeness(line.text, after[at]!.text) : 0;
      if (like > most) {
        best = at;
        most = like;
      }
    }
    if (best < 0) changes.push({ place: line.place, kind: "REMOVED", parts: [{ kind: "OLD", text: line.text }] });
    else {
      added(best);
      const fresh = after[best]!;
      changes.push({ place: fresh.place, kind: "CHANGED", parts: markWords(line.text, fresh.text) });
      next = best + 1;
    }
  }
  added(after.length);
  return changes;
}

/** What became different between two versions of a contract, in the order of the text. */
export function compareContracts(before: Contract, after: Contract): Comparison {
  const a = linesOf(before);
  const b = linesOf(after);
  const changes: Change[] = [];
  let renumbered = false;
  let old: Line[] = [];
  let fresh: Line[] = [];
  const flush = () => {
    if (old.length + fresh.length > 0) changes.push(...explain(old, fresh));
    old = [];
    fresh = [];
  };
  for (const [one, two] of align(a.map((line) => line.key), b.map((line) => line.key))) {
    if (one !== null && two !== null) {
      flush();
      if (a[one]!.label !== b[two]!.label) renumbered = true;
    } else if (one !== null) old.push(a[one]!);
    else fresh.push(b[two!]!);
  }
  flush();
  return { changes, renumbered };
}

/** Long stretches that did not change shrink to the words around the change. */
export function shorten(parts: readonly Part[], keep = 14): Part[] {
  return parts.map((part, index) => {
    if (part.kind !== "SAME") return part;
    const all = words(part.text);
    const first = index === 0;
    const last = index === parts.length - 1;
    if (all.length <= keep * (first || last ? 1 : 2) + 4) return part;
    return { ...part, text: `${first ? "" : `${all.slice(0, keep).join(" ")} `}…${last ? "" : ` ${all.slice(-keep).join(" ")}`}` };
  });
}
