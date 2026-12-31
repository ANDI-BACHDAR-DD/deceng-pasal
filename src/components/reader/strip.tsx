"use client";

import { ChevronDown } from "lucide-react";
import { useMemo } from "react";
import { flushSync } from "react-dom";
import type { Clause, Risk, Verdict } from "@/lib/contract/types";
import { cn } from "@/lib/utils";
import { LOOKS } from "./risk";

function goTo(id: string): void {
  const clause = document.getElementById(id);
  clause?.scrollIntoView({ block: "start" });
  clause?.querySelector<HTMLElement>("h2, h3")?.focus({ preventScroll: true });
}

/** The whole contract as one line. Each clause takes as much of it as it takes of the text, in the colour of its verdict. */
export function Strip({ clauses, verdicts, here, only, onUnfold }: { clauses: readonly Clause[]; verdicts: ReadonlyMap<string, Risk>; here: string | null; only: Verdict | null; onUnfold: () => void }) {
  const lengths = useMemo(() => clauses.map((clause) => clause.paragraphs.join(" ").length + clause.title.length), [clauses]);
  const at = clauses.findIndex((clause) => clause.id === here);
  const isIssue = (clause: Clause) => {
    const risk = verdicts.get(clause.id);
    return (risk === "HIGH_RISK" || risk === "CAUTION") && (only === null || only === "FAIR" || only === "UNSEEN" || risk === only);
  };
  function visit(clause: Clause) {
    // A clause that the filter has folded opens first, or the visitor would land on a bare title.
    if (only !== null && (verdicts.get(clause.id) ?? "UNSEEN") !== only) flushSync(onUnfold);
    goTo(clause.id);
  }
  const next = clauses.find((clause, index) => index > at && isIssue(clause)) ?? clauses.find(isIssue);
  const current = clauses[at];
  return (
    <nav aria-label="Peta kontrak" data-screen className="glass glass-thick sticky top-[4.25rem] z-30 flex items-center gap-3 rounded-2xl py-1.5 pr-1.5 pl-3">
      <span className="hidden w-28 shrink-0 truncate text-note font-semibold sm:block" aria-hidden="true">{current?.label ?? "Pembuka"}</span>
      <ol className="flex min-w-0 flex-1 gap-[3px]">
        {clauses.map((clause, index) => {
          const risk = verdicts.get(clause.id);
          const name = `${clause.label}${clause.title ? `, ${clause.title}` : ""}${risk ? `: ${LOOKS[risk].name.toLowerCase()}` : ""}`;
          return (
            <li key={clause.id} className="min-w-[3px]" style={{ flex: `${Math.max(60, lengths[index] ?? 0)} 1 0` }}>
              <button type="button" onClick={() => visit(clause)} aria-label={name} title={name} aria-current={clause.id === here ? "true" : undefined} className="group flex h-10 w-full items-center rounded-sm">
                <span style={{ animationDelay: `${250 + index * 70}ms` }} className={cn("w-full animate-ink rounded-[3px] transition-[height] duration-200", clause.id === here ? "h-6" : "h-2.5 group-hover:h-4", risk ? LOOKS[risk].fill : clause.id === here ? "bg-ink" : "bg-line-strong")} />
              </button>
            </li>
          );
        })}
      </ol>
      {next ? <button type="button" onClick={() => visit(next)} className="flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-raised-2 text-note font-semibold sm:px-3"><span className="max-sm:sr-only">Masalah berikutnya</span><ChevronDown className="size-4" aria-hidden="true" /></button> : null}
    </nav>
  );
}
