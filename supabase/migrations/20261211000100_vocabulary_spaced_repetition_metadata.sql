-- CanadaCase: persistent spaced-repetition state for learner vocabulary.
-- Reuses academy_study_events so existing owner-scoped RLS and Data API grants apply.
alter table public.academy_study_events
  add column if not exists metadata jsonb not null default '{}'::jsonb;

comment on column public.academy_study_events.metadata is
  'Structured progress metadata for learner study and revision events; protected by the existing owner RLS policy.';
