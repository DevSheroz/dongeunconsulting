-- =====================================================================
-- DONG-EUN CONSULTING - TWO-FACTOR AUTHENTICATION
--
-- Run AFTER schema.sql and rls_policies.sql. Idempotent.
--
-- TOTP itself is Supabase Auth's (auth.mfa_factors, supabase.auth.mfa.*).
-- This file adds what Supabase does not provide:
--   * backup codes, stored as SHA-256 hashes and redeemed only through the
--     mfa-backup-codes Edge Function;
--   * auth_security_events, an audit trail of 2FA events (readable by ADMIN);
--   * the switch that makes 2FA mandatory for ADMIN. The switch itself lives
--     in security_settings (rls_policies.sql), where auth_role() reads it.
-- =====================================================================

create table if not exists public.mfa_backup_codes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  code_hash  text not null,
  created_at timestamptz not null default now(),
  used_at    timestamptz
);
create index if not exists mfa_backup_codes_user_unused
  on public.mfa_backup_codes (user_id) where used_at is null;

-- Service role only. No policy, no grant: a code hash must never be readable
-- through the API, even by its owner.
alter table public.mfa_backup_codes enable row level security;
revoke all on public.mfa_backup_codes from anon, authenticated;

create table if not exists public.auth_security_events (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users(id) on delete set null,
  event      text not null,
  success    boolean not null,
  ip         text,
  detail     text,
  created_at timestamptz not null default now()
);
create index if not exists auth_security_events_lookup
  on public.auth_security_events (user_id, event, created_at desc);
create index if not exists auth_security_events_ip
  on public.auth_security_events (ip, event, created_at desc);

-- Written by the Edge Function (service role) and by the functions below.
-- ADMIN reads; nobody writes through the API.
alter table public.auth_security_events enable row level security;
revoke all on public.auth_security_events from anon, authenticated;
grant select on public.auth_security_events to authenticated;
drop policy if exists auth_security_events_admin_select on public.auth_security_events;
create policy auth_security_events_admin_select on public.auth_security_events
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- Who has 2FA. ADMIN only; everyone else gets zero rows.
-- ---------------------------------------------------------------------
create or replace function public.admin_mfa_status()
returns table (
  user_id           uuid,
  full_name         text,
  email             text,
  role              text,
  has_totp          boolean,
  backup_codes_left integer
)
language sql stable security definer set search_path = '' as $fn$
  select u.id, u.full_name, u.email, u.role,
         exists (
           select 1 from auth.mfa_factors f
            where f.user_id = u.id and f.factor_type = 'totp' and f.status = 'verified'
         ),
         (select count(*)::int from public.mfa_backup_codes b
           where b.user_id = u.id and b.used_at is null)
    from public.users u
   where public.is_admin()
     and u.role <> 'STUDENT'
   order by (u.role = 'ADMIN') desc, u.full_name
$fn$;

-- ---------------------------------------------------------------------
-- Turn mandatory ADMIN 2FA on or off.
--
-- Either direction requires an ADMIN session that has itself passed 2FA, so a
-- stolen admin password alone cannot switch enforcement off. Turning it on is
-- refused while any ADMIN still lacks a verified factor, so nobody is locked
-- out by flipping it early.
-- ---------------------------------------------------------------------
create or replace function public.set_admin_mfa_enforced(enabled boolean)
returns boolean
language plpgsql security definer set search_path = '' as $fn$
declare
  missing integer;
begin
  if not public.is_admin()
     or coalesce((select auth.jwt()) ->> 'aal', 'aal1') <> 'aal2' then
    raise exception 'Bu sozlamani faqat 2FA orqali kirgan ADMIN o‘zgartira oladi'
      using errcode = '42501';
  end if;

  if enabled then
    select count(*) into missing
      from public.users u
     where u.role = 'ADMIN'
       and not exists (
         select 1 from auth.mfa_factors f
          where f.user_id = u.id and f.factor_type = 'totp' and f.status = 'verified'
       );
    if missing > 0 then
      raise exception '% ta ADMIN hali 2FA ni yoqmagan - avval ular yoqishi kerak', missing
        using errcode = 'P0001';
    end if;
  end if;

  update public.security_settings
     set enforce_admin_mfa = enabled, updated_at = now()
   where id;

  insert into public.auth_security_events (user_id, event, success, detail)
  values ((select auth.uid()), 'admin_mfa_enforcement', true, case when enabled then 'on' else 'off' end);

  return enabled;
end
$fn$;

revoke execute on function public.admin_mfa_status(), public.set_admin_mfa_enforced(boolean)
  from public, anon;
grant execute on function public.admin_mfa_status(), public.set_admin_mfa_enforced(boolean)
  to authenticated;
