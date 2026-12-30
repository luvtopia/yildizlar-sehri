-- Activity records share a consistent envelope. Coordinates and activity fields live in data.
create table if not exists public.chat_messages (
 id uuid primary key default gen_random_uuid(),
 kind text not null,
 author text not null,
 data jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
do $$
declare t text;
begin
 foreach t in array array['garden_items','post_letters','arcade_scores','library_notes','discovered_constellations','cafe_tracks','player_settings']
 loop
  execute format('create table if not exists public.%I (like public.chat_messages including all)',t);
 end loop;
 foreach t in array array['chat_messages','garden_items','post_letters','arcade_scores','library_notes','discovered_constellations','cafe_tracks','player_settings']
 loop
  execute format('create index if not exists %I on public.%I (kind, created_at desc)',t||'_kind_created_idx',t);
 end loop;
end $$;

-- Private player login accounts. Passwords are bcrypt-style hashes created by pgcrypto.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.player_accounts (
 username text primary key check (username in ('alinur','nailee')),
 password_hash text not null,
 outfit text not null default 'Hoodie',
 updated_at timestamptz not null default now()
);

alter table public.player_accounts enable row level security;

insert into public.player_accounts (username,password_hash,outfit)
values
 ('alinur',extensions.crypt('nailee123',extensions.gen_salt('bf')),'Hoodie'),
 ('nailee',extensions.crypt('alinur123',extensions.gen_salt('bf')),'Casual')
on conflict (username) do nothing;

create or replace function public.login_player(p_username text,p_password text)
returns table(username text,outfit text)
language plpgsql
security definer
set search_path=public,extensions
as $$
begin
 return query
 select a.username,a.outfit
 from public.player_accounts a
 where lower(a.username)=lower(trim(p_username))
   and a.password_hash=extensions.crypt(p_password,a.password_hash)
 limit 1;
end;
$$;

revoke all on function public.login_player(text,text) from public;
grant execute on function public.login_player(text,text) to anon,authenticated;

-- Change a password directly in Supabase SQL Editor:
-- update public.player_accounts
-- set password_hash=extensions.crypt('NEW_PASSWORD',extensions.gen_salt('bf')), updated_at=now()
-- where username='alinur';
