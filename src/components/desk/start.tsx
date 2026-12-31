import { Specimen } from "./specimen";
import { IntakeLoader } from "@/components/loaders";
import { Samples } from "./samples";

export function Start({ lost = false }: { lost?: boolean }) {
  return (
    <div className="pt-9 sm:pt-14 lg:pt-16">
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
        <div>
          <h1 className="max-w-[11ch] font-serif text-[3.25rem] leading-[0.95] font-medium tracking-[-0.045em] text-balance sm:text-7xl xl:text-[5.25rem]">Baca kontrak sebelum tanda tangan</h1>
          <p className="mt-5 max-w-[50ch] text-[1.0625rem] leading-relaxed text-pretty text-muted">Buka kontrak kerja, sewa, jasa, atau pinjaman. Deceng Pasal menandai pasal yang memberatkan, menjelaskan alasannya, dan menyiapkan kalimat untuk merundingkannya.</p>
          {lost ? <p role="status" className="mt-5 max-w-[50ch] rounded-2xl border border-line-strong bg-raised px-4 py-3 text-body">Dokumen Anda hanya ada di memori tab, jadi hilang setelah halaman dimuat ulang. Buka lagi berkasnya di sini.</p> : null}
          <div className="mt-8 max-w-[38rem]"><IntakeLoader /></div>
        </div>
        <Specimen />
      </div>
      <Samples />
    </div>
  );
}
