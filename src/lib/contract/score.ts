import type { Clause, Finding, Risk, Verdict } from "./types";

/**
 * The fairness score. Each risky clause takes a share of what is left, so a contract with one trap in twenty harmless clauses doesn't pass as fair,
 * and good clauses can't buy back a bad one. A clause counts once, with the worst that was found in it.
 */
export const KEEPS: Record<Risk, number> = { HIGH_RISK: 0.86, CAUTION: 0.95, FAIR: 1 };
export const RANK: Record<Verdict, number> = { HIGH_RISK: 0, CAUTION: 1, FAIR: 2, UNSEEN: 3 };
type Judged = Pick<Finding, "clause" | "risk">;

export function worst(findings: readonly Judged[]): Map<string, Risk> {
  const risks = new Map<string, Risk>();
  for (const { clause, risk } of findings) if (RANK[risk] < RANK[risks.get(clause) ?? "UNSEEN"]) risks.set(clause, risk);
  return risks;
}
export const score = (findings: readonly Judged[]): number => Math.round([...worst(findings).values()].reduce((left, risk) => left * KEEPS[risk], 100));

export type Band = "LOPSIDED" | "NEGOTIATE" | "BALANCED";
export const bandOf = (points: number): Band => (points < 50 ? "LOPSIDED" : points < 80 ? "NEGOTIATE" : "BALANCED");

export function tally(clauses: readonly Pick<Clause, "id">[], findings: readonly Judged[]): Record<Verdict, number> {
  const counts: Record<Verdict, number> = { HIGH_RISK: 0, CAUTION: 0, FAIR: 0, UNSEEN: 0 };
  const risks = worst(findings);
  for (const { id } of clauses) counts[risks.get(id) ?? "UNSEEN"] += 1;
  return counts;
}
