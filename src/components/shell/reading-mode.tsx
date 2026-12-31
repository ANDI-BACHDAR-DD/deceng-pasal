"use client";

import { Moon, Sun } from "lucide-react";
import { setDaylight, useDaylight } from "@/hooks/use-look";

/** Warm ivory for reading in daylight, obsidian for the evening. */
export function ReadingMode() {
  const daylight = useDaylight();
  return (
    <button type="button" aria-pressed={daylight} aria-label="Mode baca siang" onClick={() => setDaylight(!daylight)} className="flex min-h-10 items-center gap-2 rounded-full border border-line-strong bg-raised px-3 text-note font-semibold text-muted transition-colors hover:text-ink">
      {daylight ? <Moon className="size-4" strokeWidth={1.9} aria-hidden="true" /> : <Sun className="size-4" strokeWidth={1.9} aria-hidden="true" />}
      <span className="max-sm:hidden">{daylight ? "Mode malam" : "Mode baca siang"}</span>
    </button>
  );
}
