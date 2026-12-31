import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LOOKS, RiskTag } from "@/components/reader/risk";
import { score } from "@/lib/contract/score";
import { SAMPLES } from "@/lib/samples";
import { Gauge } from "@/components/reader/gauge";
import { cn } from "@/lib/utils";

const sample = SAMPLES[0]!;
const shown = ["c6", "c5", "c9"].map((id) => ({ clause: sample.contract.clauses.find((one) => one.id === id)!, finding: sample.audit.findings.find((one) => one.clause === id)! }));

/** A piece of a real sample: what the reader does, instead of a description of it. Always on ivory paper, which is what it shows. */
export function Specimen() {
  return (
    <div className="relative self-start max-lg:hidden" data-theme="light">
      <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 rotate-[1.6deg] rounded-md bg-[#d9cdb2] opacity-80" />
      <div className="relative rounded-md bg-paper px-8 pt-7 pb-6 text-ink shadow-[0_40px_80px_-30px_rgb(0_0_0/0.75)]">
        <div className="flex items-end justify-between gap-6 border-b pb-5">
          <p className="max-w-[12ch] font-serif text-2xl leading-[1.08] font-semibold tracking-[-0.02em]">{sample.contract.title}</p>
          <Gauge points={score(sample.audit.findings)} still className="w-32 shrink-0" />
        </div>
        {shown.map(({ clause, finding }) => {
          const paragraph = clause.paragraphs.find((one) => one.includes(finding.excerpt))!;
          const at = paragraph.indexOf(finding.excerpt);
          return (
            <div key={clause.id} className="relative border-b py-4 last-of-type:border-b-0">
              <span aria-hidden="true" className={cn("absolute inset-y-4 -left-8 w-1.5 rounded-r-full", LOOKS[finding.risk].fill)} />
              <p className="line-clamp-4 font-serif text-base leading-normal text-script">{paragraph.slice(0, at).replace(/^\(\d\)\s/, "")}<mark className={cn("marked", LOOKS[finding.risk].mark)}>{finding.excerpt}</mark>{paragraph.slice(at + finding.excerpt.length)}</p>
              <p className="mt-2 flex flex-wrap items-center gap-x-2.5 text-note"><RiskTag risk={finding.risk} /><span className="font-semibold">{finding.headline}</span></p>
            </div>
          );
        })}
        <Link href={`/?contoh=${sample.slug}`} className="mt-1 inline-flex min-h-10 items-center gap-1.5 text-note font-bold text-gold-ink underline underline-offset-4">Baca kontrak contoh ini<ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
    </div>
  );
}
