-- Run this in Supabase SQL Editor.
-- Adds failed login monitoring and admin role conversion tools.

create table if not exists public.failed_login_attempts (
  id uuid primary key default gen_random_uuid(),
  email text,
  attempted_role public.app_role,
  failure_reason text,
  created_at timestamptz not null default now()
);

create index if not exists failed_login_attempts_created_idx on public.failed_login_attempts(created_at desc);
create index if not exists failed_login_attempts_email_idx on public.failed_login_attempts(email);

alter table public.failed_login_attempts enable row level security;

drop policy if exists "Failed login attempts select admin only" on public.failed_login_attempts;
create policy "Failed login attempts select admin only"
on public.failed_login_attempts for select
to authenticated
using (public.is_admin());

create or replace function public.log_failed_login_attempt(attempt_email text, attempted_role public.app_role, failure_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.failed_login_attempts (email, attempted_role, failure_reason)
  values (lower(nullif(trim(attempt_email), '')), attempted_role, nullif(trim(failure_reason), ''));
end;
$$;

create or replace function public.admin_set_user_role(target_user uuid, new_role public.app_role)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can update user roles';
  end if;

  update public.profiles
  set role = new_role,
      status = case when new_role = 'doctor' then 'pending'::public.account_status else 'active'::public.account_status end
  where id = target_user;

  if new_role = 'doctor' then
    insert into public.doctors (id, specialty)
    values (target_user, 'General Physician')
    on conflict (id) do nothing;

    delete from public.patients where id = target_user;
  elsif new_role = 'patient' then
    insert into public.patients (id)
    values (target_user)
    on conflict (id) do nothing;

    delete from public.doctors where id = target_user;
  end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, metadata)
  values (auth.uid(), 'set_user_role', 'profiles', target_user, jsonb_build_object('role', new_role));
end;
$$;
