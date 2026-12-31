"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { SaveButton } from "@/components/archive/save-button";
import { Reader } from "@/components/reader/reader";
import { saveReport } from "@/lib/cloud/client";
import { reportOf } from "@/lib/cloud/records";
import { wordsOf } from "@/lib/contract/segment";
import { sampleOf } from "@/lib/samples";
import { SITE } from "@/lib/site";
import { useReader, type OwnDocument } from "@/stores/reader";
import { Assess } from "./assess";
import { Start } from "./start";

const number = new Intl.NumberFormat("id-ID");

function Own({ own }: { own: OwnDocument }) {
  const router = useRouter();
  const words = wordsOf(own.contract);
  const audit = own.judged ?? own.rules;
  function correct() {
    useReader.getState().correct();
    router.push("/");
  }
  return (
    <Reader contract={own.contract} audit={audit} name={own.name} offer={<><Assess own={own} /><div className="mt-4 empty:hidden"><SaveButton key={`${audit.source}${own.kind}${own.side}`} what="Yang disimpan hanya skor, catatan, dan kutipan pendek, bukan kontraknya." onSave={(person) => saveReport(reportOf(own.contract, audit, own.kind, own.side), person)} /></div></>}>
      <p>{own.pages ? `${own.name}, ${own.pages} halaman. ` : ""}{number.format(own.contract.clauses.length)} bagian, {number.format(words)} kata, sekitar {number.format(Math.max(1, Math.round(words / 200)))} menit membaca. <button type="button" onClick={correct} className="font-semibold text-ink underline decoration-line-strong underline-offset-4">Perbaiki teksnya</button></p>
      {own.seen ? <p className="mt-2 rounded-2xl border border-line-strong bg-raised px-4 py-3 text-ink">{own.blurred ? "Gambarnya sulit dibaca, jadi banyak huruf mungkin salah. Foto ulang dengan cahaya yang rata, atau perbaiki teksnya." : "Teks ini dibaca dari gambar, jadi bisa ada huruf atau angka yang salah. Cocokkan dengan kertas aslinya."}</p> : null}
    </Reader>
  );
}

/** Shows what the address names: a sample, the document of the visitor, or the start page. */
export function Desk() {
  const search = useSearchParams();
  const own = useReader((state) => state.own);
  const sample = sampleOf(search.get("contoh") ?? undefined);
  const mine = search.has("dokumen");
  const title = sample?.name ?? (mine && own ? own.name : null);
  useEffect(() => {
    const wanted = title ? `${title} | ${SITE.name}` : `${SITE.name}: ${SITE.tagline.toLowerCase()}`;
    const apply = () => {
      if (document.title !== wanted) document.title = wanted;
    };
    apply();
    // Next.js puts the title of the page into the head once more after it has started, which would undo this one.
    const watcher = new MutationObserver(apply);
    watcher.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watcher.disconnect();
  }, [title]);

  if (sample) {
    return (
      <Reader key={sample.slug} contract={sample.contract} audit={sample.audit} name={sample.name}>
        <p>Kontrak contoh dengan nama dan alamat rekaan, dinilai dari sisi {sample.you}. Catatannya merujuk aturan yang berlaku per 31 Desember 2026 dan belum ditinjau oleh advokat.</p>
      </Reader>
    );
  }
  return mine && own ? <Own own={own} /> : <Start lost={mine} />;
}
