"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Audit, Contract, Finding, Risk } from "@/lib/contract/types";
import { cn } from "@/lib/utils";
import { Cockpit } from "./cockpit";
import { Note } from "./note";
import { LOOKS, RiskTag } from "./risk";
import { Script } from "./script";
import { Strip } from "./strip";

/** Which clause is under the eyes: the one that crosses a line in the upper third of the window. */
function useHere(clauses: Contract["clauses"]): string | null {
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => {
    const seen = new Set<string>();
    const watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) seen.add(entry.target.id); else seen.delete(entry.target.id);
      setHere(clauses.find((clause) => seen.has(clause.id))?.id ?? null);
    }, { rootMargin: "-22% 0px -77% 0px" });
    for (const { id } of clauses) {
      const element = document.getElementById(id);
      if (element) watcher.observe(element);
    }
    return () => watcher.disconnect();
  }, [clauses]);
  return here;
}

/** A row is a stretch of the sheet with its note beside it. The stretches touch, so together they read as one long page. */
function Row({ id, risk, note, className, children }: { id?: string; risk?: Risk | undefined; note?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-36 max-lg:bg-paper lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_25rem] xl:gap-10">
      <div className={cn("relative bg-paper px-5 py-6 sm:px-10 lg:px-14 lg:py-7", className)}>
        {risk ? <span aria-hidden="true" className={cn("absolute inset-y-2 left-0 w-1.5 rounded-r-full", LOOKS[risk].fill)} /> : null}
        <div className="mx-auto max-w-[42rem]">{children}</div>
      </div>
      {note ? <div className="max-lg:px-3 max-lg:pb-3 sm:max-lg:px-8 lg:py-7"><div className="max-lg:rounded-2xl max-lg:bg-raised max-lg:p-4">{note}</div></div> : null}
    </section>
  );
}

export function Reader({ contract, audit, name, children }: { contract: Contract; audit: Audit | null; name: string; children: ReactNode }) {
  const [only, setOnly] = useState<Risk | null>(null);
  const findings = useMemo(() => new Map<string, Finding>(audit?.findings.map((finding) => [finding.clause, finding])), [audit]);
  const here = useHere(contract.clauses);
  const rest = contract.rest.length > 0;
  return (
    <article className="pt-5 lg:pt-8">
      <Link href="/" data-screen className="-ml-2 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-note font-semibold text-muted hover:text-ink"><ArrowLeft className="size-4" aria-hidden="true" />Pilih kontrak lain</Link>
      <h1 className="mt-2 max-w-[24ch] font-serif text-[2.25rem] leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl">{contract.title || name}</h1>
      <div className="mt-3 max-w-[70ch] text-body text-muted">{children}</div>
      {audit ? <div className="mt-6"><Cockpit audit={audit} only={only} onOnly={setOnly} /></div> : null}
      <div className="mt-4"><Strip clauses={contract.clauses} findings={findings} here={here} only={only} onUnfold={() => setOnly(null)} />
        <div className={cn("mt-4 rounded-md max-lg:shadow-sheet", !audit && "mx-auto max-w-[54rem] lg:[&_section]:grid-cols-1")}>
          {contract.opening.length > 0 && !only ? <Row className="rounded-t-md pt-9 lg:pt-12"><Script paragraphs={contract.opening} className="text-[1.0625rem]" /></Row> : null}
          {contract.clauses.map((clause) => {
            const finding = findings.get(clause.id);
            const folded = only !== null && finding?.risk !== only;
            return (
              <Row key={clause.id} id={clause.id} risk={finding?.risk} className={folded ? "py-3 lg:py-3" : ""} note={finding && !folded ? <Note finding={finding} /> : null}>
                <h2 tabIndex={-1} className={cn("font-serif tracking-[-0.015em] outline-none", folded ? "text-base text-faint" : "text-[1.4375rem] leading-tight font-semibold text-script")}>
                  <span className={cn("font-medium", !folded && "text-faint")}>{clause.label}{clause.title ? <span className="sr-only">: </span> : null}</span>{clause.title ? <> <span className="ml-1.5">{clause.title}</span></> : null}
                </h2>
                {folded ? null : <Script paragraphs={clause.paragraphs} finding={finding} className="mt-3" />}
              </Row>
            );
          })}
          {!only && (contract.closing.length > 0 || rest) ? (
            <Row className="rounded-b-md pb-12">
              <Script paragraphs={contract.closing} className="text-[1.0625rem]" />
              {rest ? <details className="mt-8 border-t pt-5"><summary className="cursor-pointer text-body font-semibold">Versi bahasa kedua</summary><Script paragraphs={contract.rest} className="mt-4 text-[1.0625rem]" /></details> : null}
            </Row>
          ) : null}
        </div>
      </div>
      {only ? <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-body text-muted"><RiskTag risk={only} /> Hanya pasal jenis ini yang dibuka. <button type="button" onClick={() => setOnly(null)} className="min-h-9 font-semibold text-gold-ink underline underline-offset-4">Tampilkan semua pasal</button></p> : null}
    </article>
  );
}
