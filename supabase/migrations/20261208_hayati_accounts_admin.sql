-- Hayati account profiles, owner administration and audit trail
-- Run once in Supabase SQL Editor. Safe to re-run.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  username text,
  display_name text,
  age integer,
  country text,
  city text,
  timezone text not null default 'Asia/Riyadh',
  avatar_url text,
  role text not null default 'user',
  account_status text not null default 'active',
  profile_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz
);

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists age integer;
alter table public.profiles add column if not exists country text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists timezone text not null default 'Asia/Riyadh';
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists role text not null default 'user';
alter table public.profiles add column if not exists account_status text not null default 'active';
alter table public.profiles add column if not exists profile_completed boolean not null default false;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.profiles add column if not exists last_login_at timestamptz;

do $$
declare c record;
begin
  for c in select conname from pg_constraint
    where conrelid='public.profiles'::regclass and contype='c'
      and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I',c.conname);
  end loop;
end $$;
alter table public.profiles add constraint hayati_profiles_role_check
  check (role in ('owner','admin','moderator','user','super_admin'));

create unique index if not exists profiles_username_lower_unique
  on public.profiles (lower(username)) where username is not null and username <> '';
create index if not exists profiles_role_status_idx on public.profiles(role, account_status);
create index if not exists profiles_created_at_idx on public.profiles(created_at desc);

create table if not exists public.hayati_admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_user_id uuid references auth.users(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists hayati_audit_created_idx on public.hayati_admin_audit_logs(created_at desc);

create or replace function public.hayati_is_owner()
returns boolean language sql stable security definer set search_path = public, auth
as $$
  select exists(select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','super_admin') and p.account_status = 'active');
$$;

create or replace function public.hayati_is_admin()
returns boolean language sql stable security definer set search_path = public, auth
as $$
  select exists(select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','super_admin','admin') and p.account_status = 'active');
$$;

create or replace function public.hayati_profile_on_signup()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
begin
  insert into public.profiles(id,email,display_name,avatar_url,role,account_status,profile_completed)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url',
    case when lower(coalesce(new.email,'')) = 'mohmedayman7521@gmail.com' and new.email_confirmed_at is not null then 'owner' else 'user' end,
    'active',
    false
  )
  on conflict (id) do update set
    email = excluded.email,
    display_name = coalesce(public.profiles.display_name, excluded.display_name),
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists hayati_create_profile_after_signup on auth.users;
create trigger hayati_create_profile_after_signup
after insert on auth.users
for each row execute function public.hayati_profile_on_signup();

-- Backfill existing accounts without overwriting existing roles or profile data.
insert into public.profiles(id,email,display_name,avatar_url,role,account_status,profile_completed)
select u.id,u.email,coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name'),
       u.raw_user_meta_data->>'avatar_url',
       case when lower(coalesce(u.email,''))='mohmedayman7521@gmail.com' and u.email_confirmed_at is not null then 'owner' else 'user' end,
       'active',false
from auth.users u
on conflict (id) do update set email=excluded.email, updated_at=now();

-- The owner bootstrap is only allowed for the verified mailbox represented by the JWT.
update public.profiles p
set role='owner', account_status='active', updated_at=now()
from auth.users u
where p.id=u.id and lower(coalesce(u.email,''))='mohmedayman7521@gmail.com'
  and u.email_confirmed_at is not null;

create or replace function public.hayati_claim_owner()
returns boolean language plpgsql security definer set search_path = public, auth
as $$
declare v_email text; v_verified boolean;
begin
  if auth.uid() is null then return false; end if;
  select lower(coalesce(u.email,'')),(u.email_confirmed_at is not null)
    into v_email,v_verified from auth.users u where u.id=auth.uid();
  if v_email <> 'mohmedayman7521@gmail.com' or not coalesce(v_verified,false) then
    return false;
  end if;
  insert into public.profiles(id,email,role,account_status,profile_completed)
  values(auth.uid(),v_email,'owner','active',false)
  on conflict(id) do update set role='owner', email=v_email, updated_at=now();
  insert into public.hayati_admin_audit_logs(actor_id,action,details)
  values(auth.uid(),'owner_claimed',jsonb_build_object('method','verified_auth_email'));
  return true;
end;
$$;

create or replace function public.hayati_complete_profile(
  p_username text,
  p_display_name text,
  p_age integer,
  p_country text,
  p_city text,
  p_timezone text,
  p_avatar_url text default null
)
returns public.profiles language plpgsql security definer set search_path = public, auth
as $$
declare v public.profiles; v_username text;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول أولاً'; end if;
  v_username := lower(trim(coalesce(p_username,'')));
  if v_username !~ '^[a-z0-9_]{3,24}$' then raise exception 'اسم المستخدم يجب أن يكون من 3 إلى 24 حرفًا إنجليزيًا أو رقمًا أو _'; end if;
  if p_age is null or p_age < 13 or p_age > 120 then raise exception 'العمر غير صالح'; end if;
  if length(trim(coalesce(p_display_name,''))) < 2 then raise exception 'اكتب الاسم الظاهر'; end if;
  if length(trim(coalesce(p_country,''))) < 2 then raise exception 'اختر الدولة'; end if;
  if length(trim(coalesce(p_timezone,''))) < 3 then raise exception 'المنطقة الزمنية غير صالحة'; end if;

  insert into public.profiles(id,email,username,display_name,age,country,city,timezone,avatar_url,role,account_status,profile_completed)
  values(auth.uid(),auth.jwt()->>'email',v_username,trim(p_display_name),p_age,trim(p_country),nullif(trim(coalesce(p_city,'')),''),trim(p_timezone),nullif(trim(coalesce(p_avatar_url,'')),''),'user','active',true)
  on conflict(id) do update set
    username=excluded.username, display_name=excluded.display_name, age=excluded.age,
    country=excluded.country, city=excluded.city, timezone=excluded.timezone,
    avatar_url=coalesce(excluded.avatar_url,public.profiles.avatar_url),
    profile_completed=true, updated_at=now()
  returning * into v;
  return v;
exception when unique_violation then
  raise exception 'اسم المستخدم مستخدم بالفعل، اختر اسمًا آخر';
end;
$$;

create or replace function public.hayati_touch_login()
returns void language plpgsql security definer set search_path = public, auth
as $$
begin
  if auth.uid() is not null then
    update public.profiles set last_login_at=now(), updated_at=now() where id=auth.uid();
  end if;
end;
$$;

create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_data add column if not exists payload jsonb not null default '{}'::jsonb;
alter table public.user_data add column if not exists updated_at timestamptz not null default now();
create unique index if not exists user_data_user_id_unique on public.user_data(user_id);

create or replace function public.hayati_is_active_user()
returns boolean language sql stable security definer set search_path = public, auth
as $$
  select exists(select 1 from public.profiles p where p.id=auth.uid() and p.account_status='active');
$$;

alter table public.user_data enable row level security;
do $$
begin
  if not exists(select 1 from pg_policies where schemaname='public' and tablename='user_data' and policyname='hayati_user_data_own') then
    create policy hayati_user_data_own on public.user_data for all to authenticated
      using (user_id=auth.uid()) with check (user_id=auth.uid());
  end if;
  if not exists(select 1 from pg_policies where schemaname='public' and tablename='user_data' and policyname='hayati_user_data_active_account') then
    create policy hayati_user_data_active_account on public.user_data as restrictive for all to authenticated
      using (public.hayati_is_active_user()) with check (public.hayati_is_active_user());
  end if;
end $$;
grant select,insert,update,delete on public.user_data to authenticated;
grant execute on function public.hayati_is_active_user() to authenticated;

create or replace function public.hayati_admin_overview()
returns jsonb language plpgsql stable security definer set search_path = public, auth
as $$
declare v jsonb;
begin
  if not public.hayati_is_admin() then raise exception 'غير مصرح'; end if;
  select jsonb_build_object(
    'total_users',count(*),
    'active_users',count(*) filter(where account_status='active'),
    'suspended_users',count(*) filter(where account_status='suspended'),
    'banned_users',count(*) filter(where account_status='banned'),
    'completed_profiles',count(*) filter(where profile_completed),
    'incomplete_profiles',count(*) filter(where not profile_completed),
    'new_7_days',count(*) filter(where created_at >= now()-interval '7 days'),
    'owners',count(*) filter(where role in ('owner','super_admin')),
    'admins',count(*) filter(where role='admin'),
    'moderators',count(*) filter(where role='moderator'),
    'users',count(*) filter(where role='user'),
    'country_distribution',(select coalesce(jsonb_agg(jsonb_build_object('country',country,'count',n) order by n desc),'[]'::jsonb)
      from (select coalesce(nullif(country,''),'غير محدد') country,count(*) n from public.profiles group by 1 order by 2 desc limit 8) c),
    'signups_last_14_days',(select coalesce(jsonb_agg(jsonb_build_object('date',to_char(current_date-g.i,'YYYY-MM-DD'),'count',coalesce(s.n,0)) order by g.i desc),'[]'::jsonb)
      from generate_series(0,13) g(i)
      left join (select created_at::date d,count(*) n from public.profiles where created_at>=current_date-13 group by 1) s
        on s.d=current_date-g.i)
  ) into v from public.profiles;
  return v;
end;
$$;

create or replace function public.hayati_admin_list_users(
  p_query text default '',
  p_role text default '',
  p_status text default '',
  p_limit integer default 50,
  p_offset integer default 0
)
returns table(id uuid,email text,username text,display_name text,age integer,country text,city text,role text,account_status text,profile_completed boolean,created_at timestamptz,last_login_at timestamptz)
language plpgsql stable security definer set search_path = public, auth
as $$
begin
  if not public.hayati_is_admin() then raise exception 'غير مصرح'; end if;
  return query
  select p.id,p.email,p.username,p.display_name,p.age,p.country,p.city,p.role,p.account_status,p.profile_completed,p.created_at,p.last_login_at
  from public.profiles p
  where (coalesce(p_query,'')='' or concat_ws(' ',p.email,p.username,p.display_name,p.country) ilike '%'||p_query||'%')
    and (coalesce(p_role,'')='' or p.role=p_role)
    and (coalesce(p_status,'')='' or p.account_status=p_status)
  order by p.created_at desc
  limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(0,coalesce(p_offset,0));
end;
$$;

create or replace function public.hayati_admin_set_user_role(p_user_id uuid,p_role text)
returns void language plpgsql security definer set search_path = public, auth
as $$
declare v_old text;
begin
  if not public.hayati_is_owner() then raise exception 'هذه العملية للمالك فقط'; end if;
  if p_role not in ('admin','moderator','user') then raise exception 'الدور غير صالح'; end if;
  select role into v_old from public.profiles where id=p_user_id for update;
  if not found then raise exception 'المستخدم غير موجود'; end if;
  if v_old in ('owner','super_admin') then raise exception 'لا يمكن تغيير صلاحية المالك'; end if;
  update public.profiles set role=p_role,updated_at=now() where id=p_user_id;
  insert into public.hayati_admin_audit_logs(actor_id,action,target_user_id,details)
  values(auth.uid(),'role_changed',p_user_id,jsonb_build_object('from',v_old,'to',p_role));
end;
$$;

create or replace function public.hayati_admin_set_user_status(p_user_id uuid,p_status text)
returns void language plpgsql security definer set search_path = public, auth
as $$
declare v_role text; v_old text;
begin
  if not public.hayati_is_admin() then raise exception 'غير مصرح'; end if;
  if p_status not in ('active','suspended','banned','pending') then raise exception 'الحالة غير صالحة'; end if;
  select role,account_status into v_role,v_old from public.profiles where id=p_user_id for update;
  if not found then raise exception 'المستخدم غير موجود'; end if;
  if v_role in ('owner','super_admin') then raise exception 'لا يمكن تغيير حالة المالك'; end if;
  if not public.hayati_is_owner() and v_role<>'user' then raise exception 'لا يمكن للمشرف تعديل حساب إداري'; end if;
  update public.profiles set account_status=p_status,updated_at=now() where id=p_user_id;
  insert into public.hayati_admin_audit_logs(actor_id,action,target_user_id,details)
  values(auth.uid(),'account_status_changed',p_user_id,jsonb_build_object('from',v_old,'to',p_status));
end;
$$;

create or replace function public.hayati_admin_audit_logs(p_limit integer default 50)
returns table(id bigint,actor_id uuid,action text,target_user_id uuid,details jsonb,created_at timestamptz)
language plpgsql stable security definer set search_path = public, auth
as $$
begin
  if not public.hayati_is_admin() then raise exception 'غير مصرح'; end if;
  return query select l.id,l.actor_id,l.action,l.target_user_id,l.details,l.created_at
  from public.hayati_admin_audit_logs l order by l.created_at desc limit greatest(1,least(coalesce(p_limit,50),200));
end;
$$;

alter table public.profiles enable row level security;
alter table public.hayati_admin_audit_logs enable row level security;
alter table public.user_data enable row level security;

-- Replace legacy policies on these account tables with the explicit ownership rules below.
do $$
declare p record;
begin
  for p in select policyname,tablename from pg_policies
    where schemaname='public' and tablename in ('profiles','hayati_admin_audit_logs','user_data')
  loop
    execute format('drop policy %I on public.%I',p.policyname,p.tablename);
  end loop;
end $$;

create policy hayati_profiles_read_self_or_admin on public.profiles for select to authenticated
using (id=auth.uid() or public.hayati_is_admin());
create policy hayati_profiles_update_self on public.profiles for update to authenticated
using (id=auth.uid()) with check (id=auth.uid());
create policy hayati_audit_read_admin on public.hayati_admin_audit_logs for select to authenticated
using (public.hayati_is_admin());
create policy hayati_user_data_own on public.user_data for all to authenticated
using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy hayati_user_data_active_account on public.user_data as restrictive for all to authenticated
using (public.hayati_is_active_user()) with check (public.hayati_is_active_user());

revoke all on public.hayati_admin_audit_logs from anon, authenticated;
grant select on public.profiles to authenticated;
revoke insert, delete on public.profiles from anon, authenticated;
revoke update on public.profiles from anon, authenticated;
revoke update(id,email,role,account_status,profile_completed,created_at,updated_at,last_login_at) on public.profiles from anon, authenticated;
grant update(username,display_name,age,country,city,timezone,avatar_url) on public.profiles to authenticated;
grant select on public.hayati_admin_audit_logs to authenticated;
grant select,insert,update,delete on public.user_data to authenticated;

grant execute on function public.hayati_is_owner() to authenticated;
grant execute on function public.hayati_is_admin() to authenticated;
grant execute on function public.hayati_claim_owner() to authenticated;
grant execute on function public.hayati_complete_profile(text,text,integer,text,text,text,text) to authenticated;
grant execute on function public.hayati_touch_login() to authenticated;
grant execute on function public.hayati_admin_overview() to authenticated;
grant execute on function public.hayati_admin_list_users(text,text,text,integer,integer) to authenticated;
grant execute on function public.hayati_admin_set_user_role(uuid,text) to authenticated;
grant execute on function public.hayati_admin_set_user_status(uuid,text) to authenticated;
grant execute on function public.hayati_admin_audit_logs(integer) to authenticated;
