"use client";

import { MotionConfig } from "framer-motion";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { SITE } from "@/lib/site";
import { Dock, TopNav } from "./nav";
import { InstallButton } from "./install";
import { ReadingMode } from "./reading-mode";
import { Runtime } from "./runtime";

const link = "font-semibold text-muted underline decoration-line-strong underline-offset-4 hover:text-ink";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <Runtime />
      <div aria-hidden="true" className="ambient pointer-events-none fixed inset-0 -z-10" />
      <a href="#content" className="sr-only z-[70] rounded-xl bg-ink px-4 py-2 text-canvas focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Langsung ke isi</a>
      <div className="flex min-h-dvh flex-col">
        <header data-screen className="sticky top-0 z-40 border-b bg-canvas/75 backdrop-blur-xl">
          <div className="mx-auto flex h-15 max-w-[80rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
            <Link href="/" className="flex items-center gap-2.5 rounded-lg text-[1.0625rem] font-bold tracking-[-0.03em] whitespace-nowrap"><Logo className="size-7 shrink-0" />{SITE.name}</Link>
            <TopNav />
            <div className="flex items-center gap-2"><InstallButton className="max-sm:hidden" /><ReadingMode /></div>
          </div>
        </header>
        <main id="content" className="mx-auto w-full max-w-[80rem] flex-1 px-4 pb-20 sm:px-6 lg:px-10">{children}</main>
        <footer data-screen className="border-t max-md:pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto grid max-w-[80rem] gap-x-14 gap-y-7 px-4 py-9 text-note text-muted sm:px-6 md:grid-cols-[1.6fr_1fr] lg:px-10">
            <div className="max-w-[66ch] space-y-3">
              <p className="font-serif text-lg leading-snug text-ink">{SITE.disclaimer}.</p>
              <p>Berkas, foto, isian perjanjian, dan angka upah Anda diolah di perangkat ini. Berkas dan foto dibaca di memori tab ini, tidak diunggah, dan hilang saat tab ditutup atau dimuat ulang. Hanya kalau Anda menekan “Nilai dengan AI”, isi pasalnya dikirim ke Google Gemini lewat server situs ini, yang tidak menyimpannya.</p>
            </div>
            <div className="space-y-2.5 md:text-right">
              <p>Dirancang dan dibuat oleh<br /><a className={link} href={SITE.author.url} target="_blank" rel="noreferrer">{SITE.author.name}</a></p>
              <p className="flex flex-wrap gap-x-5 gap-y-1 md:justify-end"><a className={link} href={SITE.author.linkedin} target="_blank" rel="noreferrer">LinkedIn</a><a className={link} href={SITE.repository} target="_blank" rel="noreferrer">Kode sumber</a></p>
              <InstallButton className="sm:hidden" />
            </div>
          </div>
        </footer>
      </div>
      <Dock />
    </MotionConfig>
  );
}
