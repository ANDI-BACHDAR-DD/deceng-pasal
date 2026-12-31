"use client";

import { LoaderCircle, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { contextOf, KIND_NAMES, rolesOf } from "@/lib/audit/context";
import { AuditTrouble, auditOnline, requestsFor } from "@/lib/audit/online";
import { KINDS, type Kind } from "@/lib/contract/types";
import { useReader, type OwnDocument } from "@/stores/reader";

const select = "mt-1 block min-h-11 w-full rounded-xl border border-line-strong bg-raised px-3 text-body font-semibold";

/** Offers the thorough judgement, and says what leaves the device before anything does. */
export function Assess({ own }: { own: OwnDocument }) {
  const { setKind, setSide, setJudged } = useReader.getState();
  const [work, setWork] = useState<{ done: number; all: number } | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const running = useRef<AbortController | null>(null);
  const id = useId();
  useEffect(() => () => running.current?.abort(), []);

  const { contract, kind, side } = own;
  const context = contextOf(contract, kind);
  const roles = rolesOf(contract, kind);
  const requests = requestsFor(contract, context, side);
  const parts = requests.reduce((sum, request) => sum + request.clauses.length, 0);
  // Without numbered clauses there is no telling where the names of the parties end.
  const whole = contract.opening.length === 0;

  async function assess() {
    const control = new AbortController();
    running.current = control;
    setTrouble(null);
    setWork({ done: 0, all: requests.length });
    try {
      setJudged(contract, await auditOnline(contract, context, side, own.rules, (done, all) => setWork({ done, all }), control.signal));
    } catch (problem) {
      if (!control.signal.aborted) setTrouble(problem instanceof AuditTrouble ? problem.message : "Penilaian gagal. Coba lagi sebentar lagi.");
    } finally {
      if (running.current === control) setWork(null);
    }
  }

  if (own.judged) {
    return (
      <div data-screen className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-indigo/35 bg-indigo/8 px-4 py-2.5 text-note">
        <p className="flex min-w-0 flex-1 basis-64 items-center gap-2"><Sparkles className="size-4 shrink-0 text-indigo-ink" aria-hidden="true" />Dinilai Google Gemini dari sisi {side}, lalu dijaga oleh pola tetap di perangkat. AI bisa keliru, jadi cocokkan dengan bunyi pasalnya.</p>
        <button type="button" onClick={() => setJudged(contract, null)} className="min-h-9 font-semibold text-indigo-ink underline underline-offset-4">Ubah pilihan</button>
      </div>
    );
  }
  return (
    <section aria-labelledby={`${id}-title`} data-screen className="glass mt-3 grid gap-x-9 gap-y-5 rounded-3xl p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div>
        <h2 id={`${id}-title`} className="flex items-center gap-2 text-base font-bold"><Sparkles className="size-[1.125rem] text-indigo-ink" aria-hidden="true" />Nilai lebih teliti dengan AI</h2>
        <p className="mt-2 max-w-[62ch] text-body text-pretty text-muted">Hasil di atas berasal dari pola tetap di perangkat Anda, yang hanya mengenali rumusan umum. Google Gemini membaca maksud setiap pasal dan menulis usulan sesuai isi kontrak Anda.</p>
        <p className="mt-3 flex max-w-[62ch] items-start gap-2 text-note text-pretty text-muted"><ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{whole ? "Kontrak ini tidak memakai nomor pasal, jadi seluruh teksnya ikut dikirim, termasuk nama para pihak." : "Yang dikirim hanya isi pasal. Pembuka dan tanda tangan tidak ikut."} Nomor KTP, telepon, rekening, dan email yang dikenali disamarkan. Google memprosesnya menurut <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">ketentuan Gemini API</a>, jadi jangan kirim kontrak yang isinya rahasia.</span></p>
        <button type="button" onClick={() => setPreview(true)} className="mt-1 ml-6 min-h-9 text-note font-semibold text-indigo-ink underline underline-offset-4">Lihat teks yang akan dikirim</button>
      </div>
      <div className="grid content-start gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-note font-semibold text-muted">Jenis kontrak<select value={kind} disabled={work !== null} onChange={(event) => setKind(event.target.value as Kind)} className={select}>{KINDS.map((one) => <option key={one} value={one}>{KIND_NAMES[one]}</option>)}</select></label>
          <label className="min-w-0 text-note font-semibold text-muted">Anda sebagai<select value={side} disabled={work !== null} onChange={(event) => setSide(event.target.value)} className={select}>{[roles.weak, roles.strong].map((one) => <option key={one} value={one}>{one}</option>)}</select></label>
        </div>
        {work ? (
          <div className="flex min-h-12 items-center gap-3 rounded-[0.875rem] border px-4">
            <LoaderCircle className="size-5 shrink-0 animate-spin text-indigo-ink" aria-hidden="true" />
            <p role="status" className="text-body font-semibold">Menilai {parts} pasal{work.all > 1 ? `, ${work.done} dari ${work.all} selesai` : ""}</p>
            <button type="button" onClick={() => running.current?.abort()} className="ml-auto min-h-9 text-note font-semibold underline underline-offset-4">Batal</button>
          </div>
        ) : (
          <Button variant="indigo" size="lg" onClick={() => void assess()}><Sparkles />Nilai dengan AI</Button>
        )}
        {trouble ? <p role="alert" className="text-note font-medium text-high-ink">{trouble}</p> : null}
        {parts < contract.clauses.length ? <p className="text-note text-muted">Hanya {parts} bagian pertama yang dinilai AI.</p> : null}
      </div>
      <Panel open={preview} onOpenChange={setPreview} title="Teks yang akan dikirim" description={`${KIND_NAMES[kind]}, dibaca dari sisi ${side}.`}>
        <div className="mt-2 space-y-4">
          {requests.flatMap((request) => request.clauses).map((clause) => (
            <div key={clause.id}><p className="text-note font-semibold">{clause.label} {clause.title}</p><p className="mt-0.5 font-serif text-base leading-normal text-muted">{clause.text}</p></div>
          ))}
        </div>
      </Panel>
    </section>
  );
}
