-- Run this in Supabase SQL Editor.
-- Adds doctor-visible break times and an admin delete RPC for removing users safely.

alter table public.doctors
  add column if not exists break_start time,
  add column if not exists break_end time;

create or replace function public.admin_delete_user(target_user uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can remove accounts';
  end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, metadata)
  values (auth.uid(), 'delete_user', 'profiles', target_user, jsonb_build_object('removed_at', now()));

  delete from auth.users where id = target_user;
end;
$$;
