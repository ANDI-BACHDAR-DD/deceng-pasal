import { z } from "zod";
import { KINDS, RISKS } from "@/lib/contract/types";
import { isArticle, type ArticleId } from "@/lib/law/articles";

export const MOST_CLAUSES = 20;
export const MOST_LETTERS = 45_000;
export const LONGEST_CLAUSE = 8_000;

/** What the browser sends: clauses without the opening and the signatures, with personal data taken out. */
export const AuditRequest = z
  .strictObject({
    kind: z.enum(KINDS),
    side: z.string().trim().min(2).max(60),
    clauses: z.array(z.strictObject({ id: z.string().regex(/^c\d{1,3}$/), label: z.string().max(40), title: z.string().max(200), text: z.string().max(LONGEST_CLAUSE) })).min(1).max(MOST_CLAUSES),
  })
  .refine(({ clauses }) => clauses.reduce((sum, clause) => sum + clause.text.length, 0) <= MOST_LETTERS);
export type AuditRequest = z.infer<typeof AuditRequest>;

/** What the model fills in. It has no limits on purpose: Google refuses schemas with many of them. `accept` checks everything afterwards. */
export const AuditForm = z.object({
  summary: z.string().describe("Two or three sentences in Indonesian for the reader: what is good about the contract and what stands in the way of signing"),
  notes: z.array(
    z.object({
      clause: z.string().describe("The id of the clause, such as c3"),
      risk: z.enum(RISKS),
      excerpt: z.string().describe("The words of the clause that the note is about, copied exactly, at most 40 words"),
      headline: z.string().describe("The point in at most 9 words, in Indonesian"),
      plain: z.string().describe("What it means for the reader and what to ask for, in one to three short Indonesian sentences"),
      basis: z.array(z.string()).describe("Ids from the list of laws. Empty if none fits."),
      message: z.string().nullable().describe("For HIGH_RISK and CAUTION: one to three polite Indonesian sentences to the other side, without greeting. Null for FAIR."),
      revision: z.string().nullable().describe("For HIGH_RISK and CAUTION: the fair wording that could replace the clause, in the language of contracts. Null for FAIR."),
    }),
  ),
});

export const Note = z.object({
  clause: z.string(),
  risk: z.enum(RISKS),
  excerpt: z.string(),
  headline: z.string().min(3).max(140),
  plain: z.string().min(10).max(900),
  basis: z.array(z.string().refine((id): id is ArticleId => isArticle(id))).max(3),
  message: z.string().max(900).nullable(),
  revision: z.string().max(1500).nullable(),
});
export type Note = z.infer<typeof Note>;
export const AuditAnswer = z.object({ summary: z.string().max(900), notes: z.array(Note) });
export type AuditAnswer = z.infer<typeof AuditAnswer>;

const flat = (text: string) => text.replace(/\s+/g, " ").trim();
/** Finds the quoted words in the clause again, whatever the model did to its spaces, quotes or capitals. Empty if they aren't there. */
export function locate(excerpt: string, text: string): string {
  const wanted = flat(excerpt).replace(/^["“”'‘’…]+|["“”'‘’…]+$|\.{3}$/g, "").trim();
  if (wanted.length < 4) return "";
  const at = text.toLowerCase().indexOf(wanted.toLowerCase());
  return at < 0 ? "" : text.slice(at, at + wanted.length);
}

/** Keeps only what can be checked: clauses that were asked about, quotes that stand in them, and laws from the catalogue. */
export function accept(form: z.infer<typeof AuditForm>, asked: AuditRequest["clauses"]): AuditAnswer {
  const texts = new Map(asked.map((clause) => [clause.id, flat(clause.text)]));
  const notes = form.notes.flatMap((note) => {
    const text = texts.get(note.clause);
    if (text === undefined) return [];
    const risky = note.risk !== "FAIR";
    const checked = Note.safeParse({
      ...note,
      headline: flat(note.headline).replace(/\.$/, ""),
      plain: flat(note.plain),
      excerpt: locate(note.excerpt, text),
      basis: [...new Set(note.basis)].filter(isArticle).slice(0, 3),
      message: risky && note.message ? flat(note.message) : null,
      revision: risky && note.revision ? flat(note.revision) : null,
    });
    return checked.success ? [checked.data] : [];
  });
  return { summary: flat(form.summary).slice(0, 900), notes };
}
