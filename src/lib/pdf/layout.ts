/** A piece of text on a page, as pdf.js reports it. `y` grows upwards. */
export type Piece = { text: string; x: number; y: number; width: number; size: number };
export type Page = { width: number; height: number; pieces: readonly Piece[] };
type Part = { text: string; left: number; right: number };
type Row = { y: number; size: number; parts: Part[] };

/** Pieces on the same height become a row. A wide gap splits it into parts, which is how columns show. */
function rowsOf({ pieces }: Page): Row[] {
  const rows: { y: number; size: number; pieces: Piece[] }[] = [];
  for (const piece of [...pieces].filter((one) => one.text.trim() !== "").sort((a, b) => b.y - a.y)) {
    const row = rows.at(-1);
    if (row && Math.abs(row.y - piece.y) <= Math.max(row.size, piece.size) * 0.45) {
      row.pieces.push(piece);
      row.size = Math.max(row.size, piece.size);
    } else rows.push({ y: piece.y, size: piece.size, pieces: [piece] });
  }
  return rows.map(({ y, size, pieces: own }) => {
    const parts: Part[] = [];
    for (const piece of own.sort((a, b) => a.x - b.x)) {
      const part = parts.at(-1);
      const gap = part ? piece.x - part.right : 0;
      if (!part || gap > size * 2.2) parts.push({ text: piece.text, left: piece.x, right: piece.x + piece.width });
      else {
        part.text += gap > size * 0.14 && !part.text.endsWith(" ") && !piece.text.startsWith(" ") ? ` ${piece.text}` : piece.text;
        part.right = Math.max(part.right, piece.x + piece.width);
      }
    }
    return { y, size, parts };
  });
}

/** Where two columns meet, as in contracts that print Indonesian and English side by side. Null for ordinary pages. */
function gutter(rows: readonly Row[], width: number): number | null {
  for (const share of [0.5, 0.48, 0.52, 0.46, 0.54]) {
    const middle = width * share;
    let both = 0;
    let across = 0;
    for (const { parts } of rows) {
      if (parts.some((part) => part.left < middle - 4 && part.right > middle + 4)) across += 1;
      else if (parts.some((part) => part.right <= middle) && parts.some((part) => part.left >= middle)) both += 1;
    }
    if (both >= 8 && across <= rows.length * 0.25) return middle;
  }
  return null;
}

/** What stands at the edge of every page: letterheads, addresses, page numbers. */
function edges(pages: readonly Row[][]): Set<string> {
  const seen = new Map<string, number>();
  for (const rows of pages) for (const key of new Set([...rows.slice(0, 2), ...rows.slice(-2)].map(sign))) seen.set(key, (seen.get(key) ?? 0) + 1);
  return new Set([...seen].filter(([, count]) => pages.length >= 3 && count >= Math.max(3, pages.length * 0.6)).map(([key]) => key));
}
const say = (row: Row) => row.parts.map((part) => part.text).join(" ").replace(/\s+/g, " ").trim();
const sign = (row: Row) => say(row).replace(/\d+/g, "#").toLowerCase();
const PAGE_NUMBER = /^(?:-\s*)?(?:hal(?:aman)?\.?|page|hlm\.?)?\s*\d{1,3}(?:\s*(?:dari|of|\/)\s*\d{1,3})?(?:\s*-)?$/i;

/** "Halaman 2 dari 5", also when initials or a title stand beside it. */
const FOOT = /(?:^|\s)(?:halaman|hal\.?|page)\s*\d{1,3}\s*(?:dari|of|\/)\s*\d{1,3}(?:\s|$)|^paraf\b/i;

/** The text of all pages in the order in which a person reads it, with an empty line where the page has a gap. */
export function textOf(pages: readonly Page[]): string {
  const all = pages.map(rowsOf);
  const repeated = edges(all);
  const main: string[] = [];
  const second: string[] = [];
  all.forEach((rows, index) => {
    const keep = rows.filter((row, at) => {
      const edge = at < 2 || at >= rows.length - 2;
      return !(edge && (repeated.has(sign(row)) || ((at === 0 || at === rows.length - 1) && (PAGE_NUMBER.test(say(row)) || FOOT.test(say(row))))));
    });
    const middle = gutter(keep, pages[index]!.width);
    const steps = keep.slice(1).map((row, at) => keep[at]!.y - row.y).filter((step) => step > 0).sort((a, b) => a - b);
    const usual = steps[Math.floor(steps.length * 0.4)] ?? 0;
    keep.forEach((row, at) => {
      const gap = at > 0 && usual > 0 && keep[at - 1]!.y - row.y > usual * 1.35;
      const cut = middle !== null && !row.parts.some((part) => part.left < middle - 4 && part.right > middle + 4);
      const left = cut ? row.parts.filter((part) => part.left < middle!) : row.parts;
      const right = cut ? row.parts.filter((part) => part.left >= middle!) : [];
      if (gap) {
        main.push("");
        if (middle !== null) second.push("");
      }
      if (left.length > 0) main.push(left.map((part) => part.text).join(" "));
      if (right.length > 0) second.push(right.map((part) => part.text).join(" "));
    });
  });
  return [...main, ...(second.length > 0 ? ["", ...second] : [])].map((line) => line.replace(/\s+/g, " ").trim()).join("\n");
}
