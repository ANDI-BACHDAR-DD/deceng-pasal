"use client";

import { FileText, LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A place for one PDF. */
export function Drop({ label, hint, busy, primary = false, onFile }: { label: string; hint: string; busy: boolean; primary?: boolean; onFile: (file: File) => void }) {
  const [over, setOver] = useState(false);
  const field = useId();
  return (
    <div
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => { event.preventDefault(); setOver(false); const file = event.dataTransfer.files[0]; if (file && !busy) onFile(file); }}
      className={cn("grid min-h-52 flex-1 place-items-center content-center gap-3 rounded-2xl border border-dashed border-line-strong px-5 py-7 text-center transition-colors", over && "border-gold bg-gold/10")}
    >
      <input id={field} type="file" accept="application/pdf,.pdf" className="peer sr-only" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) onFile(file); }} />
      {busy ? <p role="status" className="flex items-center gap-2.5 text-body font-semibold"><LoaderCircle className="size-5 animate-spin text-gold-ink" aria-hidden="true" />Membaca berkas</p> : (
        <>
          <Button asChild variant={primary ? "primary" : "secondary"} size="lg" className="cursor-pointer peer-focus-visible:outline-2"><label htmlFor={field}><FileText />{label}</label></Button>
          <p className="max-w-[34ch] text-note text-pretty text-muted">{hint}</p>
        </>
      )}
    </div>
  );
}
