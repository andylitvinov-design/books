-- Holistic House: enforce the existing Personal Coaching owner RLS contract.
-- Policies, grants and encrypted rows are unchanged. SUPERUSER/BYPASSRLS
-- roles keep their PostgreSQL bypass; the application backend has neither.
begin;
set local lock_timeout = '5s';
alter table app_private.personal_coaching_sessions force row level security;
commit;
