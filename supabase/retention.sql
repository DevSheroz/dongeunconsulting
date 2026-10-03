-- =====================================================================
-- DONG-EUN CONSULTING — DATA RETENTION
--
-- Run AFTER schema.sql, rls_policies.sql and mfa.sql. Idempotent:
-- cron.schedule() with an existing job name replaces that job.
--
-- activity_logs is append-only for every API role (no update/delete grant),
-- so pruning happens here, in a pg_cron job that runs as the database owner.
-- Entries older than 6 months are deleted permanently, nightly at 03:15 UTC
-- (08:15 in Tashkent). Decided 2026-10-03; change the interval below to
-- change the window.
-- =====================================================================

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'prune-activity-logs',
  '15 3 * * *',
  $$delete from public.activity_logs where created_at < now() - interval '6 months'$$
);
