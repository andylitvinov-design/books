BEGIN;
-- Extend the existing FORCE-RLS receipt, retaining all permissions.
ALTER TABLE app_private.telegram_owner_router_drafts
 ADD COLUMN dot_private_admitted_at timestamptz,
 ADD CONSTRAINT owner_router_dot_private_shape CHECK (
   dot_private_admitted_at IS NULL OR
   (status='queued' AND chosen_target IS NOT DISTINCT FROM 'dots' AND kind='text'
    AND task_id IS NOT NULL AND dot_reference IS NOT NULL AND github_publication_state IS NULL)),
 ADD COLUMN dot_execution_run uuid,
 ADD COLUMN dot_execution_generation integer,
 ADD COLUMN dot_execution_until timestamptz,
 ADD COLUMN dot_started_at timestamptz,
 ADD COLUMN dot_start_notice text,
 ADD CONSTRAINT owner_router_dot_start_shape CHECK (
  (dot_execution_run IS NULL AND dot_execution_generation IS NULL AND dot_execution_until IS NULL
   AND dot_started_at IS NULL AND dot_start_notice IS NULL)
  OR ((github_publication_state IS NOT DISTINCT FROM 'verified' OR dot_private_admitted_at IS NOT NULL) AND task_id IS NOT NULL
   AND dot_execution_run IS NOT NULL AND dot_execution_generation IS NOT NULL AND dot_execution_generation>0
   AND dot_execution_until IS NOT NULL AND (
    (dot_started_at IS NULL AND dot_start_notice IS NULL)
    OR (dot_started_at IS NOT NULL AND dot_started_at<dot_execution_until
        AND dot_start_notice IS NOT NULL AND dot_start_notice IN ('pending','posting','sent','unknown')))));
COMMIT;
