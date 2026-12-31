import type { Finding, Risk } from "./types";

/**
 * The fairness score. Each risky clause takes a share of what is left, so a contract with one trap in twenty harmless clauses doesn't pass as fair,
 * and good clauses can't buy back a bad one.
 */
export const KEEPS: Record<Risk, number> = { HIGH_RISK: 0.86, CAUTION: 0.95, FAIR: 1 };
export const score = (findings: readonly Pick<Finding, "risk">[]): number => Math.round(findings.reduce((left, { risk }) => left * KEEPS[risk], 100));

export type Band = "LOPSIDED" | "NEGOTIATE" | "BALANCED";
export const bandOf = (points: number): Band => (points < 50 ? "LOPSIDED" : points < 80 ? "NEGOTIATE" : "BALANCED");
export const tally = (findings: readonly Pick<Finding, "risk">[]): Record<Risk, number> => {
  const counts: Record<Risk, number> = { HIGH_RISK: 0, CAUTION: 0, FAIR: 0 };
  for (const { risk } of findings) counts[risk] += 1;
  return counts;
};
