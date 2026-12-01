-- Storage used by the signed-in coaching profile for consent and its operation receipts.
-- Profile answers continue to use the existing encrypted personal_coaching_sessions.
-- Compatible with environments where the full care-journey schema already exists.

CREATE TABLE IF NOT EXISTS app_private.client_ai_memory_settings (
  account_id uuid PRIMARY KEY REFERENCES app.accounts(id) ON DELETE CASCADE,
  memory_enabled boolean NOT NULL DEFAULT false,
  sensitive_enabled boolean NOT NULL DEFAULT false,
  chat_history_enabled boolean NOT NULL DEFAULT false,
  master_sharing_enabled boolean NOT NULL DEFAULT false,
  reminders_enabled boolean NOT NULL DEFAULT false,
  third_party_inference_enabled boolean NOT NULL DEFAULT false,
  consent_version text NOT NULL DEFAULT 'client-ai-memory-v2'
    CHECK (consent_version = 'client-ai-memory-v2'),
  opted_in_at timestamptz,
  revoked_at timestamptz,
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_private.client_ai_memory_audit (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES app.accounts(id) ON DELETE CASCADE,
  actor_account_id uuid NOT NULL REFERENCES app.accounts(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN
    ('consent_enabled','consent_revoked','item_confirmed','item_edited',
     'item_forgotten','all_forgotten','share_granted','share_revoked',
     'task_offered','task_changed','task_reviewed')),
  record_id uuid,
  operation_id uuid NOT NULL,
  request_hash text CHECK(request_hash IS NULL OR request_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(account_id,operation_id)
);
CREATE INDEX IF NOT EXISTS client_ai_memory_audit_owner_idx
  ON app_private.client_ai_memory_audit(account_id,created_at);

ALTER TABLE app_private.client_ai_memory_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.client_ai_memory_settings FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.client_ai_memory_settings FROM PUBLIC,anon,authenticated,hh_app_inbox;
GRANT SELECT,INSERT,UPDATE ON app_private.client_ai_memory_settings TO hh_app_backend;
DROP POLICY IF EXISTS client_ai_settings_select ON app_private.client_ai_memory_settings;
CREATE POLICY client_ai_settings_select ON app_private.client_ai_memory_settings
 FOR SELECT TO hh_app_backend USING(account_id=(SELECT auth.uid()) AND (SELECT app_private.account_active()));
DROP POLICY IF EXISTS client_ai_settings_insert ON app_private.client_ai_memory_settings;
CREATE POLICY client_ai_settings_insert ON app_private.client_ai_memory_settings
 FOR INSERT TO hh_app_backend WITH CHECK(account_id=(SELECT auth.uid()) AND (SELECT app_private.account_active()));
DROP POLICY IF EXISTS client_ai_settings_update ON app_private.client_ai_memory_settings;
CREATE POLICY client_ai_settings_update ON app_private.client_ai_memory_settings
 FOR UPDATE TO hh_app_backend USING(account_id=(SELECT auth.uid()) AND (SELECT app_private.account_active()))
 WITH CHECK(account_id=(SELECT auth.uid()) AND (SELECT app_private.account_active()));

ALTER TABLE app_private.client_ai_memory_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.client_ai_memory_audit FORCE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.client_ai_memory_audit FROM PUBLIC,anon,authenticated,hh_app_inbox;
GRANT SELECT,INSERT ON app_private.client_ai_memory_audit TO hh_app_backend;
DROP POLICY IF EXISTS client_ai_audit_select ON app_private.client_ai_memory_audit;
CREATE POLICY client_ai_audit_select ON app_private.client_ai_memory_audit
 FOR SELECT TO hh_app_backend USING(account_id=(SELECT auth.uid()) AND (SELECT app_private.account_active()));
DROP POLICY IF EXISTS client_ai_audit_insert ON app_private.client_ai_memory_audit;
CREATE POLICY client_ai_audit_insert ON app_private.client_ai_memory_audit
 FOR INSERT TO hh_app_backend WITH CHECK(actor_account_id=(SELECT auth.uid()) AND
   account_id=(SELECT auth.uid()) AND (SELECT app_private.account_active()));
