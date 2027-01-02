BEGIN;
-- Only publication metadata on the existing encrypted intake row. The
-- confirmed public summary remains sealed; no new queue or wider grants.
ALTER TABLE app_private.telegram_owner_router_drafts
 ADD COLUMN github_approved_digest text,
 ADD COLUMN github_publication_ref text,
 ADD COLUMN github_publication_state text,
 ADD COLUMN github_issue_number bigint,
 ADD CONSTRAINT owner_router_github_ref_unique UNIQUE (github_publication_ref),
 ADD CONSTRAINT owner_router_github_issue_unique UNIQUE (github_issue_number),
 ADD CONSTRAINT owner_router_github_receipt_shape CHECK (
  (github_approved_digest IS NULL AND github_publication_ref IS NULL
   AND github_publication_state IS NULL AND github_issue_number IS NULL)
  OR (status='queued' AND chosen_target IS NOT DISTINCT FROM 'dots' AND kind='text'
   AND github_approved_digest IS NOT NULL AND github_approved_digest ~ '^[a-f0-9]{64}$'
   AND github_publication_ref IS NOT NULL AND github_publication_ref ~ '^HH-GH-[A-F0-9]{32}$'
   AND github_publication_state IS NOT NULL AND (
    (github_publication_state IN ('pending','posting','unknown') AND github_issue_number IS NULL)
    OR (github_publication_state='verified' AND github_issue_number IS NOT NULL AND github_issue_number>0)
   )));
COMMIT;
