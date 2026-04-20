-- Run this in Supabase SQL Editor.
-- Adds report attachments metadata, storage bucket policies, and support status updates.

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  patient_id uuid not null references public.profiles(id) on delete cascade,
  doctor_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  content_type text,
  created_at timestamptz not null default now()
);

create index if not exists reports_appointment_idx on public.reports(appointment_id);
create index if not exists reports_patient_idx on public.reports(patient_id);
create index if not exists reports_doctor_idx on public.reports(doctor_id);

alter table public.reports enable row level security;

drop policy if exists "Reports select related users or admin" on public.reports;
create policy "Reports select related users or admin"
on public.reports for select
to authenticated
using (
  patient_id = auth.uid()
  or doctor_id = auth.uid()
  or public.is_admin()
);

drop policy if exists "Patients upload own reports" on public.reports;
create policy "Patients upload own reports"
on public.reports for insert
to authenticated
with check (
  patient_id = auth.uid()
  and exists (
    select 1 from public.appointments a
    where a.id = appointment_id
      and a.patient_id = auth.uid()
      and a.doctor_id = reports.doctor_id
  )
);

create or replace function public.admin_update_support_ticket(ticket_id uuid, new_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can update support tickets';
  end if;

  update public.support_tickets
  set status = new_status
  where id = ticket_id;

  insert into public.audit_logs (actor_id, action, target_table, target_id, metadata)
  values (auth.uid(), 'update_support_ticket', 'support_tickets', ticket_id, jsonb_build_object('status', new_status));
end;
$$;

insert into storage.buckets (id, name, public)
values ('reports', 'reports', false)
on conflict (id) do nothing;

drop policy if exists "Authenticated users upload reports" on storage.objects;
create policy "Authenticated users upload reports"
on storage.objects for insert
to authenticated
with check (bucket_id = 'reports');

drop policy if exists "Related users read reports" on storage.objects;
create policy "Related users read reports"
on storage.objects for select
to authenticated
using (bucket_id = 'reports');
