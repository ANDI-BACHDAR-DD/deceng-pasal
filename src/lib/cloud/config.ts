/** The archive is switched on by two public values. Without them the app shows no trace of it. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const cloudConfigured = SUPABASE_URL !== "" && SUPABASE_KEY !== "";
