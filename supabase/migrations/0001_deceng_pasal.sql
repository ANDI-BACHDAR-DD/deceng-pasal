-- Deceng Pasal: the optional archive of reports and drafts. The app works without it.
-- Everything sits in its own schema, so the app can share a Supabase project, and with it the accounts, with the other Deceng apps.
-- Uploaded files never come here, and neither does the text of a contract that somebody checked.

create schema if not exists deceng_pasal;

create table deceng_pasal.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text check (char_length(email) <= 320),
  created_at timestamptz not null default now()
);

-- What was found in a contract. The findings hold the short quotes that they are about, with names and numbers taken out on the device.
create table deceng_pasal.contract_audits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references deceng_pasal.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  kind text not null check (kind in ('EMPLOYMENT', 'RENT', 'SERVICE', 'LOAN', 'OTHER')),
  side text not null check (char_length(side) <= 120),
  source text not null check (source in ('RULES', 'AI')),
  -- Empty when the fixed rules found nothing, because that is not the same as a full score.
  score smallint check (score between 0 and 100),
  summary text not null check (char_length(summary) <= 4000),
  clauses smallint not null check (clauses between 0 and 1000),
  findings jsonb not null check (jsonb_typeof(findings) = 'array' and jsonb_array_length(findings) <= 300 and octet_length(findings::text) <= 400000),
  created_at timestamptz not null default now()
);
create index contract_audits_owner_idx on deceng_pasal.contract_audits (owner_id, created_at desc);

-- What was typed into the builder, without the numbers of ID cards.
create table deceng_pasal.generated_agreements (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references deceng_pasal.profiles (id) on delete cascade,
  template text not null check (template in ('freelance', 'sewa', 'pinjaman', 'jual-beli', 'nda')),
  title text not null check (char_length(title) between 1 and 200),
  content jsonb not null check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 60000 and not content ?| array['firstId', 'secondId']),
  created_at timestamptz not null default now()
);
create index generated_agreements_owner_idx on deceng_pasal.generated_agreements (owner_id, created_at desc);

create function deceng_pasal.limit_rows() returns trigger
  language plpgsql set search_path = ''
  as $$
  declare rows integer;
  begin
    execute pg_catalog.format('select count(*) from deceng_pasal.%I where owner_id = $1', tg_table_name) into rows using new.owner_id;
    if rows >= 200 then
      raise exception 'The archive is full.' using errcode = 'check_violation';
    end if;
    return new;
  end $$;
create trigger limit_rows before insert on deceng_pasal.contract_audits for each row execute function deceng_pasal.limit_rows();
create trigger limit_rows before insert on deceng_pasal.generated_agreements for each row execute function deceng_pasal.limit_rows();

-- Every row belongs to one account, and only that account can see or remove it. Nothing is ever changed, so nobody may update.
alter table deceng_pasal.profiles enable row level security;
alter table deceng_pasal.contract_audits enable row level security;
alter table deceng_pasal.generated_agreements enable row level security;
create policy own_select on deceng_pasal.profiles for select to authenticated using (id = (select auth.uid()));
create policy own_insert on deceng_pasal.profiles for insert to authenticated with check (id = (select auth.uid()) and email is not distinct from ((select auth.jwt()) ->> 'email'));
create policy own_remove on deceng_pasal.profiles for delete to authenticated using (id = (select auth.uid()));
create policy own_select on deceng_pasal.contract_audits for select to authenticated using (owner_id = (select auth.uid()));
create policy own_insert on deceng_pasal.contract_audits for insert to authenticated with check (owner_id = (select auth.uid()));
create policy own_remove on deceng_pasal.contract_audits for delete to authenticated using (owner_id = (select auth.uid()));
create policy own_select on deceng_pasal.generated_agreements for select to authenticated using (owner_id = (select auth.uid()));
create policy own_insert on deceng_pasal.generated_agreements for insert to authenticated with check (owner_id = (select auth.uid()));
create policy own_remove on deceng_pasal.generated_agreements for delete to authenticated using (owner_id = (select auth.uid()));

grant usage on schema deceng_pasal to authenticated;
revoke all on all tables in schema deceng_pasal from public, anon, authenticated;
revoke all on all functions in schema deceng_pasal from public, anon, authenticated;
grant select, delete, insert (id, email) on deceng_pasal.profiles to authenticated;
grant select, delete, insert (title, kind, side, source, score, summary, clauses, findings) on deceng_pasal.contract_audits to authenticated;
grant select, delete, insert (template, title, content) on deceng_pasal.generated_agreements to authenticated;

-- The Data API of Supabase serves the public schema. These views are the door to the schema behind it. They run with the rights of whoever asks,
-- so the policies decide, and no setting of the project has to change.
create view public.deceng_pasal_profiles with (security_invoker = true) as select id, email, created_at from deceng_pasal.profiles;
create view public.deceng_pasal_contract_audits with (security_invoker = true) as select id, title, kind, side, source, score, summary, clauses, findings, created_at from deceng_pasal.contract_audits;
create view public.deceng_pasal_generated_agreements with (security_invoker = true) as select id, template, title, content, created_at from deceng_pasal.generated_agreements;
revoke all on public.deceng_pasal_profiles, public.deceng_pasal_contract_audits, public.deceng_pasal_generated_agreements from public, anon, authenticated;
grant select, delete, insert (id, email) on public.deceng_pasal_profiles to authenticated;
grant select, delete, insert (title, kind, side, source, score, summary, clauses, findings) on public.deceng_pasal_contract_audits to authenticated;
grant select, delete, insert (template, title, content) on public.deceng_pasal_generated_agreements to authenticated;
