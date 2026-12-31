"use client";

import { Calculator, FilePen, Fingerprint, ScanText } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const PAGES = [
  { href: "/", name: "Periksa", icon: ScanText },
  { href: "/builder", name: "Buat", icon: FilePen },
  { href: "/calculator", name: "Hitung", icon: Calculator },
  { href: "/verify", name: "Cocokkan", icon: Fingerprint },
] as const;

export function TopNav() {
  const here = usePathname();
  return (
    <nav aria-label="Halaman" className="max-md:hidden">
      <ul className="flex gap-1">
        {PAGES.map(({ href, name }) => (
          <li key={href}><Link href={href} aria-current={here === href ? "page" : undefined} className={cn("flex min-h-10 items-center rounded-full px-4 text-note font-semibold transition-colors", here === href ? "bg-raised-2 text-ink" : "text-muted hover:text-ink")}>{name}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
/** On a phone the pages lie where the thumb is. */
export function Dock() {
  const here = usePathname();
  return (
    <nav aria-label="Halaman" data-screen className="fixed inset-x-0 bottom-0 z-40 border-t bg-canvas/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {PAGES.map(({ href, name, icon: Icon }) => (
          <li key={href}><Link href={href} aria-current={here === href ? "page" : undefined} className={cn("flex min-h-15 flex-col items-center justify-center gap-1 text-xs font-semibold", here === href ? "text-gold-ink" : "text-muted")}><Icon className="size-5" strokeWidth={here === href ? 2.2 : 1.8} aria-hidden="true" />{name}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
