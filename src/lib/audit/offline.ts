import { RANK } from "@/lib/contract/score";
import type { Audit, Clause, Contract, Finding } from "@/lib/contract/types";
import { basisOf } from "@/lib/law/articles";
import { contextOf, type Context } from "./context";
import { askOf, RULES } from "./rules";

/** Cuts a paragraph into sentences, but not at "Rp25.000.000", "PT. Maju" or "No. 12". Without the number of the paragraph, so that each one is found again word for word. */
export function sentences(paragraph: string): string[] {
  const body = paragraph.replace(/^(?:\(\d{1,2}\)|\(?[a-z]\)|\d{1,2}(?:\.\d{1,2})*[.)]|[a-z][.)])\s+/i, "");
  return body.split(/(?<=\p{L}{3,}["”)]?[.;]|[)%\d][.;])\s+(?=[\p{Lu}("“])/u).map((one) => one.trim()).filter((one) => one.length > 3);
}

const LONGEST = 260;
/** A very long sentence is not underlined as a whole. */
const shorten = (sentence: string) => (sentence.length <= LONGEST ? sentence : sentence.slice(0, sentence.lastIndexOf(" ", LONGEST)));

export function findingsIn(clause: Clause, context: Context): Finding[] {
  const place = { ...context, clause: clause.paragraphs.join(" "), title: clause.title };
  const found: Finding[] = [];
  const used = new Set<string>();
  for (const sentence of clause.paragraphs.flatMap(sentences)) {
    // One note for one sentence: the gravest, and among equals the one that stands first in the list.
    const [rule] = RULES.filter((one) => (one.kinds === undefined || one.kinds.includes(context.kind)) && !used.has(one.id) && one.hit(sentence, place)).sort((a, b) => RANK[a.risk] - RANK[b.risk]);
    if (!rule) continue;
    used.add(rule.id);
    found.push({ clause: clause.id, risk: rule.risk, excerpt: shorten(sentence), headline: rule.headline, plain: rule.plain, basis: basisOf(rule.basis), ask: askOf(rule.id, context.roles) });
  }
  return found.sort((a, b) => RANK[a.risk] - RANK[b.risk]);
}

/** In plain words, what stands in the way of signing. */
export function summaryOf(clauses: number, findings: readonly Finding[]): string {
  const risky = findings.filter((finding) => finding.risk !== "FAIR").sort((a, b) => RANK[a.risk] - RANK[b.risk]);
  const count = new Set(risky.map((finding) => finding.clause)).size;
  const heads = risky.slice(0, 2).map((finding) => `“${finding.headline.replaceAll("“", "‘").replaceAll("”", "’")}”`);
  return `${count} dari ${clauses} pasal perlu dibicarakan sebelum Anda tanda tangan. Yang paling mendesak: ${heads.join(" dan ")}.`;
}

/** Compares a contract with the fixed rules. It needs no connection and no key, and the same text always gets the same answer. */
export function auditOffline(contract: Contract, context: Context = contextOf(contract)): Audit {
  const findings = contract.clauses.flatMap((clause) => findingsIn(clause, context));
  return {
    source: "RULES",
    findings,
    summary: findings.length > 0 ? summaryOf(contract.clauses.length, findings) : `Tidak ada kalimat yang cocok dengan ${RULES.length} pola merugikan yang kami kenali. Itu belum berarti kontraknya aman, karena pemeriksaan ini hanya mengenali rumusan yang umum.`,
  };
}
