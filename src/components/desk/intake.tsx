"use client";

import { FileText, LoaderCircle, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { Tabs } from "radix-ui";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { DocumentTrouble, MOST_PAGES, MOST_PICTURES, readDocument, type Step, type Trouble } from "@/lib/pdf/extract";
import { cn } from "@/lib/utils";
import { useReader } from "@/stores/reader";

const MESSAGES: Record<Trouble, string> = {
  NOT_READABLE: "Berkas ini bukan PDF atau foto yang bisa dibuka. Simpan sebagai PDF, JPG, atau PNG, atau tempel teksnya.",
  TOO_LARGE: "Berkasnya lebih dari 25 MB. Kecilkan dulu, atau tempel teksnya.",
  TOO_LONG: `Dokumennya lebih dari ${MOST_PAGES} halaman. Pisahkan bagian kontraknya dulu, atau tempel teksnya.`,
  TOO_MANY_PICTURES: `Paling banyak ${MOST_PICTURES} halaman foto atau hasil scan sekali buka. Pisahkan dulu bagian kontraknya.`,
  MIXED: "Buka satu PDF, atau beberapa foto sekaligus, tetapi jangan keduanya.",
  LOCKED: "PDF ini terkunci kata sandi. Buka kuncinya dulu, lalu coba lagi.",
  DAMAGED: "PDF ini rusak dan tidak bisa dibaca. Minta salinan baru dari pengirimnya.",
  NO_TEXT: "Tidak ada tulisan yang terbaca. Foto ulang dari dekat dengan cahaya yang rata, atau tempel teksnya.",
};
const SHORTEST = 80;
const LONGEST = 200_000;
const tab = "min-h-10 flex-1 rounded-[0.625rem] px-3 text-note font-semibold text-muted transition-colors hover:text-ink data-[state=active]:bg-raised-2 data-[state=active]:text-ink";

function describe({ doing, done, all }: Step): string {
  if (doing === "PREPARING") return "Menyiapkan pembaca gambar";
  if (doing === "PICTURES") return `Membaca gambar ${done + 1} dari ${all}`;
  return all > 0 ? `Membaca halaman ${done} dari ${all}` : "Menyiapkan pembaca PDF";
}

export function Intake() {
  const router = useRouter();
  const [draft] = useState(() => useReader.getState().draft);
  const [step, setStep] = useState<Step | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [text, setText] = useState(draft ?? "");
  const field = useId();
  const input = useRef<HTMLInputElement>(null);
  const running = useRef<AbortController | null>(null);
  // Somebody who leaves the page while a file is being read must not be pulled back.
  useEffect(() => () => running.current?.abort(), []);

  function show(source: Parameters<ReturnType<typeof useReader.getState>["open"]>[0]) {
    useReader.getState().open(source);
    router.push("/?dokumen=1");
  }
  async function read(files: File[]) {
    if (files.length === 0 || step) return;
    const control = new AbortController();
    running.current = control;
    setTrouble(null);
    setStep({ doing: "TEXT", done: 0, all: 0 });
    try {
      const reading = await readDocument(files, { onStep: (next) => !control.signal.aborted && setStep(next), signal: control.signal });
      if (!control.signal.aborted) show({ ...reading, name: files.length === 1 ? files[0]!.name : `${files.length} foto` });
    } catch (problem) {
      if (!control.signal.aborted) setTrouble(problem instanceof DocumentTrouble ? MESSAGES[problem.kind] : "Pembaca dokumen gagal dimuat. Periksa koneksi internet, lalu coba lagi.");
    } finally {
      setStep(null);
      if (input.current) input.current.value = "";
    }
  }
  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    void read([...event.dataTransfer.files]);
  }

  return (
    <Tabs.Root defaultValue={draft ? "text" : "file"} onValueChange={() => setTrouble(null)} className="glass rounded-3xl p-3">
      <Tabs.List aria-label="Cara memasukkan kontrak" className="flex gap-1 rounded-xl border p-1">
        <Tabs.Trigger value="file" className={tab}>PDF atau foto</Tabs.Trigger>
        <Tabs.Trigger value="text" className={tab}>Tempel teks</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="file" className="mt-3 outline-none">
        <div onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop} className={cn("grid min-h-44 place-items-center content-center gap-3 rounded-2xl border border-dashed border-line-strong px-5 py-7 text-center transition-colors", over && "border-gold bg-gold/10")}>
          <input ref={input} id={field} type="file" multiple accept="application/pdf,.pdf,image/jpeg,image/png,image/webp" className="peer sr-only" disabled={step !== null} onChange={(event) => void read([...(event.target.files ?? [])])} />
          {step ? (
            <>
              <p role="status" className="flex items-center gap-2.5 text-body font-semibold"><LoaderCircle className="size-5 animate-spin text-gold-ink" aria-hidden="true" />{describe(step)}</p>
              {step.doing === "TEXT" ? null : <p className="max-w-[36ch] text-note text-pretty text-muted">Membaca gambar butuh beberapa detik per halaman. Pertama kali, pembacanya (sekitar 5 MB) dimuat dulu.</p>}
              <button type="button" onClick={() => running.current?.abort()} className="min-h-9 text-note font-semibold underline underline-offset-4">Batal</button>
            </>
          ) : (
            <>
              <Button asChild variant="primary" size="lg" className="cursor-pointer peer-focus-visible:outline-2"><label htmlFor={field}><FileText />Pilih PDF atau foto</label></Button>
              <p className="text-note text-pretty text-muted"><span className="max-md:hidden">atau seret berkasnya ke sini. </span>Beberapa foto sekaligus boleh, satu foto per halaman.</p>
            </>
          )}
        </div>
      </Tabs.Content>
      <Tabs.Content value="text" className="mt-3 outline-none">
        <form onSubmit={(event) => {
          event.preventDefault();
          if (text.trim().length < SHORTEST) setTrouble("Teksnya terlalu pendek. Tempel isi kontrak yang lengkap.");
          else show({ name: "Teks yang ditempel", pages: null, text, seen: false, blurred: false });
        }}>
          <label htmlFor={`${field}-text`} className="sr-only">Isi kontrak</label>
          <textarea id={`${field}-text`} value={text} onChange={(event) => setText(event.target.value)} maxLength={LONGEST} rows={draft ? 16 : 5} placeholder="Tempel isi kontrak di sini, mulai dari judulnya" className="block min-h-44 w-full resize-y rounded-2xl border border-line-strong bg-canvas/40 px-4 py-3 font-serif text-[1.0625rem] leading-relaxed placeholder:text-faint" />
          <Button type="submit" variant="primary" size="lg" className="mt-3 w-full">Periksa kontrak</Button>
        </form>
      </Tabs.Content>
      {trouble ? <p role="alert" className="mx-1 mt-3 text-body font-medium text-high-ink">{trouble}</p> : null}
      <p className="mx-1 mt-3 mb-1 flex items-start gap-2 text-note text-muted"><Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />Berkasnya dibaca di perangkat ini dan tidak diunggah.</p>
    </Tabs.Root>
  );
}
