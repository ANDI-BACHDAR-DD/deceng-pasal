"use client";

import { create } from "zustand";

/** Chrome, Edge and Samsung Internet hand this over when the app can be installed. */
export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
export const useInstall = create<{ prompt: InstallPromptEvent | null; setPrompt: (prompt: InstallPromptEvent | null) => void }>((set) => ({ prompt: null, setPrompt: (prompt) => set({ prompt }) }));
