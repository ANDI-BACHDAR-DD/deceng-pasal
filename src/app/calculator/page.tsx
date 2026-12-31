import type { Metadata } from "next";
import { LabourCalculator } from "@/components/calculator/calculator";

export const metadata: Metadata = { title: "Hitung kompensasi dan pesangon", description: "Hitung uang kompensasi PKWT, pesangon, uang penghargaan masa kerja, dan penggantian hak menurut UU 27/2026, lengkap dengan rumus dan pasalnya." };

export default function Page() {
  return (
    <div className="pt-9 sm:pt-12">
      <h1 className="max-w-[16ch] font-serif text-[2.75rem] leading-[0.98] font-medium tracking-[-0.04em] text-balance sm:text-6xl">Berapa hak Anda saat kontrak berakhir</h1>
      <p className="mt-4 max-w-[56ch] text-[1.0625rem] leading-relaxed text-pretty text-muted">Isi upah dan lama bekerja. Setiap angka disertai rumus dan pasalnya, supaya bisa Anda cocokkan dengan hitungan perusahaan.</p>
      <LabourCalculator />
    </div>
  );
}
