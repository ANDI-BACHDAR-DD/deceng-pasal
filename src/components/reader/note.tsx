import { ArrowUpRight } from "lucide-react";
import type { Clause, Finding } from "@/lib/contract/types";
import { LAWS, linkOf } from "@/lib/law/sources";
import { Proposal } from "./proposal";
import { RiskTag } from "./risk";

/** What stands beside a clause: the verdict, what it means for the reader, where the law says so, and what to write to the other side. */
export function Note({ clause, finding }: { clause: Clause; finding: Finding }) {
  return (
    <aside aria-label={`Catatan: ${finding.headline}`}>
      <RiskTag risk={finding.risk} />
      <p className="mt-1.5 text-base leading-snug font-bold tracking-[-0.01em] text-pretty">{finding.headline}</p>
      <p className="mt-1.5 text-body text-pretty text-muted">{finding.plain}</p>
      {finding.basis.length > 0 ? (
        <ul className="mt-3 space-y-2 text-note text-muted">
          {finding.basis.map((basis) => (
            <li key={`${basis.law}${basis.article}`}>
              <a href={linkOf(basis)} title={LAWS[basis.law].full} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-gold-ink underline decoration-gold/40 underline-offset-[3px] hover:decoration-gold">{LAWS[basis.law].short} {basis.article}<ArrowUpRight className="size-3.5" aria-hidden="true" /></a>
              <span className="block">{basis.says}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <Proposal clause={clause} finding={finding} />
    </aside>
  );
}
