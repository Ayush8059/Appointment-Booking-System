-- Supabase SQL Editor setup for MedCare authentication, roles, and security.
-- Run this after enabling Email auth in Supabase Authentication settings.
-- Important: Supabase Auth stores passwords securely in auth.users. Do not create
-- your own password column in public tables.

create extension if not exists pgcrypto;

do $$
begin
  create type public.app_role as enum ('admin', 'doctor', 'patient');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.account_status as enum ('pending', 'active', 'blocked');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.severity_level as enum ('low', 'medium', 'high', 'critical');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role public.app_role not null default 'patient',
  status public.account_status not null default 'active',
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctors (
  id uuid primary key references public.profiles(id) on delete cascade,
  specialty text not null,
  experience_years int not null default 0 check (experience_years >= 0),
  about text,
  consultation_fee numeric(10, 2) not null default 0 check (consultation_fee >= 0),
  available_days text[] not null default array['Mon','Tue','Wed','Thu','Fri'],
  available_slots text[] not null default array['09:00','10:00','11:00','14:00','15:00'],
  is_accepting_patients boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key references public.profiles(id) on delete cascade,
  age int check (age is null or age between 0 and 130),
  blood_group text,
  emergency_contact text,
  allergies text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  doctor_id uuid not null references public.profiles(id) on delete cascade,
  appointment_date date not null,
  appointment_time time not null,
  appointment_type text not null default 'Consultation',
  status public.appointment_status not null default 'pending',
  reason text,
  severity public.severity_level not null default 'low',
  doctor_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint patient_doctor_time_unique unique (doctor_id, appointment_date, appointment_time)
);

create table if not exists public.symptom_reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  symptoms text not null,
  suggested_specialty text,
  severity public.severity_level not null default 'low',
  recommendation text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_status_idx on public.profiles(status);
create index if not exists appointments_patient_idx on public.appointments(patient_id);
create index if not exists appointments_doctor_idx on public.appointments(doctor_id);
create index if not exists appointments_status_idx on public.appointments(status);
create index if not exists symptom_reports_patient_idx on public.symptom_reports(patient_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_doctors_updated_at on public.doctors;
create trigger set_doctors_updated_at
before update on public.doctors
for each row execute function public.set_updated_at();

drop trigger if exists set_patients_updated_at on public.patients;
create trigger set_patients_updated_at
before update on public.patients
for each row execute function public.set_updated_at();

drop trigger if exists set_appointments_updated_at on public.appointments;
create trigger set_appointments_updated_at
before update on public.appointments
for each row execute function public.set_updated_at();

create or replace function public.get_my_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.get_my_role() = 'admin', false)
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role public.app_role := 'patient';
begin
  requested_role :=
    case new.raw_user_meta_data ->> 'role'
      when 'doctor' then 'doctor'::public.app_role
      when 'admin' then 'admin'::public.app_role
      else 'patient'::public.app_role
    end;

  insert into public.profiles (id, full_name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    lower(new.email),
    requested_role,
    case when requested_role = 'doctor' then 'pending'::public.account_status else 'active'::public.account_status end
  )
  on conflict (id) do nothing;

  if requested_role = 'patient' then
    insert into public.patients (id) values (new.id) on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.doctors enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.symptom_reports enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "Profiles select self or admin" on public.profiles;
create policy "Profiles select self or admin"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "Profiles update admin only" on public.profiles;
create policy "Profiles update admin only"
on public.profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Doctors select active" on public.doctors;
create policy "Doctors select active"
on public.doctors for select
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = doctors.id and p.role = 'doctor' and p.status = 'active'
  )
  or id = auth.uid()
  or public.is_admin()
);

drop policy if exists "Doctors insert own pending profile" on public.doctors;
create policy "Doctors insert own pending profile"
on public.doctors for insert
to authenticated
with check (id = auth.uid() and public.get_my_role() = 'doctor');

drop policy if exists "Doctors update own or admin" on public.doctors;
create policy "Doctors update own or admin"
on public.doctors for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "Patients select own doctor or admin" on public.patients;
create policy "Patients select own doctor or admin"
on public.patients for select
to authenticated
using (
  id = auth.uid()
  or public.is_admin()
  or exists (
    select 1 from public.appointments a
    where a.patient_id = patients.id and a.doctor_id = auth.uid()
  )
);

drop policy if exists "Patients update own or admin" on public.patients;
create policy "Patients update own or admin"
on public.patients for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "Appointments select related users or admin" on public.appointments;
create policy "Appointments select related users or admin"
on public.appointments for select
to authenticated
using (patient_id = auth.uid() or doctor_id = auth.uid() or public.is_admin());

drop policy if exists "Patients create own appointments" on public.appointments;
create policy "Patients create own appointments"
on public.appointments for insert
to authenticated
with check (patient_id = auth.uid() and public.get_my_role() = 'patient');

drop policy if exists "Doctors or admins update appointments" on public.appointments;
create policy "Doctors or admins update appointments"
on public.appointments for update
to authenticated
using (doctor_id = auth.uid() or public.is_admin())
with check (doctor_id = auth.uid() or public.is_admin());

drop policy if exists "Symptom reports select owner doctor or admin" on public.symptom_reports;
create policy "Symptom reports select owner doctor or admin"
on public.symptom_reports for select
to authenticated
using (
  patient_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1 from public.appointments a
    where a.patient_id = symptom_reports.patient_id and a.doctor_id = auth.uid()
  )
);

drop policy if exists "Patients create own symptom reports" on public.symptom_reports;
create policy "Patients create own symptom reports"
on public.symptom_reports for insert
to authenticated
with check (patient_id = auth.uid() and public.get_my_role() = 'patient');

drop policy if exists "Audit logs select admin only" on public.audit_logs;
create policy "Audit logs select admin only"
on public.audit_logs for select
to authenticated
using (public.is_admin());

drop policy if exists "Audit logs insert admin only" on public.audit_logs;
create policy "Audit logs insert admin only"
on public.audit_logs for insert
to authenticated
with check (public.is_admin());

create or replace function public.admin_set_user_status(target_user uuid, new_status public.account_status)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can update account status';
  end if;

  update public.profiles
  set status = new_status
  where id = target_user;

  insert into public.audit_logs (actor_id, action, target_table, target_id, metadata)
  values (auth.uid(), 'set_user_status', 'profiles', target_user, jsonb_build_object('status', new_status));
end;
$$;

create or replace function public.update_my_profile(new_full_name text, new_phone text, new_avatar_url text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set full_name = coalesce(nullif(trim(new_full_name), ''), full_name),
      phone = new_phone,
      avatar_url = new_avatar_url
  where id = auth.uid();
end;
$$;

-- After creating your first admin user in Supabase Auth, run this once with
-- your real admin email:
-- update public.profiles set role = 'admin', status = 'active' where email = 'your-admin-email@example.com';
