"use client";

import { create } from "zustand";
import { contextOf, kindOf, rolesOf } from "@/lib/audit/context";
import { auditOffline } from "@/lib/audit/offline";
import { segment } from "@/lib/contract/segment";
import type { Audit, Contract, Kind } from "@/lib/contract/types";

type Source = { name: string; text: string; /** Null for pasted text. */ pages: number | null; seen: boolean; blurred: boolean };
export type OwnDocument = Source & { contract: Contract; kind: Kind; side: string; /** What the fixed rules found, at once and on the device. */ rules: Audit; /** What the AI found, if the visitor has asked it. */ judged: Audit | null };

const judge = (contract: Contract, kind: Kind) => ({ kind, side: rolesOf(contract, kind).weak, rules: auditOffline(contract, contextOf(contract, kind)), judged: null });

type ReaderState = {
  own: OwnDocument | null;
  /** Text that waits in the field for pasting, because the visitor wants to correct it. */
  draft: string | null;
  open: (source: Source) => void;
  setKind: (kind: Kind) => void;
  setSide: (side: string) => void;
  /** Keeps the answer only if it still belongs to the contract that is open. */
  setJudged: (contract: Contract, judged: Audit | null) => void;
  correct: () => void;
};

/** The document of the visitor. It lives in the memory of this tab and nowhere else, so it is gone after a reload. */
export const useReader = create<ReaderState>((set) => ({
  own: null,
  draft: null,
  open: (source) => {
    const contract = segment(source.text);
    set({ own: { ...source, contract, ...judge(contract, kindOf(contract)) }, draft: null });
  },
  setKind: (kind) => set(({ own }) => (own ? { own: { ...own, ...judge(own.contract, kind) } } : {})),
  setSide: (side) => set(({ own }) => (own ? { own: { ...own, side, judged: null } } : {})),
  setJudged: (contract, judged) => set(({ own }) => (own && own.contract === contract ? { own: { ...own, judged } } : {})),
  correct: () => set(({ own }) => ({ draft: own?.text ?? null })),
}));
