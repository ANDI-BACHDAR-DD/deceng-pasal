export const RISKS = ["HIGH_RISK", "CAUTION", "FAIR"] as const;
export type Risk = (typeof RISKS)[number];
/** What is known about a clause. UNSEEN means that nobody found anything in it, which is less than calling it fair. */
export type Verdict = Risk | "UNSEEN";

/** One article of a contract. `label` is written as in the document, such as "Pasal 7" or "Article 7". */
export type Clause = { id: string; label: string; title: string; paragraphs: string[] };

/** A contract, cut into the parts that people talk about. Nothing of the text is dropped: what fits nowhere stands in `opening`, `closing` or `rest`. */
export type Contract = {
  title: string;
  opening: string[];
  clauses: Clause[];
  closing: string[];
  /** A second language version that follows the first one. */
  rest: string[];
};

export const KINDS = ["EMPLOYMENT", "RENT", "SERVICE", "LOAN", "OTHER"] as const;
export type Kind = (typeof KINDS)[number];

export type LawId = "UU27" | "PP35" | "UU39" | "UU2" | "BW" | "UU28" | "UU8";
export type Basis = { law: LawId; article: string; says: string };

/** What to write to the other side, without greeting, and the wording to propose. */
export type Ask = { message: string; revision: string };

/** What somebody should know about one clause before signing. A clause may have several. */
export type Finding = {
  clause: string;
  risk: Risk;
  /** The very words of the contract that it is about, so that the page can underline them. Empty when it is about the clause as a whole. */
  excerpt: string;
  headline: string;
  plain: string;
  basis: Basis[];
  ask?: Ask | null;
};
export type Audit = { source: "SAMPLE" | "RULES" | "AI"; summary: string; findings: Finding[] };
