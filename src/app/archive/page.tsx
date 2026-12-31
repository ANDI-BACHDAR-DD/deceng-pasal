import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArchiveLoader } from "@/components/loaders";
import { cloudConfigured } from "@/lib/cloud/config";

export const metadata: Metadata = { title: "Arsip", description: "Laporan pemeriksaan dan rancangan perjanjian yang Anda simpan." };

export default function Page() {
  if (!cloudConfigured) notFound();
  return (
    <div className="pt-9 sm:pt-12">
      <h1 className="font-serif text-[2.75rem] leading-[0.98] font-medium tracking-[-0.04em] sm:text-6xl">Arsip Anda</h1>
      <Suspense><ArchiveLoader /></Suspense>
    </div>
  );
}
