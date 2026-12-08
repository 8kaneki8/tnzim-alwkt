-- Hayati / Supabase initial schema
-- Run this entire file in Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('user','support','admin','super_admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_data enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Users can update own profile fields" on public.profiles;
create policy "Users can update own profile fields" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Prevent clients from changing their own role, even through the profile update policy.
revoke update on public.profiles from authenticated;
grant update (display_name, updated_at) on public.profiles to authenticated;
revoke insert on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant insert (id, display_name) on public.profiles to authenticated;

drop policy if exists "Users can read own cloud data" on public.user_data;
create policy "Users can read own cloud data" on public.user_data
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can insert own cloud data" on public.user_data;
create policy "Users can insert own cloud data" on public.user_data
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update own cloud data" on public.user_data;
create policy "Users can update own cloud data" on public.user_data
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update on public.user_data to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- No public/anonymous access. Never put service_role keys in the website.
