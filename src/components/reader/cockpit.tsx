"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { bandOf, score, tally } from "@/lib/contract/score";
import { RISKS, type Audit, type Risk } from "@/lib/contract/types";
import { cn } from "@/lib/utils";
import { Gauge } from "./gauge";
import { BANDS, LOOKS } from "./risk";

/** The verdict on the whole contract. The three counts are switches: they show only the clauses of their kind. */
export function Cockpit({ audit, only, onOnly }: { audit: Audit; only: Risk | null; onOnly: (risk: Risk | null) => void }) {
  const [help, setHelp] = useState(false);
  const points = score(audit.findings);
  const counts = tally(audit.findings);
  const band = BANDS[bandOf(points)];
  return (
    <section aria-label="Skor keadilan" className="glass grid items-center gap-x-9 gap-y-6 rounded-3xl p-5 sm:p-6 md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)_16.5rem]">
      <Gauge points={points} className="mx-auto w-full max-w-[15rem]" />
      <div>
        <h2 className={cn("font-serif text-[2rem] leading-none font-medium tracking-[-0.025em]", band.ink)}>{band.name}</h2>
        <p className="mt-3 max-w-[58ch] text-body text-pretty">{audit.summary}</p>
        <Button variant="ghost" size="sm" className="mt-2 -ml-3" onClick={() => setHelp(true)}><Info />Cara skor dihitung</Button>
      </div>
      <ul className="grid gap-2 sm:max-md:grid-cols-3 md:col-span-2 md:grid-cols-3 lg:col-span-1 lg:grid-cols-1">
        {RISKS.map((risk) => {
          const { name, icon: Icon, ink } = LOOKS[risk];
          const active = only === risk;
          return (
            <li key={risk}>
              <button type="button" aria-pressed={active} disabled={counts[risk] === 0} onClick={() => onOnly(active ? null : risk)} className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-xl border px-3.5 text-left text-note font-semibold transition-colors hover:bg-raised-2 disabled:opacity-50", active ? "border-ink bg-raised-2" : "bg-raised")}>
                <Icon className={cn("size-[1.125rem] shrink-0", ink)} strokeWidth={2.3} aria-hidden="true" />
                {name}
                <span className="ml-auto font-mono text-lg font-semibold tabular-nums">{counts[risk]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Panel open={help} onOpenChange={setHelp} title="Cara skor dihitung" description="Rumusnya tetap, jadi kontrak yang sama selalu mendapat skor yang sama.">
        <div className="mt-2 space-y-4 text-body">
          <p>Setiap kontrak mulai dari 100. Setiap pasal yang berisiko tinggi mengambil 14% dari sisanya, dan setiap pasal yang perlu ditanyakan mengambil 5%.</p>
          <p>Untuk kontrak ini: <span className="font-mono text-note whitespace-nowrap">100 × 0,86<sup>{counts.HIGH_RISK}</sup> × 0,95<sup>{counts.CAUTION}</sup> = {points}</span></p>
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
