-- Run this whole file once in the Supabase SQL Editor.
-- The frontend uses the anon key and does not use Supabase Auth.
-- Activity data is publicly readable. Do not store private data here.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.chat_messages (
 id uuid primary key default gen_random_uuid(),
 kind text not null,
 author text not null,
 data jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

do $$
declare
 t text;
begin
 foreach t in array array[
  'garden_items',
  'post_letters',
  'arcade_scores',
  'library_notes',
  'discovered_constellations',
  'cafe_tracks',
  'player_settings'
 ]
 loop
  execute format(
   'create table if not exists public.%I (
    id uuid primary key default gen_random_uuid(),
    kind text not null,
    author text not null,
    data jsonb not null default ''{}''::jsonb,
    created_at timestamptz not null default now()
   )',
   t
  );
 end loop;

 foreach t in array array[
  'chat_messages',
  'garden_items',
  'post_letters',
  'arcade_scores',
  'library_notes',
  'discovered_constellations',
  'cafe_tracks',
  'player_settings'
 ]
 loop
  execute format(
   'create index if not exists %I on public.%I (kind, created_at desc)',
   t || '_kind_created_idx',
   t
  );
  execute format('alter table public.%I enable row level security', t);
  execute format(
   'grant select, insert, update, delete on table public.%I to anon, authenticated',
   t
  );

  execute format('drop policy if exists %I on public.%I', t || '_read', t);
  execute format(
   'create policy %I on public.%I for select to anon, authenticated using (true)',
   t || '_read',
   t
  );

  execute format('drop policy if exists %I on public.%I', t || '_insert', t);
  execute format(
   'create policy %I on public.%I for insert to anon, authenticated with check (author in (''alinur'', ''nailee''))',
   t || '_insert',
   t
  );

  execute format('drop policy if exists %I on public.%I', t || '_update', t);
  execute format(
   'create policy %I on public.%I for update to anon, authenticated using (true) with check (author in (''alinur'', ''nailee''))',
   t || '_update',
   t
  );

  execute format('drop policy if exists %I on public.%I', t || '_delete', t);
  execute format(
   'create policy %I on public.%I for delete to anon, authenticated using (true)',
   t || '_delete',
   t
  );
 end loop;
end;
$$;

grant usage on schema public to anon, authenticated;

-- Player passwords are checked only through login_player; clients cannot read this table.
create table if not exists public.player_accounts (
 username text primary key check (username in ('alinur', 'nailee')),
 password_hash text not null,
 outfit text not null default 'Hoodie',
 updated_at timestamptz not null default now()
);

alter table public.player_accounts enable row level security;
revoke all on table public.player_accounts from public, anon, authenticated;

create or replace function public.login_player(p_username text, p_password text)
returns table(username text, outfit text)
language sql
security definer
set search_path = ''
as $$
 select a.username, a.outfit
 from public.player_accounts as a
 where pg_catalog.lower(a.username) = pg_catalog.lower(pg_catalog.btrim(p_username))
   and a.password_hash = extensions.crypt(p_password, a.password_hash)
 limit 1
$$;

revoke all on function public.login_player(text, text) from public, anon, authenticated;
grant execute on function public.login_player(text, text) to anon, authenticated;

-- Private bucket; the app downloads tracks through the Supabase client.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cafe-audio', 'cafe-audio', false, 20971520, null)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists town_cafe_audio_read on storage.objects;
create policy town_cafe_audio_read
on storage.objects for select to anon, authenticated
using (bucket_id = 'cafe-audio' and name ~* '[.]mp3$');

drop policy if exists town_cafe_audio_upload on storage.objects;
create policy town_cafe_audio_upload
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'cafe-audio' and name ~* '[.]mp3$');

drop policy if exists town_cafe_audio_delete on storage.objects;
create policy town_cafe_audio_delete
on storage.objects for delete to anon, authenticated
using (bucket_id = 'cafe-audio' and name ~* '[.]mp3$');

-- Enable database change events used by the app's live updates.
do $$
declare
 t text;
begin
 if not exists (
  select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime'
 ) then
  raise exception 'Supabase publication "supabase_realtime" was not found';
 end if;

 foreach t in array array[
  'chat_messages',
  'garden_items',
  'post_letters',
  'arcade_scores',
  'library_notes',
  'discovered_constellations',
  'cafe_tracks',
  'player_settings'
 ]
 loop
  if not exists (
   select 1
   from pg_catalog.pg_publication_tables
   where pubname = 'supabase_realtime'
     and schemaname = 'public'
     and tablename = t
  ) then
   execute format('alter publication supabase_realtime add table public.%I', t);
  end if;
 end loop;
end;
$$;

-- Add a new player or change a password directly in the Supabase SQL Editor.
-- Do not put real passwords in this repository.
-- update public.player_accounts
-- set password_hash = extensions.crypt('NEW_PASSWORD', extensions.gen_salt('bf')),
--     updated_at = now()
-- where username = 'alinur';
--
-- To add an account if it does not exist:
-- insert into public.player_accounts (username, password_hash, outfit)
-- values ('alinur', extensions.crypt('NEW_PASSWORD', extensions.gen_salt('bf')), 'Hoodie');
