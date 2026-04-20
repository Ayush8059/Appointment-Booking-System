-- Run this in Supabase SQL Editor after the initial setup.
-- It expands profile visibility for related users and allows patients
-- to reschedule or cancel their own appointments.

drop policy if exists "Profiles select self or admin" on public.profiles;
create policy "Profiles select related users"
on public.profiles for select
to authenticated
using (
  id = auth.uid()
  or public.is_admin()
  or (
    role = 'doctor'
    and status = 'active'
  )
  or exists (
    select 1
    from public.appointments a
    where (
      a.patient_id = auth.uid() and a.doctor_id = profiles.id
    ) or (
      a.doctor_id = auth.uid() and a.patient_id = profiles.id
    )
  )
);

drop policy if exists "Doctors or admins update appointments" on public.appointments;
create policy "Doctors or admins update appointments"
on public.appointments for update
to authenticated
using (
  doctor_id = auth.uid()
  or patient_id = auth.uid()
  or public.is_admin()
)
with check (
  doctor_id = auth.uid()
  or patient_id = auth.uid()
  or public.is_admin()
);
