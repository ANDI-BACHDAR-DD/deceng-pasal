import { describe, expect, it } from "vitest";
import { bandOf, score, tally } from "@/lib/contract/score";
import { LAWS, linkOf } from "@/lib/law/sources";
import { SAMPLES } from "@/lib/samples";

describe("sample contracts", () => {
  it.each(SAMPLES.map((sample) => [sample.slug, sample] as const))("%s: every clause has one finding that quotes it word for word", (_, { contract, audit }) => {
    expect(contract.clauses).toHaveLength(11);
    expect(contract.title).toMatch(/^Perjanjian/);
    expect(contract.closing[0]).toMatch(/^Demikian/);
    expect(audit.findings.map((finding) => finding.clause)).toEqual(contract.clauses.map((clause) => clause.id));
    for (const finding of audit.findings) {
      const clause = contract.clauses.find((one) => one.id === finding.clause)!;
      expect(clause.title).not.toBe("");
      expect(clause.paragraphs.filter((paragraph) => paragraph.includes(finding.excerpt))).toHaveLength(1);
      // A warning without a law behind it would be only an opinion.
      if (finding.risk !== "FAIR") {
        expect(finding.basis.length).toBeGreaterThan(0);
        expect(finding.ask?.message).toBeTruthy();
        expect(`${finding.ask?.message}${finding.ask?.revision}`).not.toMatch(/[{}]/);
      } else expect(finding.ask).toBeNull();
      for (const basis of finding.basis) expect(LAWS[basis.law]).toBeDefined();
    }
  });
  it("scores them as lopsided or worth negotiating", () => {
    expect(SAMPLES.map(({ audit }) => [score(audit.findings), bandOf(score(audit.findings))])).toEqual([[47, "LOPSIDED"], [55, "NEGOTIATE"], [49, "LOPSIDED"]]);
    expect(tally(SAMPLES[0]!.contract.clauses, SAMPLES[0]!.audit.findings)).toEqual({ HIGH_RISK: 4, CAUTION: 3, FAIR: 4, UNSEEN: 0 });
  });
});
describe("score", () => {
  it("cannot be bought back with harmless clauses", () => {
    const fair = Array.from({ length: 40 }, (_, index) => ({ clause: `c${index}`, risk: "FAIR" as const }));
    expect(score(fair)).toBe(100);
    expect(score([...fair, { clause: "x", risk: "HIGH_RISK" }])).toBe(86);
    // Two problems in one clause count once, with the graver one.
    expect(score([{ clause: "x", risk: "CAUTION" }, { clause: "x", risk: "HIGH_RISK" }])).toBe(86);
    expect(score([])).toBe(100);
  });
});
describe("law links", () => {
  it("open the article where such a page exists and the law elsewhere", () => {
    expect(linkOf({ law: "UU27", article: "Pasal 80 ayat (2)", says: "" })).toBe("https://regulasikerja.com/teks/uu-27-2026/#pasal-80");
    expect(linkOf({ law: "UU28", article: "Pasal 36", says: "" })).toContain("peraturan.bpk.go.id");
  });
});
