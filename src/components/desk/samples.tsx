import Link from "next/link";
import { BANDS, LOOKS } from "@/components/reader/risk";
import { bandOf, score, tally } from "@/lib/contract/score";
import { SAMPLES } from "@/lib/samples";
import { cn } from "@/lib/utils";

/** The three samples as sheets on the desk. Each strip is the real map of that contract. */
export function Samples() {
  return (
    <section aria-labelledby="samples" className="mt-16 lg:mt-24">
      <h2 id="samples" className="font-serif text-[2rem] leading-tight font-medium tracking-[-0.025em]">Coba dengan kontrak contoh</h2>
      <p className="mt-1.5 text-body text-pretty text-muted">Tiga kontrak rekaan dengan jebakan yang sering muncul, lengkap dengan penilaian dan dasar hukumnya.</p>
      <ul className="mt-7 grid gap-5 md:grid-cols-3">
        {SAMPLES.map(({ slug, name, hook, contract, audit }) => {
          const points = score(audit.findings);
          const counts = tally(contract.clauses, audit.findings);
          return (
            <li key={slug}>
              <Link href={`/?contoh=${slug}`} data-theme="light" className="group flex h-full flex-col rounded-md bg-paper p-6 text-ink shadow-sheet transition-transform duration-300 ease-out hover:-translate-y-1.5 focus-visible:-translate-y-1.5">
                <span className="flex items-start justify-between gap-4">
                  <span className="font-serif text-2xl leading-[1.12] font-semibold tracking-[-0.02em] text-balance">{name}</span>
                  <span className="shrink-0 font-mono text-[1.75rem] leading-none font-semibold tracking-[-0.06em] tabular-nums"><span className="sr-only">Skor </span>{points}</span>
                </span>
                <span className="mt-2.5 mb-6 text-body text-muted">{hook}</span>
                <span aria-hidden="true" className="mt-auto flex h-3 gap-[3px]">
                  {contract.clauses.map((clause, index) => <span key={clause.id} className={cn("rounded-[2px]", LOOKS[audit.findings[index]!.risk].fill)} style={{ flex: `${clause.paragraphs.join("").length} 1 0` }} />)}
                </span>
                <span className="mt-3 text-note text-muted"><strong className={cn("font-bold", BANDS[bandOf(points)].ink)}>{BANDS[bandOf(points)].name}</strong>, {counts.HIGH_RISK} pasal berisiko tinggi</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
