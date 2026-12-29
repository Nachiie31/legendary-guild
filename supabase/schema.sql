-- Paste this whole file into Supabase: SQL Editor > New query > Run.
-- Safe to run on a new project, or over the earlier login version (your data is kept).

create table if not exists public.guild (
  id int primary key default 1 check (id = 1),
  name text not null default 'My Guild',
  tagline text not null default '',
  about text not null default '',
  badge_url text
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null
);
create unique index if not exists members_name_key on public.members (lower(name));

create table if not exists public.bosses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  respawn_minutes int not null check (respawn_minutes > 0),
  last_killed_at timestamptz
);

-- Each hunt keeps its own copy of item and member names,
-- so renaming or removing one later does not change old records.
create table if not exists public.hunts (
  id uuid primary key default gen_random_uuid(),
  boss_name text not null,
  hunted_at timestamptz not null default now(),
  items jsonb not null,   -- [{"name":"Burr","qty":12}]
  members jsonb not null  -- ["Ana","Ben"]
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  details text not null default '',
  location text not null default '',
  starts_at timestamptz not null
);

insert into public.guild (id) values (1) on conflict do nothing;
insert into public.items (name, sort_order)
select * from (values ('Luxury Prot Pot', 1), ('Burr', 2), ('Fine Burr', 3), ('Protpot', 4)) v
where not exists (select 1 from public.items);

-- No login: anyone who has the website can view and change the guild data.
do $$
declare t text;
begin
  foreach t in array array['guild','items','members','bosses','hunts','events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('drop policy if exists "open access" on public.%I', t);
    execute format('create policy "open access" on public.%I for all using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- Storage for the guild badge (images up to 2 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('guild', 'guild', true, 2097152, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "admin upload badge" on storage.objects;
drop policy if exists "upload badge" on storage.objects;
create policy "upload badge" on storage.objects for insert to anon, authenticated with check (bucket_id = 'guild');

-- Remove the old login pieces, if they exist
drop function if exists public.is_admin();
drop table if exists public.admins;
