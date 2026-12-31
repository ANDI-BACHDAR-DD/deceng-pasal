"use client";

import { Check, ChevronDown, Copy, MessageCircleMore } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCopy } from "@/hooks/use-copy";
import { letterFor } from "@/lib/audit/message";
import type { Clause, Finding } from "@/lib/contract/types";
import { cn } from "@/lib/utils";

export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const { state, copy } = useCopy();
  return (
    <Button variant="indigo" size="sm" className={className} onClick={() => void copy(text)}>
      {state === "COPIED" ? <Check /> : <Copy />}
      <span aria-live="polite">{state === "COPIED" ? "Tersalin" : state === "FAILED" ? "Gagal, salin manual" : label}</span>
    </Button>
  );
}

/** What to write to the other side about one clause: a polite message, and the wording to propose. */
export function Proposal({ clause, finding }: { clause: Pick<Clause, "label" | "title">; finding: Finding }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!finding.ask) return null;
  return (
    <div className="mt-4 rounded-2xl border border-indigo/35 bg-indigo/8">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2 rounded-2xl px-3.5 text-left text-note font-bold text-indigo-ink">
        <MessageCircleMore className="size-4 shrink-0" strokeWidth={2.1} aria-hidden="true" />Kalimat negosiasi<ChevronDown className={cn("ml-auto size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
      </button>
      <div id={id} hidden={!open} className="px-3.5 pb-3.5">
        <p className="text-body text-pretty">{finding.ask.message}</p>
        <p className="mt-3 text-note font-semibold text-muted">Usulan bunyi pasal</p>
        <p className="mt-1 font-serif text-[1.0625rem] leading-normal text-script">{finding.ask.revision}</p>
        <CopyButton text={letterFor(clause, finding)} label="Salin Kalimat Negosiasi" className="mt-3.5 w-full" />
      </div>
    </div>
  );
}
