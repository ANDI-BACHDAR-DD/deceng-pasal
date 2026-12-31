"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { RULES } from "@/lib/audit/rules";
import { bandOf, score, tally } from "@/lib/contract/score";
import type { Audit, Clause, Verdict } from "@/lib/contract/types";
import { cn } from "@/lib/utils";
import { Gauge } from "./gauge";
import { Letter } from "./letter";
import { BANDS, LOOKS } from "./risk";

/** The verdict on the whole contract. The counts are switches: they show only the clauses of their kind. */
export function Cockpit({ clauses, audit, only, onOnly }: { clauses: readonly Clause[]; audit: Audit; only: Verdict | null; onOnly: (verdict: Verdict | null) => void }) {
  const [help, setHelp] = useState(false);
  const counts = tally(clauses, audit.findings);
  // The fixed rules know only common traps. When they find none, a score of 100 would promise more than they can keep.
  const points = audit.source === "RULES" && audit.findings.length === 0 ? null : score(audit.findings);
  const band = points === null ? null : BANDS[bandOf(points)];
  const shown = (["HIGH_RISK", "CAUTION", "FAIR", "UNSEEN"] as const).filter((verdict) => (verdict === "FAIR" ? audit.source !== "RULES" : verdict !== "UNSEEN" || counts.UNSEEN > 0));
  return (
    <section aria-label="Skor keadilan" className="glass grid items-center gap-x-9 gap-y-6 rounded-3xl p-5 sm:p-6 md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)_16.5rem]">
      <Gauge key={audit.source} points={points} className="mx-auto w-full max-w-[15rem]" />
      <div>
        <h2 className={cn("font-serif text-[2rem] leading-none font-medium tracking-[-0.025em]", band?.ink)}>{band?.name ?? "Belum ada temuan"}</h2>
        <p className="mt-3 max-w-[58ch] text-body text-pretty">{audit.summary}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2">
          <Letter clauses={clauses} findings={audit.findings} />
          <Button variant="ghost" size="sm" onClick={() => setHelp(true)}><Info />Cara skor dihitung</Button>
        </div>
      </div>
      <ul className="grid gap-2 sm:max-md:grid-cols-3 md:col-span-2 md:grid-cols-3 lg:col-span-1 lg:grid-cols-1">
        {shown.map((verdict) => {
          const { name, icon: Icon, ink } = LOOKS[verdict];
          const active = only === verdict;
          return (
            <li key={verdict}>
              <button type="button" aria-pressed={active} disabled={counts[verdict] === 0} onClick={() => onOnly(active ? null : verdict)} className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-xl border px-3.5 text-left text-note font-semibold transition-colors hover:bg-raised-2 disabled:opacity-50", active ? "border-ink bg-raised-2" : "bg-raised")}>
                <Icon className={cn("size-[1.125rem] shrink-0", ink)} strokeWidth={2.3} aria-hidden="true" />
                {name}
                <span className="ml-auto font-mono text-lg font-semibold tabular-nums">{counts[verdict]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Panel open={help} onOpenChange={setHelp} title="Cara skor dihitung" description="Rumusnya tetap. Penilaian pasalnya bisa datang dari pola tetap atau dari AI.">
        <div className="mt-2 space-y-4 text-body">
          <p>Setiap kontrak mulai dari 100. Setiap pasal yang berisiko tinggi mengambil 14% dari sisanya, dan setiap pasal yang perlu ditanyakan mengambil 5%.</p>
          {points === null ? <p>Untuk kontrak ini tidak ada pola yang cocok dari {RULES.length} pola yang diperiksa. Skornya dikosongkan, karena tidak menemukan apa-apa belum berarti aman.</p> : <p>Untuk kontrak ini: <span className="font-mono text-note whitespace-nowrap">100 × 0,86<sup>{counts.HIGH_RISK}</sup> × 0,95<sup>{counts.CAUTION}</sup> = {points}</span></p>}
          <p>Pasal yang wajar tidak menambah skor, supaya satu jebakan tidak tertutup oleh banyak pasal yang aman.</p>
          <dl className="divide-y border-y text-note">
            {([["0 sampai 49", "LOPSIDED"], ["50 sampai 79", "NEGOTIATE"], ["80 sampai 100", "BALANCED"]] as const).map(([range, key]) => (
              <div key={key} className="flex items-baseline justify-between gap-4 py-2.5"><dt className="font-mono">{range}</dt><dd className={cn("font-semibold", BANDS[key].ink)}>{BANDS[key].name}</dd></div>
            ))}
          </dl>
          <p className="text-muted">Bobot dan batasnya dipilih oleh pembuat aplikasi. Skor membantu Anda memilih mana yang dibaca lebih dulu dan tidak menentukan sah atau tidaknya kontrak.</p>
        </div>
      </Panel>
    </section>
  );
}
