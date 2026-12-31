"use client";

import { create } from "zustand";
import type { Contract } from "@/lib/contract/types";

export type OwnDocument = { name: string; /** Null for pasted text. */ pages: number | null; contract: Contract };

/** The document of the visitor. It lives in the memory of this tab and nowhere else, so it is gone after a reload. */
export const useReader = create<{ own: OwnDocument | null; open: (own: OwnDocument) => void }>((set) => ({ own: null, open: (own) => set({ own }) }));
