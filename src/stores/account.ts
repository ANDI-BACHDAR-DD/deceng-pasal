"use client";

import { create } from "zustand";
import { cloud, whoIsIn, type Person } from "@/lib/cloud/client";

type AccountState = { /** UNKNOWN until the browser has been asked. */ person: Person | null | "UNKNOWN"; refresh: () => Promise<Person | null>; signOut: () => Promise<void> };
export const useAccount = create<AccountState>((set) => ({
  person: "UNKNOWN",
  refresh: async () => {
    const person = await whoIsIn().catch(() => null);
    set({ person });
    return person;
  },
  signOut: async () => {
    // Only this device. Other devices stay signed in.
    await (await cloud()).auth.signOut({ scope: "local" });
    set({ person: null });
  },
}));
