"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { exampleValues, partySections, SIGNING, startValues, templateOf, TEMPLATES, type Values } from "@/lib/agreement/templates";

/** The parties and the signing stay the same when somebody changes to another kind of agreement. */
const SHARED = new Set([...partySections(TEMPLATES[0]!), SIGNING].flatMap((section) => section.fields).map((field) => field.id));
const only = (values: Values, shared: boolean): Values => Object.fromEntries(Object.entries(values).filter(([id]) => SHARED.has(id) === shared));

type BuilderState = { template: string; shared: Values; own: Record<string, Values>; choose: (template: string) => void; set: (id: string, value: string) => void; example: () => void; clear: () => void; /** Opens a draft from the archive. */ load: (template: string, values: Values) => void };

/** Kept in the storage of the tab: a reload loses nothing, and closing the tab removes it. Names and addresses should not stay on a shared computer. */
export const useBuilder = create<BuilderState>()(
  persist(
    (set) => ({
      template: TEMPLATES[0]!.id,
      shared: {},
      own: {},
      choose: (template) => set({ template }),
      set: (id, value) => set((state) => (SHARED.has(id) ? { shared: { ...state.shared, [id]: value } } : { own: { ...state.own, [state.template]: { ...state.own[state.template], [id]: value } } })),
      example: () => set((state) => {
        const values = exampleValues(templateOf(state.template));
        return { shared: only(values, true), own: { ...state.own, [state.template]: only(values, false) } };
      }),
      load: (template, values) => set((state) => ({ template: templateOf(template).id, shared: only(values, true), own: { ...state.own, [templateOf(template).id]: only(values, false) } })),
      clear: () => set((state) => ({ shared: {}, own: { ...state.own, [state.template]: {} } })),
    }),
    { name: "deceng-pasal-builder", storage: createJSONStorage(() => sessionStorage), partialize: ({ template, shared, own }) => ({ template, shared, own }) },
  ),
);
export const valuesOf = ({ template, shared, own }: Pick<BuilderState, "template" | "shared" | "own">): Values => ({ ...startValues(templateOf(template)), ...shared, ...own[template] });
