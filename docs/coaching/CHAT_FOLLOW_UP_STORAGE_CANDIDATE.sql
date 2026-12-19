-- Design candidate only, intentionally outside the migrations directory.
-- No runtime writes are granted. Consent writers and a locked worker require
-- separate review; no automatic enrolment, copied transcripts, or scheduler.
BEGIN;
CREATE TABLE app_private.coach_checkin_consent (
 account_id uuid PRIMARY KEY REFERENCES app.accounts(id) ON DELETE CASCADE,
 generation bigint NOT NULL CHECK (generation > 0),
 enabled_at timestamptz NOT NULL,
 revoked_at timestamptz,
 CHECK (revoked_at IS NULL OR revoked_at >= enabled_at)
);
CREATE TABLE app_private.coach_checkin_receipts (
 account_id uuid NOT NULL REFERENCES app.accounts(id) ON DELETE CASCADE,
 source_key text NOT NULL CHECK (source_key ~ '^[0-9a-f]{64}$'),
 message_key text NOT NULL CHECK (message_key ~ '^[0-9a-f]{64}$'),
 source_session_id uuid NOT NULL,
 coach_id text NOT NULL CHECK (coach_id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
 locale text NOT NULL CHECK (locale IN ('ru','en','es')),
 release text NOT NULL CHECK (release = 'hh-chat-follow-up-v1-20261214'),
 grant_generation bigint NOT NULL CHECK (grant_generation > 0),
 due_at timestamptz NOT NULL,
 committed_at timestamptz NOT NULL,
 CHECK (committed_at >= due_at AND committed_at <= due_at + interval '48 hours'),
 PRIMARY KEY (account_id,source_key),
 UNIQUE (account_id,message_key)
);
CREATE INDEX coach_checkin_receipts_owner_recent
 ON app_private.coach_checkin_receipts(account_id,coach_id,committed_at DESC);
ALTER TABLE app_private.coach_checkin_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.coach_checkin_consent FORCE ROW LEVEL SECURITY;
ALTER TABLE app_private.coach_checkin_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.coach_checkin_receipts FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.coach_checkin_consent,app_private.coach_checkin_receipts FROM PUBLIC,anon,authenticated;
GRANT SELECT ON app_private.coach_checkin_consent,app_private.coach_checkin_receipts TO hh_app_backend;
CREATE POLICY coach_checkin_consent_read ON app_private.coach_checkin_consent FOR SELECT TO hh_app_backend
 USING (account_id=(SELECT auth.uid()) AND (SELECT app_private.account_active()));
CREATE POLICY coach_checkin_receipts_read ON app_private.coach_checkin_receipts FOR SELECT TO hh_app_backend
 USING (account_id=(SELECT auth.uid()) AND (SELECT app_private.account_active()));
COMMIT;
