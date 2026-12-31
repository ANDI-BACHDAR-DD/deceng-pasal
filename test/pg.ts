import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

export const USER = "00000000-0000-4000-8000-000000000001";
export const OTHER = "00000000-0000-4000-8000-000000000002";

/** A PostgreSQL in WebAssembly with the parts of Supabase that the migrations use, and the real migrations on top. */
export async function postgres(): Promise<PGlite> {
  const pg = new PGlite();
  await pg.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    create table auth.users (id uuid primary key, email text);
    create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
    insert into auth.users values ('${USER}', '${USER}@example.com'), ('${OTHER}', '${OTHER}@example.com');
  `);
  const folder = new URL("../supabase/migrations/", import.meta.url);
  for (const file of readdirSync(folder).sort()) await pg.exec(readFileSync(new URL(file, folder), "utf8"));
  return pg;
}
/** Runs one statement as a signed-in person, or as nobody in particular. */
export async function as<T = Record<string, unknown>>(pg: PGlite, user: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  return pg.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [user ? JSON.stringify({ sub: user, email: `${user}@example.com` }) : ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}
