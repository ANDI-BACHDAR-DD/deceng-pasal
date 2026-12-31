"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Reader } from "@/components/reader/reader";
import { wordsOf } from "@/lib/contract/segment";
import { sampleOf } from "@/lib/samples";
import { SITE } from "@/lib/site";
import { useReader } from "@/stores/reader";
import { Start } from "./start";

const number = new Intl.NumberFormat("id-ID");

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
  if (mine && own) {
    const words = wordsOf(own.contract);
    return (
      <Reader contract={own.contract} audit={null} name={own.name}>
        <p>{own.pages ? `${own.name}, ${own.pages} halaman. ` : ""}{number.format(own.contract.clauses.length)} bagian, {number.format(words)} kata, sekitar {number.format(Math.max(1, Math.round(words / 200)))} menit membaca.</p>
        <p className="mt-3 rounded-2xl border border-line-strong bg-raised px-4 py-3 text-ink"><strong className="font-semibold">Belum dinilai.</strong> Versi ini memecah kontrak Anda menjadi pasal supaya mudah dibaca. Penilaian risiko baru tersedia untuk tiga kontrak contoh.</p>
      </Reader>
    );
  }
  return <Start lost={mine} />;
}
