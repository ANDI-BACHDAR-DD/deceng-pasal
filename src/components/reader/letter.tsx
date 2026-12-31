"use client";

import { MessagesSquare } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { letterForAll } from "@/lib/audit/message";
import type { Clause, Finding } from "@/lib/contract/types";
import { CopyButton } from "./proposal";

/** All proposals as one message that can be changed before it goes out. */
export function Letter({ clauses, findings }: { clauses: readonly Clause[]; findings: readonly Finding[] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const field = useId();
  const count = findings.filter((finding) => finding.ask).length;
  if (count === 0) return null;
  function show() {
    setText(letterForAll(clauses, findings));
    setOpen(true);
  }
  return (
    <>
      <Button variant="indigo" size="sm" onClick={show}><MessagesSquare />Rangkum {count} usulan</Button>
      <Panel open={open} onOpenChange={setOpen} title="Pesan negosiasi" description="Ubah dulu supaya terdengar seperti Anda, lalu kirim lewat WhatsApp atau email.">
        <label htmlFor={field} className="sr-only">Isi pesan</label>
        <textarea id={field} value={text} onChange={(event) => setText(event.target.value)} rows={16} className="mt-2 block min-h-72 w-full resize-y rounded-2xl border border-line-strong bg-canvas/40 px-4 py-3 text-body leading-relaxed" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <CopyButton text={text} label="Salin pesan" className="min-h-11" />
          <Button asChild className="min-h-11"><a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Buka di WhatsApp</a></Button>
        </div>
      </Panel>
    </>
  );
}
