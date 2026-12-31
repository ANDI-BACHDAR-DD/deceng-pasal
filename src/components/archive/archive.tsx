"use client";

import { ChevronDown, FilePen, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Note } from "@/components/reader/note";
import { Button } from "@/components/ui/button";
import { templateOf } from "@/lib/agreement/templates";
import { eraseArchive, readArchive, removeDraft, removeReport, type Archive as Content, type Person } from "@/lib/cloud/client";
import type { StoredDraft, StoredReport } from "@/lib/cloud/records";
import { useAccount } from "@/stores/account";
import { useBuilder } from "@/stores/builder";
import { AuthForm, NewPassword } from "./auth-form";

const day = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" });
const heading = "font-serif text-2xl font-semibold tracking-[-0.02em]";

/** Asks once more before something is gone for good. */
function Remove({ label, sure, onRemove }: { label: string; sure: string; onRemove: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!asking) return <Button variant="ghost" size="sm" onClick={() => setAsking(true)}><Trash2 />{label}</Button>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button size="sm" className="border-high/60 text-high-ink" disabled={busy} onClick={() => { setBusy(true); void onRemove().finally(() => { setBusy(false); setAsking(false); }); }}>{sure}</Button>
      <Button variant="ghost" size="sm" onClick={() => setAsking(false)}>Batal</Button>
    </span>
  );
}

function ReportRow({ row, onRemove }: { row: StoredReport; onRemove: () => Promise<void> }) {
  return (
    <li className="py-4">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-4 rounded-lg">
          <span className="w-12 shrink-0 text-right font-mono text-xl font-semibold tabular-nums">{row.score ?? "–"}</span>
          <span className="min-w-0 flex-1"><span className="block font-serif text-lg leading-snug font-semibold">{row.title}</span><span className="block text-note text-muted">{day.format(new Date(row.created_at))}, {row.findings.length} catatan, {row.source === "AI" ? "dinilai Gemini" : "pola tetap"}</span></span>
          <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="mt-4 sm:pl-16">
          <p className="max-w-[66ch] text-body text-pretty">{row.summary}</p>
          <ul className="mt-5 grid gap-x-10 gap-y-7 md:grid-cols-2">
            {row.findings.map((finding, index) => (
              <li key={index}>
                <p className="font-serif text-body font-semibold">{finding.label}{finding.heading ? `, ${finding.heading}` : ""}</p>
                {finding.excerpt ? <p className="mt-1 mb-3 font-serif text-body text-muted">“{finding.excerpt}”</p> : <div className="mb-3" />}
                <Note clause={{ id: finding.clause, label: finding.label, title: finding.heading, paragraphs: [] }} finding={finding} />
              </li>
            ))}
          </ul>
          <div className="mt-5 -ml-3"><Remove label="Hapus laporan" sure="Hapus sekarang" onRemove={onRemove} /></div>
        </div>
      </details>
    </li>
  );
}
function DraftRow({ row, onRemove }: { row: StoredDraft; onRemove: () => Promise<void> }) {
  const router = useRouter();
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
      <p className="min-w-0 flex-1 basis-60"><span className="block font-serif text-lg leading-snug font-semibold break-words">{row.title}</span><span className="block text-note text-muted">{templateOf(row.template).name}, {day.format(new Date(row.created_at))}</span></p>
      <Button size="sm" onClick={() => { useBuilder.getState().load(row.template, row.content); router.push("/builder"); }}><FilePen />Buka</Button>
      <Remove label="Hapus" sure="Hapus sekarang" onRemove={onRemove} />
    </li>
  );
}

function Shelf({ person }: { person: Person }) {
  const [content, setContent] = useState<Content | null>(null);
  const [failed, setFailed] = useState(false);
  const signOut = useAccount((state) => state.signOut);
  const load = useCallback(() => readArchive().then((next) => { setContent(next); setFailed(false); }, () => setFailed(true)), []);
  useEffect(() => void load(), [load]);
  const remove = async (work: Promise<void>) => {
    await work.then(load, () => setFailed(true));
  };
  return (
    <div className="mt-8 max-w-[60rem]">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b pb-5 text-body"><p className="min-w-0 break-words">Masuk sebagai <strong className="font-semibold">{person.email ?? "akun Deceng"}</strong></p><Button size="sm" onClick={() => void signOut()}>Keluar</Button></div>
      {failed ? <p role="alert" className="mt-6 text-body font-medium text-high-ink">Arsip tidak bisa dihubungi. <button type="button" onClick={() => void load()} className="underline underline-offset-4">Coba lagi</button></p> : null}
      {content === null ? (failed ? null : <p role="status" className="mt-8 text-body text-muted">Membuka arsip</p>) : (
        <>
          <section className="mt-9"><h2 className={heading}>Laporan pemeriksaan</h2>
            {content.reports.length === 0 ? <p className="mt-2 text-body text-muted">Belum ada. Periksa sebuah kontrak, lalu tekan “Simpan ke arsip”.</p> : <ul className="mt-2 divide-y">{content.reports.map((row) => <ReportRow key={row.id} row={row} onRemove={() => remove(removeReport(row.id))} />)}</ul>}
          </section>
          <section className="mt-10"><h2 className={heading}>Rancangan perjanjian</h2>
            {content.drafts.length === 0 ? <p className="mt-2 text-body text-muted">Belum ada. Isi sebuah templat di halaman Buat, lalu tekan “Simpan ke arsip”.</p> : <ul className="mt-2 divide-y">{content.drafts.map((row) => <DraftRow key={row.id} row={row} onRemove={() => remove(removeDraft(row.id))} />)}</ul>}
          </section>
          {content.reports.length + content.drafts.length > 0 ? <div className="mt-10 border-t pt-5"><Remove label="Kosongkan arsip" sure="Hapus semua isi arsip" onRemove={() => remove(eraseArchive(person))} /></div> : null}
        </>
      )}
    </div>
  );
}

export function Archive() {
  const { person, refresh } = useAccount();
  const search = useSearchParams();
  const router = useRouter();
  useEffect(() => void refresh(), [refresh]);
  if (person === "UNKNOWN") return <p role="status" className="mt-8 text-body text-muted">Membuka arsip</p>;
  if (person && search.get("sandi") === "baru") return <div className="glass mt-8 max-w-md rounded-3xl p-6"><NewPassword onDone={() => router.replace("/archive")} /></div>;
  if (person) return <Shelf person={person} />;
  return (
    <div className="mt-8 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <div className="glass rounded-3xl p-5 sm:p-6"><AuthForm /></div>
      <dl className="max-w-[58ch] space-y-6 text-body">
        {[
          ["Yang disimpan", "Laporan dan rancangan yang Anda pilih sendiri. Laporan berisi skor, catatan, dan kutipan pendek. Nama dan nomor yang dikenali dihapus dari kutipan lebih dulu."],
          ["Yang tidak disimpan", "Berkas PDF, foto, dan teks lengkap kontrak yang diperiksa. NIK dan NIB dalam rancangan juga ditinggalkan."],
          ["Siapa yang bisa membuka", "Hanya akun Anda, lewat aturan di databasenya. Isinya tidak dienkripsi dari ujung ke ujung, jadi pengelola database secara teknis bisa membacanya."],
        ].map(([title, text]) => <div key={title}><dt className="font-serif text-lg font-semibold tracking-[-0.01em]">{title}</dt><dd className="mt-1 text-pretty text-muted">{text}</dd></div>)}
      </dl>
    </div>
  );
}
