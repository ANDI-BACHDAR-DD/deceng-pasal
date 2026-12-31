import { describe, expect, it } from "vitest";
import { compensation, REASONS, reasonOf, serviceMonths, severance, severanceMonths, tenureBetween, type Tenure } from "@/lib/labour/rights";

const tenure = (years: number, months = 0, days = 0): Tenure => ({ years, months, days });
const permanent = (id: string, time: Tenure, more: object = {}) => severance({ wage: 6_000_000, tenure: time, reason: reasonOf(id), leave: 0, workdays: 5, travel: 0, parting: 0, ...more });

describe("compensation at the end of a fixed-term contract", () => {
  it.each([[tenure(1), 6_500_000], [tenure(0, 6), 3_250_000], [tenure(2), 13_000_000], [tenure(0, 1), 541_667], [tenure(0, 7, 15), 4_062_500]])("%o", (time, amount) => expect(compensation({ wage: 6_500_000, tenure: time }).total).toBe(amount));
  it("is not owed for less than a month", () => {
    expect(compensation({ wage: 6_500_000, tenure: tenure(0, 0, 29) })).toMatchObject({ total: 0, lines: [] });
    expect(compensation({ wage: 6_500_000, tenure: tenure(0, 0, 30) }).total).toBe(541_667);
  });
  it("wonders about a contract that is longer than the law allows", () => expect(compensation({ wage: 1, tenure: tenure(5, 1) }).notes[0]).toContain("melebihi batas"));
});

describe("the tables of article 232", () => {
  it("severance", () => expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 30].map(severanceMonths)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9]));
  it("long service", () => expect([0, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20, 21, 23, 24, 40].map(serviceMonths)).toEqual([0, 0, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 10, 10]));
});

describe("the end of a permanent employment", () => {
  it.each([
    ["loss", tenure(5, 6), 6 * 6_000_000 + 2 * 6_000_000],
    ["closed", tenure(5, 6), 6 * 6_000_000 + 2 * 1.5 * 6_000_000],
    ["employer-fault", tenure(10), 9 * 2 * 6_000_000 + 4 * 6_000_000],
    ["pension", tenure(25), 9 * 2 * 6_000_000 + 10 * 6_000_000],
    ["illness", tenure(3), 4 * 2 * 6_000_000 + 2 * 2 * 6_000_000],
    ["detained", tenure(3), 2 * 6_000_000],
    ["resigned", tenure(10), 6_000_000],
  ])("%s", (id, time, total) => expect(permanent(id, time).total).toBe(total));
  it("changes with the day on which a year is full", () => {
    expect(permanent("loss", tenure(2, 11, 29)).lines).toHaveLength(1);
    expect(permanent("loss", tenure(2, 12)).lines.map((line) => line.amount)).toEqual([24_000_000, 12_000_000]);
  });
  it("adds leave and the way home, and separation pay above the minimum", () => {
    expect(permanent("resigned", tenure(1), { leave: 7, travel: 500_000 }).lines.map((line) => line.amount)).toEqual([6_000_000, 2_000_000, 500_000]);
    expect(permanent("resigned", tenure(1), { leave: 5, workdays: 6, parting: 9_000_000 }).lines.map((line) => line.amount)).toEqual([9_000_000, 1_200_000]);
    expect(permanent("resigned", tenure(1), { parting: 1_000_000 }).total).toBe(6_000_000);
  });
  it("knows only reasons with an article, and pays either severance or separation pay", () => {
    for (const reason of REASONS) {
      expect(Number(reason.article)).toBeGreaterThanOrEqual(236);
      expect(reason.parting && reason.severance + reason.service > 0).toBe(false);
      expect(reason.parting || reason.severance + reason.service > 0).toBe(true);
    }
  });
});

describe("tenure from two days", () => {
  it.each([
    ["2027-01-04", "2028-01-03", tenure(1)],
    ["2027-01-31", "2027-02-27", tenure(0, 1)],
    ["2024-02-29", "2025-02-27", tenure(1)],
    ["2020-03-15", "2027-01-01", tenure(6, 9, 18)],
    ["2027-01-01", "2027-01-01", tenure(0, 0, 1)],
  ])("%s to %s", (first, last, expected) => expect(tenureBetween(first, last)).toEqual(expected));
  it("refuses days in the wrong order or without sense", () => {
    expect(tenureBetween("2027-01-05", "2027-01-03")).toBeNull();
    expect(tenureBetween("", "2027-01-03")).toBeNull();
    expect(tenureBetween("2027-02-30", "2027-03-03")).toBeNull();
  });
});
