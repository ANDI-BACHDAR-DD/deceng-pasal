"use client";

import { Download, Share, SquarePlus } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useInstall } from "@/stores/install";

type Platform = "installed" | "ios" | "other";

function platform(): Platform {
  if (window.matchMedia("(display-mode: standalone)").matches) return "installed";
  // iPads present themselves as Macs, but Macs have no touch screen.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "other";
}

/** Shows only where installing is possible: with one tap where the browser offers it, with directions on an iPhone or iPad. */
export function InstallButton({ className }: { className?: string }) {
  const [help, setHelp] = useState(false);
  const prompt = useInstall((state) => state.prompt);
  const where = useSyncExternalStore(() => () => undefined, platform, (): Platform => "installed");
  if (where === "installed" || (!prompt && where !== "ios")) return null;

  async function install() {
    if (!prompt) return setHelp(true);
    await prompt.prompt();
    await prompt.userChoice;
    useInstall.getState().setPrompt(null);
  }

  return (
    <>
      <Button size="sm" className={className} onClick={() => void install()}><Download />Pasang di perangkat</Button>
      <Panel open={help} onOpenChange={setHelp} title="Pasang di layar utama" description="Deceng Pasal lalu bisa dibuka seperti aplikasi lain, dengan atau tanpa internet.">
        <ol className="mt-2 space-y-4 text-body">
          <li className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-raised-2"><Share className="size-5" strokeWidth={1.75} /></span>Ketuk tombol Bagikan di Safari</li>
          <li className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-raised-2"><SquarePlus className="size-5" strokeWidth={1.75} /></span>Pilih Tambah ke Layar Utama</li>
        </ol>
      </Panel>
    </>
  );
}
