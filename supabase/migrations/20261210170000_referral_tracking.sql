-- CanadaCase referral tracking
-- A referred account is recorded by a private auth.users trigger.
-- Referrers can read only their own referral timestamps; no referred-user PII is exposed.

create table if not exists public.referral_signups (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references auth.users(id) on delete cascade,
  referred_user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint referral_signups_not_self check (referrer_user_id <> referred_user_id)
);

create index if not exists referral_signups_referrer_created_idx
  on public.referral_signups (referrer_user_id, created_at desc);

alter table public.referral_signups enable row level security;
revoke all on table public.referral_signups from anon, authenticated;
grant select on table public.referral_signups to authenticated;

drop policy if exists referral_signups_referrer_read on public.referral_signups;
create policy referral_signups_referrer_read
  on public.referral_signups
  for select
  to authenticated
  using ((select auth.uid()) = referrer_user_id);

create or replace function private.capture_referral_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  referral_id uuid;
begin
  if new.raw_user_meta_data ? 'referral_code' then
    if (new.raw_user_meta_data ->> 'referral_code') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      referral_id := (new.raw_user_meta_data ->> 'referral_code')::uuid;
      if referral_id <> new.id and exists (select 1 from auth.users u where u.id = referral_id) then
        insert into public.referral_signups (referrer_user_id, referred_user_id)
        values (referral_id, new.id)
        on conflict (referred_user_id) do nothing;
      end if;
    end if;
  end if;
  return new;
exception when others then
  -- Referral tracking must never prevent a legitimate account from being created.
  return new;
end;
$function$;

revoke all on function private.capture_referral_signup() from public, anon, authenticated;

drop trigger if exists on_auth_user_referral_signup on auth.users;
create trigger on_auth_user_referral_signup
  after insert on auth.users
  for each row execute function private.capture_referral_signup();