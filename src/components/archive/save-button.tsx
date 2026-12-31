"use client";

import { Archive, Check, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArchiveFull, type Person } from "@/lib/cloud/client";
import { cloudConfigured } from "@/lib/cloud/config";
import { useAccount } from "@/stores/account";

type State = "IDLE" | "BUSY" | "DONE" | "OUT" | "FULL" | "FAILED";
const link = "font-semibold text-ink underline decoration-line-strong underline-offset-4";

/** Puts one thing into the archive, and only when somebody presses it. Not there at all on a site without an archive. */
export function SaveButton({ what, onSave }: { /** What goes along and what does not. */ what: string; onSave: (person: Person) => Promise<void> }) {
  const [state, setState] = useState<State>("IDLE");
  if (!cloudConfigured) return null;
  async function press() {
    setState("BUSY");
    try {
      const person = await useAccount.getState().refresh();
      if (!person) return setState("OUT");
      await onSave(person);
      setState("DONE");
    } catch (problem) {
      setState(problem instanceof ArchiveFull ? "FULL" : "FAILED");
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button size="sm" disabled={state === "BUSY" || state === "DONE"} onClick={() => void press()}>{state === "BUSY" ? <LoaderCircle className="animate-spin" /> : state === "DONE" ? <Check /> : <Archive />}{state === "DONE" ? "Tersimpan" : "Simpan ke arsip"}</Button>
      <p aria-live="polite" className="min-w-0 flex-1 basis-56 text-note text-pretty text-muted">
        {state === "OUT" ? <><Link href="/archive" className={link}>Masuk dulu</Link>, lalu simpan lagi. Isinya tetap ada di tab ini.</>
        : state === "DONE" ? <Link href="/archive" className={link}>Buka arsip</Link>
        : state === "FULL" ? <>Arsip sudah berisi 200. <Link href="/archive" className={link}>Hapus yang lama</Link> dulu.</>
        : state === "FAILED" ? "Belum tersimpan. Periksa koneksi internet, lalu coba lagi."
        : what}
      </p>
    </div>
  );
}
