import { z } from "zod";
import { templateOf, TEMPLATES, type Values } from "@/lib/agreement/templates";
import { masker } from "@/lib/audit/mask";
import { score } from "@/lib/contract/score";
import { KINDS, RISKS, type Audit, type Contract, type Kind } from "@/lib/contract/types";

const LAWS = ["UU27", "PP35", "UU39", "UU2", "BW", "UU28", "UU8"] as const;
const finding = z.object({
  clause: z.string(),
  label: z.string(),
  heading: z.string(),
  risk: z.enum(RISKS),
  excerpt: z.string(),
  headline: z.string(),
  plain: z.string(),
  basis: z.array(z.object({ law: z.enum(LAWS), article: z.string(), says: z.string() })),
  ask: z.object({ message: z.string(), revision: z.string() }).nullable(),
});
export const report = z.object({ title: z.string(), kind: z.enum(KINDS), side: z.string(), source: z.enum(["RULES", "AI"]), score: z.number().nullable(), summary: z.string(), clauses: z.number(), findings: z.array(finding) });
export type Report = z.infer<typeof report>;
export const draft = z.object({ template: z.enum(TEMPLATES.map((template) => template.id) as [string, ...string[]]), title: z.string(), content: z.record(z.string(), z.string()) });
export type Draft = z.infer<typeof draft>;
const stored = { id: z.uuid(), created_at: z.string() };
export const storedReport = report.extend(stored);
export const storedDraft = draft.extend(stored);
export type StoredReport = z.infer<typeof storedReport>;
export type StoredDraft = z.infer<typeof storedDraft>;

/** The findings without the contract. Names and numbers in the quotes are taken out first, as before a text goes to the AI. */
export function reportOf(contract: Contract, audit: Audit, kind: Kind, side: string): Report {
  const mask = masker(contract);
  const clauses = new Map(contract.clauses.map((clause) => [clause.id, clause]));
  return {
    title: mask(contract.title).slice(0, 200) || "Kontrak tanpa judul",
    kind,
    side: mask(side).slice(0, 120),
    source: audit.source === "AI" ? "AI" : "RULES",
    score: audit.source !== "AI" && audit.findings.length === 0 ? null : score(audit.findings),
    summary: mask(audit.summary).slice(0, 4000),
    clauses: contract.clauses.length,
    findings: audit.findings.slice(0, 300).map(({ clause, risk, excerpt, headline, plain, basis, ask }) => ({ clause, label: clauses.get(clause)?.label ?? "", heading: mask(clauses.get(clause)?.title ?? ""), risk, excerpt: mask(excerpt), headline, plain: mask(plain), basis, ask: ask ? { message: mask(ask.message), revision: mask(ask.revision) } : null })),
  };
}

/** Numbers of ID cards stay on the device. They can be typed in again. */
const PRIVATE = new Set(["firstId", "secondId"]);
export function draftOf(template: string, values: Values): Draft {
  const names = [values.firstName, values.secondName].map((name) => (name ?? "").trim()).filter(Boolean).join(" dan ");
  return { template, title: (names || templateOf(template).name).slice(0, 200), content: Object.fromEntries(Object.entries(values).filter(([id, value]) => !PRIVATE.has(id) && value !== "")) };
}
