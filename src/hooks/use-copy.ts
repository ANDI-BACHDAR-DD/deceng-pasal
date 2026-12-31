"use client";

import { useEffect, useRef, useState } from "react";

/** Copies a text and says so for two seconds. "FAILED" when the browser refuses, so that nobody pastes something old. */
export function useCopy(): { state: "IDLE" | "COPIED" | "FAILED"; copy: (text: string) => Promise<void> } {
  const [state, setState] = useState<"IDLE" | "COPIED" | "FAILED">("IDLE");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy(text: string) {
    clearTimeout(timer.current);
    setState(await navigator.clipboard.writeText(text).then(() => "COPIED" as const, () => "FAILED" as const));
    timer.current = setTimeout(() => setState("IDLE"), 2200);
  }
  return { state, copy };
}
