-- =====================================================================
-- MAINTENANCE FEE NOTICE
--
-- The top-bar banner reminding staff that the monthly maintenance fee is
-- due by the 7th, 24:00 (Asia/Tashkent). From the 5th the client shows it
-- and keeps showing it - past the deadline, into the next month - until the
-- developer marks the month paid. This row records:
--
--   paid_period  the latest 'YYYY-MM' marked paid
--   force_show   show the banner even when paid up
--
-- Only the developer's account may change it (with 2FA once enrolled). Like
-- security_settings, the table has no API access at all; it is read and
-- written through the SECURITY DEFINER functions below, so the policy wipe
-- in section 0 of rls_policies.sql cannot touch it.
--
-- Apply after mfa.sql. Idempotent.
-- =====================================================================

create table if not exists public.maintenance_notice (
  id          boolean primary key default true check (id),
  paid_period text check (paid_period ~ '^\d{4}-\d{2}$'),
  force_show  boolean not null default false,
  updated_at  timestamptz not null default now()
);
insert into public.maintenance_notice (id) values (true) on conflict (id) do nothing;
alter table public.maintenance_notice enable row level security;
revoke all on public.maintenance_notice from anon, authenticated;

-- The developer's account, pinned by its UUID *and* its email: the UUID
-- cannot be changed or reused, so no other account can become the owner by
-- taking the address over. The email is read from auth.users, not from the
-- JWT claim.
create or replace function public.is_billing_owner()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce(
    (select lower(u.email) = 'dev.sheroz@gmail.com'
       from auth.users u
      where u.id = (select auth.uid())
        and u.id = '163cc826-f297-4a1c-bb4d-f097d0306e36'::uuid),
    false)
$fn$;

-- The owner may toggle: on a 2FA (aal2) session once the account has a
-- verified TOTP factor, and on any session until then. Enrolling 2FA turns
-- the requirement on by itself, with no change here.
drop function if exists public.session_is_aal2();
create or replace function public.billing_owner_can_toggle()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select public.is_billing_owner()
     and (coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
          or not exists (
            select 1 from auth.mfa_factors f
             where f.user_id = (select auth.uid())
               and f.factor_type = 'totp' and f.status = 'verified'))
$fn$;

-- Return type changed (can_toggle added); OR REPLACE cannot change it.
drop function if exists public.maintenance_notice_state();
create function public.maintenance_notice_state()
returns table (paid_period text, force_show boolean, is_owner boolean, can_toggle boolean)
language sql stable security definer set search_path = '' as $fn$
  select n.paid_period, n.force_show, public.is_billing_owner(), public.billing_owner_can_toggle()
    from public.maintenance_notice n
   where n.id
$fn$;

-- show = false: mark the due month paid and hide the banner. The due month
--                is this one from the 5th, else the previous one (so paying
--                on the 2nd clears last month's overdue banner). The 5th is
--                START_DAY in src/lib/maintenanceNotice.ts.
-- show = true:   bring it back now, even when paid up.
-- Requires billing_owner_can_toggle(). Every attempt, allowed or refused,
-- goes to auth_security_events; a refusal returns false instead of raising,
-- so its log row is not rolled back.
drop function if exists public.set_maintenance_notice(boolean);
create function public.set_maintenance_notice(show boolean)
returns boolean language plpgsql security definer set search_path = '' as $fn$
declare
  allowed boolean := public.billing_owner_can_toggle();
  ip text := split_part(
    coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
  t timestamp := now() at time zone 'Asia/Tashkent';
  due text := to_char(case when extract(day from t) >= 5 then t else t - interval '1 month' end, 'YYYY-MM');
begin
  insert into public.auth_security_events (user_id, event, success, ip, detail)
  values ((select auth.uid()), 'maintenance_notice', allowed, nullif(trim(ip), ''),
          case when show then 'show' else 'hide' end);

  if not allowed then
    return false;
  end if;

  update public.maintenance_notice
     set paid_period = case when show then paid_period
                            else greatest(coalesce(paid_period, ''), due) end,
         force_show  = show,
         updated_at  = now()
   where id;
  return true;
end
$fn$;

revoke execute on function public.is_billing_owner(),
                           public.billing_owner_can_toggle(),
                           public.maintenance_notice_state(),
                           public.set_maintenance_notice(boolean)
  from public, anon, authenticated;
grant execute on function public.maintenance_notice_state(),
                          public.set_maintenance_notice(boolean)
  to authenticated;
