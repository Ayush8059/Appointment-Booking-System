-- Run this in Supabase SQL Editor.
-- Adds support tickets and ensures related users can read appointment notes/workflows.

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  message text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create index if not exists support_tickets_user_idx on public.support_tickets(user_id);
create index if not exists support_tickets_status_idx on public.support_tickets(status);

alter table public.support_tickets enable row level security;

drop policy if exists "Support tickets insert own" on public.support_tickets;
create policy "Support tickets insert own"
on public.support_tickets for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "Support tickets select own or admin" on public.support_tickets;
create policy "Support tickets select own or admin"
on public.support_tickets for select
to authenticated
using (user_id = auth.uid() or public.is_admin());
