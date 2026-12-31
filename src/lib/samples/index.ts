import { segment } from "@/lib/contract/segment";
import type { Audit, Contract } from "@/lib/contract/types";
import { freelanceAudit, freelanceText } from "./freelance";
import { pkwtAudit, pkwtText } from "./pkwt";
import { sewaAudit, sewaText } from "./sewa";

export type Sample = { slug: string; name: string; hook: string; you: string; contract: Contract; audit: Audit };

/** The sample contracts go through the same splitter as an uploaded file. */
export const SAMPLES: readonly Sample[] = [
  { slug: "pkwt-startup", name: "Kontrak kerja PKWT startup", hook: "Penalti mundur Rp25 juta dan ijazah ditahan", you: "Karyawan", contract: segment(pkwtText), audit: pkwtAudit },
  { slug: "sewa-ruko-kos", name: "Sewa ruko dan kos tahunan", hook: "Deposit tanpa batas waktu pengembalian", you: "Penyewa", contract: segment(sewaText), audit: sewaAudit },
  { slug: "jasa-freelance", name: "Jasa freelance web developer", hook: "Revisi tanpa batas, dibayar tanpa termin", you: "Pengembang", contract: segment(freelanceText), audit: freelanceAudit },
];
export const sampleOf = (slug: string | undefined): Sample | undefined => SAMPLES.find((sample) => sample.slug === slug);
