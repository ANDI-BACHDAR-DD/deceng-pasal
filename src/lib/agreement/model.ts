/** An agreement as it will be signed. The page and the PDF draw the same model, so they can't differ. */
export type Party = { role: string; name: string; idNumber: string; address: string; /** Who signs for a company, if it is one. */ signer: string; position: string };
export type Agreement = {
  title: string;
  number: string;
  opening: string[];
  clauses: { title: string; paragraphs: string[] }[];
  closing: string;
  place: string;
  date: string;
  first: Party;
  second: Party;
  witnesses: string[];
  /** On whose signature the duty stamp goes. */
  stamp: "FIRST" | "SECOND" | "BOTH" | "NONE";
};

/** Marks a place that is still empty. The page shows it in gold with its name, and paper gets a dotted line to write on. */
export const gap = (name: string): string => `⟦${name}⟧`;
export const GAP = /⟦([^⟧]*)⟧/gu;
export const orGap = (value: string, name: string): string => value.trim() || gap(name);
export const gapsIn = ({ opening, clauses, closing, first, second }: Agreement): string[] => [...new Set([...[...opening, ...clauses.flatMap((clause) => clause.paragraphs), closing, first.name, second.name].join("\n").matchAll(GAP)].map((match) => match[1]!))];

export const signerOf = (party: Party): string => party.signer.trim() || orGap(party.name, `nama ${party.role}`);

/** The agreement as plain text, in the form that the splitter of this app reads back clause by clause. */
export function toText(agreement: Agreement): string {
  return [
    agreement.title,
    agreement.number ? `Nomor: ${agreement.number}` : "",
    ...agreement.opening,
    ...agreement.clauses.flatMap((clause, index) => [`PASAL ${index + 1}\n${clause.title.toUpperCase()}`, ...clause.paragraphs]),
    agreement.closing,
    `Pihak Pertama: ${signerOf(agreement.first)}`,
    `Pihak Kedua: ${signerOf(agreement.second)}`,
  ].filter(Boolean).join("\n\n");
}
