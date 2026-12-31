import type { Metadata } from "next";
import { BuilderLoader } from "@/components/loaders";

export const metadata: Metadata = { title: "Buat perjanjian yang seimbang", description: "Lima templat perjanjian yang adil bagi kedua pihak: freelance, sewa, pinjam meminjam, jual beli, dan kerahasiaan. Unduh sebagai PDF dengan kotak e-Meterai." };

export default function Page() {
  return (
    <div className="pt-9 sm:pt-12">
      <h1 className="max-w-[16ch] font-serif text-[2.75rem] leading-[0.98] font-medium tracking-[-0.04em] text-balance sm:text-6xl">Buat perjanjian yang seimbang</h1>
      <p className="mt-4 max-w-[58ch] text-[1.0625rem] leading-relaxed text-pretty text-muted">Pilih jenisnya dan isi yang Anda tahu. Yang belum terisi menjadi garis titik-titik untuk ditulis tangan.</p>
      <BuilderLoader />
    </div>
  );
}
