-- Additive: existing owner settings, no new task registry or scheduler.
-- Existing table RLS and backend role are unchanged. Only encrypted secrets.
ALTER TABLE app_private.owner_ai_provider_settings
 ADD COLUMN IF NOT EXISTS dots_oauth_epoch uuid,
 ADD COLUMN IF NOT EXISTS dots_oauth_state_hash text,
 ADD COLUMN IF NOT EXISTS dots_oauth_challenge_ciphertext text,
 ADD COLUMN IF NOT EXISTS dots_oauth_challenge_expires_at timestamptz,
 ADD COLUMN IF NOT EXISTS dots_oauth_grant_ciphertext text,
 ADD COLUMN IF NOT EXISTS dots_oauth_connected_at timestamptz;
ALTER TABLE app_private.owner_ai_provider_settings
 ADD CONSTRAINT owner_dots_oauth_challenge_shape CHECK (
  (dots_oauth_state_hash IS NULL AND dots_oauth_challenge_ciphertext IS NULL AND dots_oauth_challenge_expires_at IS NULL)
  OR (dots_oauth_epoch IS NOT NULL AND dots_oauth_state_hash IS NOT NULL AND dots_oauth_state_hash ~ '^[a-f0-9]{64}$' AND dots_oauth_challenge_ciphertext IS NOT NULL AND dots_oauth_challenge_expires_at IS NOT NULL)),
 ADD CONSTRAINT owner_dots_oauth_grant_shape CHECK (
  (dots_oauth_grant_ciphertext IS NULL) = (dots_oauth_connected_at IS NULL));
