"use client";

import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import { segment } from "@/lib/contract/segment";
import { compareContracts, shorten, type Change } from "@/lib/integrity/compare";
import { firstDifference } from "@/lib/integrity/digest";
import { digits } from "@/lib/words";
import { cn } from "@/lib/utils";
import type { Loaded, Other } from "./verifier";

const WHY: Record<NonNullable<Loaded["why"]>, string> = {
  SCAN: "hanya berisi gambar hasil scan",
  LOCKED: "terkunci kata sandi",
  DAMAGED: "tidak bisa dibuka sebagai PDF",
  TOO_LONG: "terlalu besar atau terlalu panjang",
};
const KINDS: Record<Change["kind"], string> = { CHANGED: "Diubah", ADDED: "Ditambahkan", REMOVED: "Dihapus" };
const MOST = 40;

function Paragraph({ change }: { change: Change }) {
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <p className="flex flex-wrap items-baseline gap-x-2.5 text-note"><span className="font-bold text-ink">{change.place}</span><span className="font-semibold text-muted">{KINDS[change.kind]}</span></p>
      <p className="mt-1.5 max-w-[68ch] font-serif text-[1.0625rem] leading-relaxed text-script">
        {shorten(change.parts).map((part, index) => (
          part.kind === "SAME" ? <span key={index}>{part.text} </span>
          : part.kind === "OLD" ? <span key={index}><del className="marked bg-high-wash decoration-high line-through decoration-[1.5px]"><span className="sr-only">Dulu: </span>{part.text}</del> </span>
          : <span key={index}><ins className="marked bg-fair-wash decoration-fair"><span className="sr-only">Sekarang: </span>{part.text}</ins> </span>
        ))}
      </p>
    </li>
  );
}

/** Which words are different. Only asked when the digests already are. */
function Differences({ before, after }: { before: Loaded; after: Loaded }) {
  const comparison = useMemo(() => (before.text !== null && after.text !== null ? compareContracts(segment(before.text), segment(after.text)) : null), [before, after]);
  const at = useMemo(() => firstDifference(before.bytes, after.bytes), [before, after]);
  const unread = [before, after].find((one) => one.text === null);
  const facts = [
    before.size === after.size ? `Ukurannya sama, ${digits(before.size)} byte` : `Ukurannya ${digits(before.size)} dan ${digits(after.size)} byte`,
    ...(before.pages && after.pages && before.pages !== after.pages ? [`jumlah halamannya ${before.pages} dan ${after.pages}`] : []),
    ...(at ? [`isinya berbeda mulai byte ke-${digits(at)}`] : []),
  ].join(", ");
  return (
    <>
      <p className="mt-2 text-body text-muted">{facts}.</p>
      <section aria-label="Perbedaan tulisan" className="mt-6 border-t pt-6">
        {unread ? (
          <p className="max-w-[66ch] text-body">Tulisannya tidak bisa dibandingkan, karena {unread.name} {WHY[unread.why ?? "DAMAGED"]}. Perbedaan kodenya tetap berlaku. Bandingkan kedua berkas dengan mata.</p>
        ) : comparison && comparison.changes.length > 0 ? (
          <>
            <h3 className="font-serif text-2xl font-semibold tracking-[-0.02em]">{comparison.changes.length} bagian berubah</h3>
            <p className="mt-1 text-note text-muted">Yang dicoret ada di berkas pertama. Yang digarisbawahi ada di pembanding.{comparison.renumbered ? " Nomor pasalnya juga bergeser." : ""}</p>
            <ul className="mt-5 divide-y">{comparison.changes.slice(0, MOST).map((change, index) => <Paragraph key={index} change={change} />)}</ul>
            {comparison.changes.length > MOST ? <p className="mt-4 text-body text-muted">Masih ada {comparison.changes.length - MOST} bagian lain. Perbedaannya sebanyak ini biasanya berarti kedua berkas memang dokumen yang berlainan.</p> : null}
          </>
        ) : (
          <>
            <h3 className="font-serif text-2xl font-semibold tracking-[-0.02em]">{comparison?.renumbered ? "Isi pasalnya sama, nomornya bergeser" : "Tulisannya sama"}</h3>
            <p className="mt-1.5 max-w-[66ch] text-body text-pretty">Berkas ikut berubah kalau disimpan ulang, dicetak ke PDF, ditandatangani secara digital, atau dibubuhi e-Meterai. Gambar, tanda tangan, catatan, dan isian formulir tidak ikut dibandingkan, jadi periksa bagian itu dengan mata.</p>
          </>
        )}
      </section>
    </>
  );
}

export function Verdict({ file, other }: { file: Loaded; other: Other }) {
  const same = file.digest === other.digest;
  const Icon = same ? ShieldCheck : ShieldAlert;
  const what = other.kind === "CERTIFICATE" ? "sertifikatnya" : "kode yang Anda masukkan";
  return (
    <section aria-label="Hasil pencocokan" className={cn("glass mt-5 rounded-3xl p-5 sm:p-8", same ? "border-fair/50" : "border-high/50")}>
      <div className="flex items-start gap-4 max-sm:flex-col">
        <Icon className={cn("size-11 shrink-0", same ? "text-fair-ink" : "text-high-ink")} strokeWidth={1.6} aria-hidden="true" />
        <div className="min-w-0" role="status">
          <p className={cn("font-mono text-note font-semibold", same ? "text-fair-ink" : "text-high-ink")}>{same ? "AUTHENTIC • UNMODIFIED" : "TAMPERED • HASH MISMATCH"}</p>
          <h2 className="mt-1 font-serif text-[2rem] leading-tight font-medium tracking-[-0.025em]">{same ? (other.kind === "FILE" ? "Kedua berkas identik" : `Berkas ini cocok dengan ${what}`) : other.kind === "FILE" ? "Kedua berkas berbeda" : `Berkas ini tidak cocok dengan ${what}`}</h2>
          {same ? <p className="mt-2 max-w-[66ch] text-body text-pretty text-muted">Isinya sama sampai byte terakhir{other.kind === "FILE" ? ", walaupun nama berkasnya bisa berbeda" : ""}. Ini tidak membuktikan siapa yang menandatanganinya.</p>
          : other.kind === "FILE" ? null
          : <p className="mt-2 max-w-[66ch] text-body text-pretty text-muted">Berkasnya pernah berubah sejak kode itu dicatat, atau ini memang berkas lain. Kalau Anda masih menyimpan berkas aslinya, masukkan sebagai pembanding untuk melihat bagian yang berubah.</p>}
        </div>
      </div>
      {!same && other.kind === "FILE" ? <Differences before={file} after={other} /> : null}
    </section>
  );
}
