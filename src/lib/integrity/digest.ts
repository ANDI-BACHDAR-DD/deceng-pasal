"use client";

const HEX = /^[0-9a-f]{64}$/;

/** The SHA-256 of a file, worked out by the browser itself. */
export async function digestOf(bytes: BufferSource): Promise<string> {
  // Browsers offer it on secure pages only.
  if (!globalThis.crypto?.subtle) throw new Error("No Web Crypto on this page");
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Eight groups of eight, so that two people can read a digest to each other. */
export const groupsOf = (digest: string): string[] => digest.match(/.{8}/g) ?? [];

/** Finds the digest in what somebody pasted: with spaces, in capitals, as a link, or as the output of shasum or certutil. */
export function readDigest(text: string): string | null {
  const alone = text.replace(/\s+/g, "").toLowerCase();
  if (HEX.test(alone)) return alone;
  const inside = /(?:^|[^0-9a-f])((?:[0-9a-f]{64})|(?:[0-9a-f]{8}\s+){7}[0-9a-f]{8})(?![0-9a-f])/i.exec(text)?.[1];
  return inside ? inside.replace(/\s+/g, "").toLowerCase() : null;
}

/** The place of the first byte in which two files differ, counted from 1. Null for the same content. */
export function firstDifference(a: ArrayBuffer, b: ArrayBuffer): number | null {
  const one = new Uint8Array(a);
  const two = new Uint8Array(b);
  const shorter = Math.min(one.length, two.length);
  for (let at = 0; at < shorter; at += 1) if (one[at] !== two[at]) return at + 1;
  return one.length === two.length ? null : shorter + 1;
}
