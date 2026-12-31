import { RANK, worst } from "@/lib/contract/score";
import type { Audit, Contract, Finding } from "@/lib/contract/types";
import { basisOf } from "@/lib/law/articles";
import type { Context } from "./context";
import { masker } from "./mask";
import { summaryOf } from "./offline";
import { AuditAnswer, LONGEST_CLAUSE, MOST_CLAUSES, MOST_LETTERS, type AuditRequest } from "./shape";

/** At most this many parts of a contract are judged. Beyond it lies a book. */
export const MOST_BATCHES = 5;

/** Everything that will leave the device, cut into requests of a size that the model answers in time. The page shows exactly this on request. */
export function requestsFor(contract: Contract, { kind }: Context, side: string): AuditRequest[] {
  const mask = masker(contract);
  const batches: AuditRequest["clauses"][] = [[]];
  let letters = 0;
  for (const clause of contract.clauses) {
    const text = mask(clause.paragraphs.join(" ")).slice(0, LONGEST_CLAUSE);
    if (batches.at(-1)!.length === MOST_CLAUSES || letters + text.length > MOST_LETTERS) {
      batches.push([]);
      letters = 0;
    }
    batches.at(-1)!.push({ id: clause.id, label: clause.label.slice(0, 40), title: mask(clause.title).slice(0, 200), text });
    letters += text.length;
  }
  return batches.filter((batch) => batch.length > 0).slice(0, MOST_BATCHES).map((clauses) => ({ kind, side: side.slice(0, 60), clauses }));
}

/**
 * Joins the answer of the model with the fixed rules. The rules guard it: what they find and the model calls harmless stays on the page.
 * They are written for the side that usually has to accept the terms, so they keep out when the reader is the other one.
 */
export function combine(contract: Contract, answers: readonly AuditAnswer[], rules: Audit | null): Audit {
  const fromModel: Finding[] = answers.flatMap(({ notes }) => notes).map(({ clause, risk, excerpt, headline, plain, basis, message, revision }) => ({ clause, risk, excerpt, headline, plain, basis: basisOf(basis), ask: message && revision ? { message, revision } : null }));
  const judged = worst(fromModel);
  const guarded = (rules?.findings ?? []).filter((finding) => RANK[finding.risk] < RANK[judged.get(finding.clause) ?? "UNSEEN"]);
  const kept = fromModel.filter((finding) => finding.risk !== "FAIR" || !guarded.some((guard) => guard.clause === finding.clause));
  const order = new Map(contract.clauses.map((clause, index) => [clause.id, index]));
  const findings = [...guarded, ...kept].sort((a, b) => order.get(a.clause)! - order.get(b.clause)! || RANK[a.risk] - RANK[b.risk]);
  const [only] = answers;
  // The model has seen the whole contract only if one request was enough, and its words must not contradict a note of the rules.
  const summary = answers.length === 1 && guarded.length === 0 && only!.summary ? only!.summary : findings.some((finding) => finding.risk !== "FAIR") ? summaryOf(contract.clauses.length, findings) : (only?.summary ?? "");
  return { source: "AI", summary, findings };
}

export class AuditTrouble extends Error {}

export async function auditOnline(contract: Contract, context: Context, side: string, rules: Audit, onDone: (done: number, all: number) => void, signal: AbortSignal): Promise<Audit> {
  const requests = requestsFor(contract, context, side);
  let done = 0;
  onDone(0, requests.length);
  const answers = await Promise.all(
    requests.map(async (request) => {
      const response = await fetch("/api/ai/audit-contract", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(request), signal }).catch((problem: unknown) => {
        if (signal.aborted) throw problem;
        throw new AuditTrouble("Tidak ada koneksi internet. Pemeriksaan cepat di perangkat tetap berlaku.");
      });
      const json: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new AuditTrouble(typeof json === "object" && json !== null && "message" in json && typeof json.message === "string" ? json.message : "Penilai AI tidak menjawab. Coba lagi sebentar lagi.");
      const answer = AuditAnswer.safeParse(json);
      if (!answer.success) throw new AuditTrouble("Jawaban AI tidak bisa dipakai. Coba lagi.");
      done += 1;
      onDone(done, requests.length);
      return answer.data;
    }),
  );
  return combine(contract, answers, side === context.roles.weak ? rules : null);
}
