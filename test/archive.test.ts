import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { exampleValues, TEMPLATES } from "@/lib/agreement/templates";
import { contextOf, rolesOf } from "@/lib/audit/context";
import { auditOffline } from "@/lib/audit/offline";
import { draftOf, reportOf, storedDraft, storedReport, type Draft, type Report } from "@/lib/cloud/records";
import { segment } from "@/lib/contract/segment";
import { as, OTHER, postgres, USER } from "./pg";

const TEXT = `PERJANJIAN KERJA WAKTU TERTENTU

Nama : Siti Rahmawati
NIK : 3404012345678901

Pasal 1
Jaminan
Pihak Kedua, Siti Rahmawati, menyerahkan ijazah asli kepada perusahaan sebagai jaminan selama masa kontrak.

Pasal 2
Penalti
Jika Pihak Kedua (Siti Rahmawati) mengundurkan diri sebelum masa kontrak berakhir, Pihak Kedua wajib membayar penalti sebesar Rp25.000.000 ke rekening 1234567890123.

Pasal 3
Waktu kerja
Waktu kerja 8 jam sehari dan 40 jam seminggu.`;
const contract = segment(TEXT);
const report = reportOf(contract, auditOffline(contract, contextOf(contract, "EMPLOYMENT")), "EMPLOYMENT", rolesOf(contract, "EMPLOYMENT").weak);
const loan = TEMPLATES[2]!;
const draft = draftOf(loan.id, exampleValues(loan));

const REPORT = "insert into public.deceng_pasal_contract_audits (title, kind, side, source, score, summary, clauses, findings) values ($1, $2, $3, $4, $5, $6, $7, $8)";
const DRAFT = "insert into public.deceng_pasal_generated_agreements (template, title, content) values ($1, $2, $3)";
const row = (one: Report) => [one.title, one.kind, one.side, one.source, one.score, one.summary, one.clauses, JSON.stringify(one.findings)];
const line = (one: Draft) => [one.template, one.title, JSON.stringify(one.content)];

describe("what leaves the device", () => {
  it("holds findings, but no names, no numbers and no whole contract", () => {
    expect(report.findings.length).toBeGreaterThanOrEqual(2);
    const all = JSON.stringify(report);
    expect(all).not.toMatch(/Siti|Rahmawati|3404012345678901|1234567890123/);
    expect(all).not.toContain("40 jam seminggu");
    expect(report.findings.some((finding) => finding.excerpt !== "")).toBe(true);
  });
  it("has no score when the rules found nothing", () => {
    const calm = segment("PERJANJIAN\n\nPasal 1\nIsi\nPara pihak bekerja sama dengan baik.\n\nPasal 2\nWaktu\nBerlaku satu tahun.");
    expect(reportOf(calm, auditOffline(calm, contextOf(calm, "OTHER")), "OTHER", "Pihak Kedua").score).toBeNull();
  });
  it.each(TEMPLATES.map((template) => [template.id, template] as const))("%s: a draft leaves the ID numbers behind", (id, template) => {
    const { content, title } = draftOf(id, exampleValues(template));
    expect(JSON.stringify(content)).not.toMatch(/000000000000000[12]/);
    expect(title).toBe("Maya Contohsari dan Bagas Contohwan");
    expect(draftOf(id, {}).title).toBe(template.name);
  });
});

describe("database", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = await postgres();
    for (const user of [USER, OTHER]) await as(pg, user, "insert into public.deceng_pasal_profiles (id, email) values ($1, $2)", [user, `${user}@example.com`]);
    await as(pg, USER, REPORT, row(report));
    for (const template of TEMPLATES) await as(pg, USER, DRAFT, line(draftOf(template.id, exampleValues(template))));
  });

  it("gives back what the app can read", async () => {
    const [saved] = await as(pg, USER, "select *, created_at::text from public.deceng_pasal_contract_audits");
    expect(storedReport.parse(saved)).toMatchObject(report);
    const drafts = await as(pg, USER, "select *, created_at::text from public.deceng_pasal_generated_agreements where template = 'pinjaman'");
    expect(storedDraft.parse(drafts[0])).toMatchObject(draft);
  });
  it.each(["profiles", "contract_audits", "generated_agreements"])("%s: nobody else sees or removes a row", async (table) => {
    const mine = table === "profiles" ? "id = $1" : "id is not null and $1 <> ''";
    for (const place of [`public.deceng_pasal_${table}`, `deceng_pasal.${table}`]) {
      expect((await as(pg, OTHER, `select id from ${place} where ${mine}`, [USER])).length).toBe(0);
      expect((await as(pg, OTHER, `delete from ${place} where ${mine} returning id`, [USER])).length).toBe(0);
      await expect(as(pg, null, `select id from ${place}`)).rejects.toThrow(/permission denied/);
      await expect(as(pg, null, `delete from ${place}`)).rejects.toThrow(/permission denied/);
    }
    expect((await as(pg, USER, `select id from public.deceng_pasal_${table}`)).length).toBeGreaterThan(0);
  });
  it("nobody writes for somebody else, or changes what is there", async () => {
    await expect(as(pg, OTHER, "insert into deceng_pasal.generated_agreements (owner_id, template, title, content) values ($1, 'nda', 'x', '{}')", [USER])).rejects.toThrow(/permission denied|row-level security/);
    await expect(as(pg, OTHER, "insert into public.deceng_pasal_profiles (id, email) values ('00000000-0000-4000-8000-000000000003', 'a@b.c')")).rejects.toThrow(/row-level security/);
    await expect(as(pg, USER, "update public.deceng_pasal_contract_audits set score = 100")).rejects.toThrow(/permission denied/);
    await expect(as(pg, null, DRAFT, line(draft))).rejects.toThrow(/permission denied/);
  });
  it("refuses ID numbers, odd values and endless rows", async () => {
    await expect(as(pg, USER, DRAFT, ["nda", "x", JSON.stringify({ firstId: "1" })])).rejects.toThrow(/check constraint/);
    await expect(as(pg, USER, DRAFT, ["other", "x", "{}"])).rejects.toThrow(/check constraint/);
    await expect(as(pg, USER, DRAFT, ["nda", "x", JSON.stringify({ work: "x".repeat(70_000) })])).rejects.toThrow(/check constraint/);
    await expect(as(pg, USER, REPORT, row({ ...report, score: 101 }))).rejects.toThrow(/check constraint/);
  });
  it("stops at two hundred, and empties with the profile", async () => {
    await expect((async () => {
      for (let count = 0; count < 201; count += 1) await as(pg, OTHER, DRAFT, ["nda", "x", "{}"]);
    })()).rejects.toThrow(/archive is full/);
    await as(pg, OTHER, "delete from public.deceng_pasal_profiles where id = $1", [OTHER]);
    expect((await pg.query("select count(*)::int as n from deceng_pasal.generated_agreements")).rows).toEqual([{ n: TEMPLATES.length }]);
  });
});
