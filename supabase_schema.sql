-- Minimal schema for Evidence (Cofre) - per user (Supabase Auth + RLS)

create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('image', 'audio', 'note')),
  title text not null,
  content text,
  created_at timestamptz not null default now()
);

create index if not exists evidence_user_created_at_idx on public.evidence (user_id, created_at desc);

alter table public.evidence enable row level security;

-- Read own rows
drop policy if exists evidence_select_own on public.evidence;
create policy evidence_select_own
on public.evidence
for select
to authenticated
using (user_id = auth.uid());

-- Insert own rows
drop policy if exists evidence_insert_own on public.evidence;
create policy evidence_insert_own
on public.evidence
for insert
to authenticated
with check (user_id = auth.uid());

-- Update own rows
drop policy if exists evidence_update_own on public.evidence;
create policy evidence_update_own
on public.evidence
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Delete own rows
drop policy if exists evidence_delete_own on public.evidence;
create policy evidence_delete_own
on public.evidence
for delete
to authenticated
using (user_id = auth.uid());
