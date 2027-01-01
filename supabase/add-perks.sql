create table if not exists public.perk_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  date_joined date not null default current_date,
  perk_given_at timestamptz,
  perk_expires_at timestamptz
);
create unique index if not exists perk_members_name_key on public.perk_members (lower(name));
alter table public.perk_members enable row level security;
drop policy if exists "open access" on public.perk_members;
create policy "open access" on public.perk_members for all using (true) with check (true);
grant select, insert, update, delete on public.perk_members to anon, authenticated;
