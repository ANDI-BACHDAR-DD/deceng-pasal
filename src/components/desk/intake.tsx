"use client";

import { FileText, LoaderCircle, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { Tabs } from "radix-ui";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { segment } from "@/lib/contract/segment";
import { MOST_PAGES, PdfTrouble, readPdf, type Trouble } from "@/lib/pdf/extract";
import { cn } from "@/lib/utils";
import { useReader } from "@/stores/reader";

const MESSAGES: Record<Trouble, string> = {
  NOT_PDF: "Berkas ini bukan PDF. Simpan dokumennya sebagai PDF dulu, atau tempel teksnya.",
  TOO_LARGE: "Berkasnya lebih dari 25 MB. Kecilkan dulu, atau tempel teksnya.",
  TOO_LONG: `Dokumennya lebih dari ${MOST_PAGES} halaman. Pisahkan bagian kontraknya dulu, atau tempel teksnya.`,
  LOCKED: "PDF ini terkunci kata sandi. Buka kuncinya dulu, lalu coba lagi.",
  DAMAGED: "PDF ini rusak dan tidak bisa dibaca. Minta salinan baru dari pengirimnya.",
  SCANNED: "PDF ini berisi gambar hasil scan, bukan teks. Versi ini belum bisa membaca gambar, jadi tempel teks kontraknya.",
};
const SHORTEST = 80;
const LONGEST = 200_000;
const tab = "min-h-10 flex-1 rounded-[0.625rem] px-3 text-note font-semibold text-muted transition-colors hover:text-ink data-[state=active]:bg-raised-2 data-[state=active]:text-ink";

type Work = { done: number; all: number } | null;

export function Intake() {
  const router = useRouter();
  const open = useReader((state) => state.open);
  const [work, setWork] = useState<Work>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [text, setText] = useState("");
  const field = useId();
  const input = useRef<HTMLInputElement>(null);
  // Somebody who leaves the page while a file is being read must not be pulled back.
  const left = useRef(false);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
    };
  }, []);

  function show(name: string, pages: number | null, content: string) {
    open({ name, pages, contract: segment(content) });
    router.push("/?dokumen=1");
  }
  async function read(file: File | undefined) {
    if (!file || work) return;
    setTrouble(null);
    setWork({ done: 0, all: 0 });
    try {
      const { text: content, pages } = await readPdf(file, (done, all) => setWork({ done, all }));
      if (!left.current) show(file.name, pages, content);
    } catch (problem) {
      setTrouble(problem instanceof PdfTrouble ? MESSAGES[problem.kind] : "Pembaca PDF gagal dimuat. Periksa koneksi internet, lalu coba lagi.");
    } finally {
      setWork(null);
      if (input.current) input.current.value = "";
    }
  }
  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    void read(event.dataTransfer.files[0]);
  }

  return (
    <Tabs.Root defaultValue="pdf" onValueChange={() => setTrouble(null)} className="glass rounded-3xl p-3">
      <Tabs.List aria-label="Cara memasukkan kontrak" className="flex gap-1 rounded-xl border p-1">
        <Tabs.Trigger value="pdf" className={tab}>Buka PDF</Tabs.Trigger>
        <Tabs.Trigger value="text" className={tab}>Tempel teks</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="pdf" className="mt-3 outline-none">
        <div onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop} className={cn("grid min-h-44 place-items-center content-center gap-3 rounded-2xl border border-dashed border-line-strong px-5 py-7 text-center transition-colors", over && "border-gold bg-gold/10")}>
          <input ref={input} id={field} type="file" accept="application/pdf,.pdf" className="peer sr-only" disabled={work !== null} onChange={(event) => void read(event.target.files?.[0])} />
          {work ? (
            <p role="status" className="flex items-center gap-2.5 text-body font-semibold"><LoaderCircle className="size-5 animate-spin text-gold-ink" aria-hidden="true" />{work.all > 0 ? `Membaca halaman ${work.done} dari ${work.all}` : "Menyiapkan pembaca PDF"}</p>
          ) : (
            <>
              <Button asChild variant="primary" size="lg" className="cursor-pointer peer-focus-visible:outline-2"><label htmlFor={field}><FileText />Pilih berkas PDF</label></Button>
              <p className="text-note text-muted"><span className="max-md:hidden">atau seret berkasnya ke sini. </span>Paling besar 25 MB.</p>
            </>
          )}
        </div>
      </Tabs.Content>
      <Tabs.Content value="text" className="mt-3 outline-none">
        <form onSubmit={(event) => {
          event.preventDefault();
          if (text.trim().length < SHORTEST) setTrouble("Teksnya terlalu pendek. Tempel isi kontrak yang lengkap.");
          else show("Teks yang ditempel", null, text);
        }}>
          <label htmlFor={`${field}-text`} className="sr-only">Isi kontrak</label>
          <textarea id={`${field}-text`} value={text} onChange={(event) => setText(event.target.value)} maxLength={LONGEST} rows={5} placeholder="Tempel isi kontrak di sini, mulai dari judulnya" className="block min-h-44 w-full resize-y rounded-2xl border border-line-strong bg-canvas/40 px-4 py-3 font-serif text-[1.0625rem] leading-relaxed placeholder:text-faint" />
          <Button type="submit" variant="primary" size="lg" className="mt-3 w-full">Pecah menjadi pasal</Button>
        </form>
      </Tabs.Content>
      {trouble ? <p role="alert" className="mx-1 mt-3 text-body font-medium text-high-ink">{trouble}</p> : null}
      <p className="mx-1 mt-3 mb-1 flex items-start gap-2 text-note text-muted"><Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />Dibaca di perangkat ini dan tidak dikirim ke mana pun.</p>
    </Tabs.Root>
  );
}
