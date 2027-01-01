-- Login, approval and guild points. Run in Supabase SQL Editor. Safe to run again.

create table if not exists public.perk_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  date_joined date not null default current_date,
  perk_given_at timestamptz,
  perk_expires_at timestamptz
);
create unique index if not exists perk_members_name_key on public.perk_members (lower(name));
alter table public.perk_members add column if not exists perk_points int check (perk_points > 0);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  role text not null default 'pending' check (role in ('pending','admin','rejected','super_admin')),
  created_at timestamptz not null default now()
);

-- Every new account starts as "pending"
create or replace function public.new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data->>'name', ''), 50));
  return new;
end $$;
drop trigger if exists on_new_user on auth.users;
create trigger on_new_user after insert on auth.users for each row execute function public.new_profile();

insert into public.profiles (id, email)
select id, email from auth.users where email is not null
on conflict (id) do nothing;

create or replace function public.is_guild_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','super_admin'));
$$;
create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin');
$$;
grant execute on function public.is_guild_admin(), public.is_super_admin() to anon, authenticated;

-- Accounts: you see your own, the super admin sees all and approves them
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (role) on public.profiles to authenticated;
drop policy if exists "read profiles" on public.profiles;
create policy "read profiles" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_super_admin());
drop policy if exists "super admin approves" on public.profiles;
create policy "super admin approves" on public.profiles for update to authenticated
  using (public.is_super_admin() and role <> 'super_admin')
  with check (public.is_super_admin() and role in ('pending','admin','rejected'));

-- Perks: everyone can view, only approved admins can change
alter table public.perk_members enable row level security;
drop policy if exists "open access" on public.perk_members;
drop policy if exists "public read" on public.perk_members;
create policy "public read" on public.perk_members for select using (true);
drop policy if exists "admin write" on public.perk_members;
create policy "admin write" on public.perk_members for all to authenticated
  using (public.is_guild_admin()) with check (public.is_guild_admin());
grant select on public.perk_members to anon, authenticated;
grant insert, update, delete on public.perk_members to authenticated;
