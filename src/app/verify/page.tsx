import type { Metadata } from "next";
import { VerifierLoader } from "@/components/loaders";

export const metadata: Metadata = { title: "Cocokkan dokumen", description: "Catat sidik jari SHA-256 sebuah PDF, unduh sertifikatnya, dan bandingkan dua berkas untuk melihat pasal mana yang berubah. Semuanya di perangkat Anda." };

export default function Page() {
  return (
    <div className="pt-9 sm:pt-12">
      <h1 className="max-w-[17ch] font-serif text-[2.75rem] leading-[0.98] font-medium tracking-[-0.04em] text-balance sm:text-6xl">Pastikan kontraknya masih sama</h1>
      <p className="mt-4 max-w-[60ch] text-[1.0625rem] leading-relaxed text-pretty text-muted">Setiap PDF punya sidik jari SHA-256. Catat setelah semua pihak menandatangani, lalu cocokkan kapan saja. Kalau isinya berubah, Anda melihat pasal yang mana.</p>
      <VerifierLoader />
    </div>
  );
}
