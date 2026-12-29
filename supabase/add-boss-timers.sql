create table if not exists public.boss_status (
  boss_id text primary key,
  killed_at timestamptz not null
);
alter table public.boss_status enable row level security;
drop policy if exists "open access" on public.boss_status;
create policy "open access" on public.boss_status for all using (true) with check (true);
grant select, insert, update, delete on public.boss_status to anon, authenticated;
