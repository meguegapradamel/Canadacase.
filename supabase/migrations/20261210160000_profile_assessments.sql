-- CanadaCase: diagnostic préparatoire, distinct d'un calcul officiel CRS ou d'une décision d'admissibilité.
create table if not exists public.profile_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  assessment_type text not null default 'immigration_readiness'
    check (assessment_type in ('immigration_readiness')),
  status text not null default 'completed'
    check (status in ('draft','completed')),
  answers jsonb not null default '{}'::jsonb
    check (jsonb_typeof(answers) = 'object'),
  result jsonb not null default '{}'::jsonb
    check (jsonb_typeof(result) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profile_assessments_user_created_idx
  on public.profile_assessments (user_id, created_at desc);

alter table public.profile_assessments enable row level security;

drop policy if exists "Users can read their own assessments" on public.profile_assessments;
create policy "Users can read their own assessments"
  on public.profile_assessments for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own assessments" on public.profile_assessments;
create policy "Users can create their own assessments"
  on public.profile_assessments for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own assessments" on public.profile_assessments;
create policy "Users can update their own assessments"
  on public.profile_assessments for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own assessments" on public.profile_assessments;
create policy "Users can delete their own assessments"
  on public.profile_assessments for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.profile_assessments from anon, public;
grant select, insert, update, delete on public.profile_assessments to authenticated;

comment on table public.profile_assessments is
  'Bilans préparatoires auto-déclarés. Ces données ne représentent ni un score CRS ni une décision officielle d’admissibilité.';