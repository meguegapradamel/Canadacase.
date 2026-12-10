-- CanadaCase AI Coach: private history for written TCF/TEF corrections.
create table if not exists public.language_writing_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exam text not null check (exam in ('TCF Canada', 'TEF Canada')),
  task_label text not null check (char_length(task_label) between 1 and 120),
  level text not null default 'B2' check (level in ('A1','A2','B1','B2','C1','C2')),
  prompt text not null default '' check (char_length(prompt) <= 2000),
  answer text not null check (char_length(answer) between 1 and 7000),
  feedback text not null check (char_length(feedback) between 1 and 16000),
  model text,
  created_at timestamptz not null default now()
);

create index if not exists language_writing_reviews_user_created_idx
  on public.language_writing_reviews (user_id, created_at desc);

alter table public.language_writing_reviews enable row level security;
revoke all on public.language_writing_reviews from anon, public;
grant select, insert, delete on public.language_writing_reviews to authenticated;

drop policy if exists "Learners can read their own writing reviews" on public.language_writing_reviews;
create policy "Learners can read their own writing reviews"
  on public.language_writing_reviews for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Learners can save their own writing reviews" on public.language_writing_reviews;
create policy "Learners can save their own writing reviews"
  on public.language_writing_reviews for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Learners can delete their own writing reviews" on public.language_writing_reviews;
create policy "Learners can delete their own writing reviews"
  on public.language_writing_reviews for delete to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.language_writing_reviews is
  'Historique privé des corrections pédagogiques IA TCF/TEF. Les estimations NCLC éventuelles sont indicatives et non officielles.';
