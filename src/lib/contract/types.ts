export const RISKS = ["HIGH_RISK", "CAUTION", "FAIR"] as const;
export type Risk = (typeof RISKS)[number];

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

export type Basis = { law: LawId; article: string; says: string };
export type LawId = "UU27" | "PP35" | "UU39" | "UU2" | "BW" | "UU28" | "UU8";

/** What somebody should know about one clause before signing. */
export type Finding = {
  clause: string;
  risk: Risk;
  /** The very words of the contract that it is about, so that the page can underline them. */
  excerpt: string;
  headline: string;
  plain: string;
  basis: Basis[];
};
export type Audit = { summary: string; findings: Finding[] };
