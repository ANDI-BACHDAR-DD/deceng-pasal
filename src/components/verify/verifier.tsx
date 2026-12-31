"use client";

import { Check, Copy, Download, Link2, LoaderCircle, Lock, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { control, Switcher } from "@/components/ui/field";
import { useCopy } from "@/hooks/use-copy";
import { certificateName, certificatePdf, certifiedDigest, checkLink, linkedDigest } from "@/lib/integrity/certificate";
import { digestOf, readDigest } from "@/lib/integrity/digest";
import { save } from "@/lib/save";
import { digits } from "@/lib/words";
import { cn } from "@/lib/utils";
import { Digest } from "./digest";
import { Drop } from "./drop";
import { Seal } from "./seal";
import { Verdict } from "./verdict";

export type Loaded = { name: string; size: number; digest: string; bytes: ArrayBuffer; pages: number | null; text: string | null; why: "SCAN" | "LOCKED" | "DAMAGED" | "TOO_LONG" | null };
export type Other = (Loaded & { kind: "FILE" }) | { kind: "CERTIFICATE"; name: string; digest: string } | { kind: "CODE"; digest: string };
type Read = { file: Loaded; /** The digest that it certifies, if it is one of our certificates. */ certifies: string | null };

const LARGEST = 100 * 1024 * 1024;
const TROUBLE = {
  NOT_PDF: "Berkas ini bukan PDF. Simpan dulu sebagai PDF, lalu masukkan lagi.",
  TOO_LARGE: "Berkasnya lebih dari 100 MB. Kecilkan dulu sebelum ditandatangani.",
  FAILED: "Berkasnya gagal dibaca. Muat ulang halaman ini, lalu coba lagi.",
} as const;
type Trouble = keyof typeof TROUBLE;
class Refused extends Error {
  constructor(readonly kind: Trouble) {
    super(kind);
  }
}

async function readFile(file: File): Promise<Read> {
  const { glance, isPdf } = await import("@/lib/pdf/extract");
  if (file.size > LARGEST) throw new Refused("TOO_LARGE");
  if (!(await isPdf(file))) throw new Refused("NOT_PDF");
  const bytes = await file.arrayBuffer();
  const [digest, { raw, pages, text, why }] = await Promise.all([digestOf(bytes), glance(bytes)]);
  return { file: { name: file.name, size: file.size, digest, bytes, pages, text, why }, certifies: certifiedDigest(raw) };
}

function CopyAs({ text, label, icon: Icon }: { text: string; label: string; icon: LucideIcon }) {
  const { state, copy } = useCopy();
  return <Button size="sm" onClick={() => void copy(text)}>{state === "COPIED" ? <Check /> : <Icon />}<span aria-live="polite">{state === "COPIED" ? "Tersalin" : state === "FAILED" ? "Gagal, salin manual" : label}</span></Button>;
}

/** A file or a code that has been taken in, as a sheet with its seal. */
function Card({ name, detail, digest, tone, onRemove, children }: { name: string; detail: string; digest: string; tone: string; onRemove: () => void; children?: ReactNode }) {
  return (
    <div data-theme="light" className="relative flex flex-1 flex-col rounded-md bg-paper p-5 text-ink shadow-sheet sm:p-6">
      <Button variant="ghost" size="sm" onClick={onRemove} aria-label={`Keluarkan ${name}`} className="absolute top-3 right-3 size-9 p-0"><X /></Button>
      <Seal digest={digest} className={cn("size-32 sm:size-36", tone)} />
      <p className="mt-4 font-serif text-xl leading-snug font-semibold tracking-[-0.01em] break-words [overflow-wrap:anywhere]">{name}</p>
      <p className="mt-0.5 text-note text-muted">{detail}</p>
      <Digest value={digest} className="mt-4" />
      {children ? <div className="mt-auto flex flex-wrap gap-2 pt-5">{children}</div> : null}
    </div>
  );
}
const detailOf = ({ size, pages }: Loaded) => `${digits(size)} byte${pages ? `, ${pages} halaman` : ""}`;

export function Verifier() {
  const [file, setFile] = useState<Loaded | null>(null);
  const [other, setOther] = useState<Other | null>(null);
  const [way, setWay] = useState<"FILE" | "CODE">("FILE");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"FILE" | "OTHER" | "CERTIFICATE" | "EXAMPLE" | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const field = useId();

  useEffect(() => {
    // A link carries the code behind the #, which browsers never send to a server.
    const read = () => {
      const linked = linkedDigest(location.hash);
      if (!linked) return;
      setWay("CODE");
      setCode(linked);
      setOther({ kind: "CODE", digest: linked });
      setNote("Tautan ini membawa sebuah kode. Masukkan PDF yang ingin Anda cocokkan dengannya.");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const complete = file !== null && other !== null;
  useEffect(() => {
    if (complete) result.current?.scrollIntoView({ block: "nearest" });
  }, [complete]);

  async function run(what: NonNullable<typeof busy>, work: () => Promise<void>) {
    setBusy(what);
    setTrouble(null);
    setNote(null);
    try {
      await work();
    } catch (problem) {
      setTrouble(TROUBLE[problem instanceof Refused ? problem.kind : "FAILED"]);
    } finally {
      setBusy(null);
    }
  }
  const takeFile = (chosen: File) => run("FILE", async () => {
    const read = await readFile(chosen);
    if (read.certifies && !other) {
      setWay("FILE");
      setOther({ kind: "CERTIFICATE", name: chosen.name, digest: read.certifies });
      setNote("Yang Anda masukkan adalah sertifikat, jadi dipasang sebagai pembanding. Sekarang masukkan PDF kontraknya.");
    } else setFile(read.file);
  });
  const takeOther = (chosen: File) => run("OTHER", async () => {
    const read = await readFile(chosen);
    setOther(read.certifies ? { kind: "CERTIFICATE", name: chosen.name, digest: read.certifies } : { ...read.file, kind: "FILE" });
  });
  const example = () => run("EXAMPLE", async () => {
    const [{ agreementPdf }, { draw, exampleValues, TEMPLATES }] = await Promise.all([import("@/lib/agreement/pdf"), import("@/lib/agreement/templates")]);
    const template = TEMPLATES[0]!;
    const make = async (name: string, changes: Record<string, string>) => readFile(new File([(await agreementPdf(draw(template, { ...exampleValues(template), ...changes }))).output("arraybuffer")], name, { type: "application/pdf" }));
    const [before, after] = await Promise.all([make("perjanjian-asli.pdf", {}), make("perjanjian-diubah.pdf", { fee: "8000000", warranty: "90" })]);
    setWay("FILE");
    setFile(before.file);
    setOther({ ...after.file, kind: "FILE" });
    setNote("Dua contoh dengan nama rekaan. Di berkas kedua ada yang diubah.");
  });
  const certificate = (subject: Loaded) => run("CERTIFICATE", async () => {
    const pdf = await certificatePdf(subject, { origin: location.origin, now: new Date() });
    save(pdf.output("blob"), certificateName(subject.name));
  });
  function typeCode(text: string) {
    setCode(text);
    const digest = readDigest(text);
    setOther(digest ? { kind: "CODE", digest } : null);
  }
  function changeWay(next: "FILE" | "CODE") {
    setWay(next);
    setCode("");
    setOther(null);
  }
  const wrong = code.trim() !== "" && other === null;
  const same = complete && file.digest === other.digest;
  const tone = !complete ? "text-[#96700f]" : same ? "text-fair-ink" : "text-high-ink";

  return (
    <div className="mt-8">
      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-labelledby={`${field}-a`} className="glass flex flex-col rounded-3xl p-4 sm:p-5">
          <h2 id={`${field}-a`} className="mb-4 flex min-h-[3.125rem] items-center px-1 font-serif text-xl font-semibold tracking-[-0.015em]">PDF Anda</h2>
          {file ? (
            <Card name={file.name} detail={detailOf(file)} digest={file.digest} tone={tone} onRemove={() => setFile(null)}>
              <Button variant="primary" size="sm" disabled={busy !== null} onClick={() => void certificate(file)}>{busy === "CERTIFICATE" ? <LoaderCircle className="animate-spin" /> : <Download />}Unduh sertifikat</Button>
              <CopyAs text={file.digest} label="Salin kode" icon={Copy} />
              <CopyAs text={checkLink(location.origin, file.digest)} label="Salin tautan cek" icon={Link2} />
            </Card>
          ) : <Drop label="Pilih PDF" hint="Pakai versi akhir, setelah ditandatangani dan dibubuhi meterai." busy={busy === "FILE" || busy === "EXAMPLE"} primary onFile={(chosen) => void takeFile(chosen)} />}
        </section>
        <section aria-labelledby={`${field}-b`} className="glass flex flex-col rounded-3xl p-4 sm:p-5">
          <div className="mb-4 flex min-h-[3.125rem] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
            <h2 id={`${field}-b`} className="font-serif text-xl font-semibold tracking-[-0.015em]">Pembanding</h2>
            <Switcher label="Bentuk pembanding" value={way} onValue={changeWay} options={[["FILE", "PDF"], ["CODE", "Kode"]]} className="w-44" />
          </div>
          {way === "CODE" ? (
            <div className="flex flex-1 flex-col">
              <label htmlFor={`${field}-code`} className="mb-1.5 text-note font-semibold">Kode SHA-256 atau tautan cek</label>
              <textarea id={`${field}-code`} value={code} onChange={(event) => typeCode(event.target.value)} rows={3} maxLength={1000} spellCheck={false} autoCapitalize="none" autoComplete="off" aria-describedby={`${field}-hint`} aria-invalid={wrong} className={cn(control, "resize-none font-mono leading-relaxed break-all")} />
              <p id={`${field}-hint`} className={cn("mt-1.5 text-note", wrong ? "font-medium text-high-ink" : "text-muted")}>{wrong ? "Kodenya belum lengkap. Kode SHA-256 terdiri dari 64 angka dan huruf a sampai f." : "Ada di sertifikat, atau di pesan dari pihak lain."}</p>
              {other ? <Seal digest={other.digest} className={cn("mt-4 size-32 self-center rounded-full bg-paper sm:size-36", tone === "text-[#96700f]" ? "text-gold" : tone)} /> : null}
            </div>
          ) : other && other.kind !== "CODE" ? (
            <Card name={other.name} detail={other.kind === "FILE" ? detailOf(other) : "Sertifikat Integritas Dokumen"} digest={other.digest} tone={tone} onRemove={() => setOther(null)} />
          ) : <Drop label="Pilih PDF atau sertifikat" hint="Berkas yang Anda terima belakangan, atau sertifikat yang dulu diunduh di sini." busy={busy === "OTHER" || busy === "EXAMPLE"} onFile={(chosen) => void takeOther(chosen)} />}
        </section>
      </div>
      {trouble ? <p role="alert" className="mt-4 text-body font-medium text-high-ink">{trouble}</p> : null}
      {note ? <p role="status" className="mt-4 text-body">{note}</p> : null}
      <div ref={result} className="scroll-mt-24 scroll-mb-24">{complete ? <Verdict file={file} other={other} /> : null}</div>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {!file || !other ? <Button size="sm" disabled={busy !== null} onClick={() => void example()}>Coba dengan dua contoh</Button> : null}
        <p className="flex items-start gap-2 text-note text-muted"><Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />Kode dihitung di perangkat ini. Berkasnya tidak diunggah dan tidak disimpan.</p>
      </div>
      <dl className="mt-14 grid gap-x-12 gap-y-7 border-t pt-8 text-body md:grid-cols-3">
        {[
          ["Kapan mencatatnya", "Setelah tanda tangan dan meterai terakhir. Menandatangani, mencetak, atau menyimpan ulang PDF mengubah kodenya."],
          ["Apa yang dibuktikan", "Dua berkas dengan kode yang sama isinya sama persis. Kode tidak membuktikan siapa yang menandatangani dan kapan."],
          ["Supaya berguna nanti", "Kirim kode atau sertifikatnya ke pihak lain di hari yang sama. Catatan yang hanya Anda pegang mudah dibantah."],
        ].map(([title, text]) => <div key={title}><dt className="font-serif text-lg font-semibold tracking-[-0.01em]">{title}</dt><dd className="mt-1.5 text-pretty text-muted">{text}</dd></div>)}
      </dl>
    </div>
  );
}
