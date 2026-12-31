import { contextOf } from "@/lib/audit/context";
import { askOf } from "@/lib/audit/rules";
import { segment } from "@/lib/contract/segment";
import type { Audit, Contract } from "@/lib/contract/types";
import { freelanceAudit, freelanceText } from "./freelance";
import { pkwtAudit, pkwtText } from "./pkwt";
import { sewaAudit, sewaText } from "./sewa";

export type Sample = { slug: string; name: string; hook: string; you: string; contract: Contract; audit: Audit };

/** The sample contracts go through the same splitter as an uploaded file. Their notes were written by hand, and `asks` names the rule whose proposal answers each risky clause. */
function sample(about: Omit<Sample, "contract" | "audit">, text: string, audit: Audit, asks: Record<string, string>): Sample {
  const contract = segment(text);
  const { roles } = contextOf(contract);
  return { ...about, contract, audit: { ...audit, findings: audit.findings.map((finding) => ({ ...finding, ask: asks[finding.clause] ? askOf(asks[finding.clause]!, roles) : null })) } };
}

export const SAMPLES: readonly Sample[] = [
  sample({ slug: "pkwt-startup", name: "Kontrak kerja PKWT startup", hook: "Penalti mundur Rp25 juta dan ijazah ditahan", you: "Karyawan" }, pkwtText, pkwtAudit, { c2: "transfer-at-will", c3: "probation-in-fixed-term", c5: "overtime-unpaid", c6: "documents-held", c7: "resignation-penalty", c8: "compensation-optional", c10: "non-compete" }),
  sample({ slug: "sewa-ruko-kos", name: "Sewa ruko dan kos tahunan", hook: "Deposit tanpa batas waktu pengembalian", you: "Penyewa" }, sewaText, sewaAudit, { c4: "deposit-no-deadline", c5: "rent-raise-at-will", c6: "all-repairs", c7: "entry-at-will", c8: "rent-not-refunded", c9: "sale-ends-rent" }),
  sample({ slug: "jasa-freelance", name: "Jasa freelance web developer", hook: "Revisi tanpa batas, dibayar tanpa termin", you: "Pengembang" }, freelanceText, freelanceAudit, { c3: "paid-when-satisfied", c4: "unlimited-revisions", c5: "penalty-uncapped", c6: "rights-before-payment", c7: "cancel-without-pay", c9: "liability-unlimited" }),
];
export const sampleOf = (slug: string | undefined): Sample | undefined => SAMPLES.find((one) => one.slug === slug);
