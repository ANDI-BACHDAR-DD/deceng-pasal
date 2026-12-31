"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { cloudConfigured, SUPABASE_KEY, SUPABASE_URL } from "./config";
import { storedDraft, storedReport, type Draft, type Report, type StoredDraft, type StoredReport } from "./records";

export const SESSION_KEY = "deceng-pasal-auth";
/** Set when somebody asked for a link to choose a new password. */
export const RESET_KEY = "deceng-pasal-reset";
const PROFILES = "deceng_pasal_profiles";
const REPORTS = "deceng_pasal_contract_audits";
const DRAFTS = "deceng_pasal_generated_agreements";

let client: Promise<SupabaseClient> | null = null;
/** Loaded on demand: whoever has no account never downloads the client and never contacts the account server. */
export function cloud(): Promise<SupabaseClient> {
  if (!cloudConfigured) return Promise.reject(new Error("The archive is not connected on this site."));
  client ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: SESSION_KEY, flowType: "pkce", detectSessionInUrl: false, persistSession: true, autoRefreshToken: true } }));
  client.catch(() => (client = null));
  return client;
}

/** Whether the project has Google switched on, so that no button leads to an error page. */
export async function googleEnabled(): Promise<boolean> {
  try {
    const settings = (await (await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })).json()) as { external?: { google?: boolean } };
    return settings.external?.google === true;
  } catch {
    return false;
  }
}

export class ArchiveFull extends Error {}
type Answer = { error: { code?: string; message: string } | null };
function check({ error }: Answer): void {
  if (!error) return;
  if (error.code === "23514" && error.message.includes("archive is full")) throw new ArchiveFull(error.message);
  throw new Error(error.message);
}

export type Person = { id: string; email: string | null };
export async function whoIsIn(): Promise<Person | null> {
  const { data } = await (await cloud()).auth.getSession();
  return data.session ? { id: data.session.user.id, email: data.session.user.email ?? null } : null;
}

async function put(view: typeof REPORTS | typeof DRAFTS, row: Record<string, unknown>, person: Person): Promise<void> {
  const base = await cloud();
  const { data, error } = await base.from(PROFILES).select("id").eq("id", person.id).maybeSingle();
  check({ error });
  // Two tabs may do this at the same moment. Then the second one finds it done.
  if (!data) {
    const made = await base.from(PROFILES).insert({ id: person.id, email: person.email });
    if (made.error?.code !== "23505") check(made);
  }
  check(await base.from(view).insert(row));
}
export const saveReport = (row: Report, person: Person): Promise<void> => put(REPORTS, row, person);
export const saveDraft = (row: Draft, person: Person): Promise<void> => put(DRAFTS, row, person);

export type Archive = { reports: StoredReport[]; drafts: StoredDraft[] };
export async function readArchive(): Promise<Archive> {
  const base = await cloud();
  const [reports, drafts] = await Promise.all([base.from(REPORTS).select("*").order("created_at", { ascending: false }), base.from(DRAFTS).select("*").order("created_at", { ascending: false })]);
  check(reports);
  check(drafts);
  // A row that an older or newer version of the app wrote differently is left out instead of breaking the page.
  return { reports: (reports.data ?? []).flatMap((row) => storedReport.safeParse(row).data ?? []), drafts: (drafts.data ?? []).flatMap((row) => storedDraft.safeParse(row).data ?? []) };
}
export const removeReport = async (id: string): Promise<void> => check(await (await cloud()).from(REPORTS).delete().eq("id", id));
export const removeDraft = async (id: string): Promise<void> => check(await (await cloud()).from(DRAFTS).delete().eq("id", id));
/** Empties the archive on the server. The account also belongs to the other Deceng apps and stays. */
export const eraseArchive = async (person: Person): Promise<void> => check(await (await cloud()).from(PROFILES).delete().eq("id", person.id));
