"use client";

import { useSyncExternalStore } from "react";

/** The reading mode lives as an attribute on <html>, where a script sets it before the first paint. */
const CANVAS = { light: "#f3ecdd", dark: "#07090e" };

function subscribe(listener: () => void): () => void {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
export const useDaylight = (): boolean => useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === "light", () => false);

export function setDaylight(on: boolean): void {
  const theme = on ? "light" : "dark";
  const change = () => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CANVAS[theme]);
  };
  if (document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(change);
  else change();
  try {
    localStorage.setItem("deceng-pasal-theme", theme);
  } catch {
    // Private windows may refuse storage. The choice then lasts until the page closes.
  }
}
