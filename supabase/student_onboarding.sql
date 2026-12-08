-- =====================================================================
-- DONG-EUN CONSULTING - STUDENT FIRST SIGN-IN
--
-- Run AFTER schema.sql and rls_policies.sql. Idempotent.
--
-- A student's first sign-in goes through two steps before the cabinet:
--   1. accept the privacy policy (Maxfiylik siyosati), recorded here with
--      its version and time;
--   2. replace the password staff gave them with one of their own.
--
-- Both are recorded on public.users, and neither column is in the
-- column-level UPDATE grant (rls_policies.sql, section 12), so a client
-- cannot simply set them:
--   * privacy_* is written only by accept_privacy_policy(), for the caller;
--   * password_changed_at is written only by the trigger on auth.users,
--     i.e. only when the credential itself really changes. The
--     admin-reset-password Edge Function clears it again, so a password
--     issued by staff always has to be replaced.
--
-- The app reads these columns from the profile. Apply this file BEFORE
-- deploying the frontend that uses them; until then the frontend skips the
-- steps (it only gates when the columns exist).
-- =====================================================================

alter table public.users add column if not exists privacy_version     integer;
alter table public.users add column if not exists privacy_accepted_at timestamptz;
alter table public.users add column if not exists password_changed_at timestamptz;

-- ---------------------------------------------------------------------
-- Consent. The client sends the version of the text it showed; a lower
-- version never overwrites a higher one.
-- ---------------------------------------------------------------------
create or replace function public.accept_privacy_policy(p_version integer)
returns timestamptz
language plpgsql security definer set search_path = '' as $fn$
declare
  v_at timestamptz := now();
begin
  if auth.uid() is null then
    raise exception 'Tizimga kirilmagan' using errcode = '42501';
  end if;
  if p_version is null or p_version < 1 then
    raise exception 'Siyosat versiyasi noto‘g‘ri' using errcode = '22023';
  end if;

  update public.users
     set privacy_version     = greatest(coalesce(privacy_version, 0), p_version),
         privacy_accepted_at = v_at
   where id = auth.uid();
  if not found then
    raise exception 'Profil topilmadi' using errcode = 'P0002';
  end if;
  return v_at;
end
$fn$;

revoke execute on function public.accept_privacy_policy(integer) from public, anon;
grant execute on function public.accept_privacy_policy(integer) to authenticated;

-- ---------------------------------------------------------------------
-- Password changes. Fires for any real change of the credential: the
-- user's own updateUser(), password recovery, and an admin reset (which
-- the Edge Function then clears again).
-- ---------------------------------------------------------------------
create or replace function public.users_stamp_password_changed()
returns trigger
language plpgsql security definer set search_path = '' as $fn$
begin
  update public.users set password_changed_at = now() where id = new.id;
  return new;
end
$fn$;

revoke execute on function public.users_stamp_password_changed() from public, anon, authenticated;

drop trigger if exists users_stamp_password_changed on auth.users;
create trigger users_stamp_password_changed
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function public.users_stamp_password_changed();
