import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// `text-note` is a size of this app, so tailwind-merge has to know that it may stand next to a text colour.
const merge = extendTailwindMerge({ extend: { classGroups: { "font-size": ["text-note", "text-body"] } } });

export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs));
}

/** The one spring of the app. Everything that moves because of a hand uses it. */
export const SPRING = { type: "spring", stiffness: 340, damping: 28 } as const;
