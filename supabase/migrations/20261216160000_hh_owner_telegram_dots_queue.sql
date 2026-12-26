-- Extend existing private router and existing Commander tasks. No new table,
-- scheduler, secret, grants or delivery provider. Apply before route release.
BEGIN;
ALTER TABLE app_private.telegram_owner_router_drafts
 ADD COLUMN dot_reference text;
ALTER TABLE app_private.telegram_owner_router_drafts
 ADD CONSTRAINT owner_router_dot_reference_unique UNIQUE(dot_reference);
ALTER TABLE app_private.telegram_owner_router_drafts
 DROP CONSTRAINT telegram_owner_router_drafts_status_check,
 DROP CONSTRAINT telegram_owner_router_drafts_chosen_target_check,
 DROP CONSTRAINT owner_router_state_settled;
ALTER TABLE app_private.telegram_owner_router_drafts
 ADD CONSTRAINT telegram_owner_router_drafts_status_check
 CHECK(status IN ('pending','processing','sent','failed','expired','queued')),
 ADD CONSTRAINT telegram_owner_router_drafts_chosen_target_check
 CHECK(chosen_target IS NULL OR chosen_target IN ('council','commander','dots')),
 ADD CONSTRAINT owner_router_state_settled CHECK(
  (status IN ('pending','processing') AND settled_at IS NULL) OR
  (status IN ('sent','failed','expired','queued') AND settled_at IS NOT NULL)),
 ADD CONSTRAINT owner_router_dot_queue_shape CHECK(
  (status='queued' AND chosen_target IS NOT DISTINCT FROM 'dots'
   AND dot_reference IS NOT NULL AND dot_reference ~ '^HH-DOT-[A-F0-9]{32}$'
   AND payload_ciphertext IS NOT NULL)
  OR (status<>'queued' AND chosen_target IS DISTINCT FROM 'dots' AND dot_reference IS NULL));
COMMENT ON COLUMN app_private.telegram_owner_router_drafts.dot_reference IS
 'Opaque independent public-safe receipt reference; no raw Telegram text, owner IDs or Commander task IDs in public GitHub.';
-- Existing FORCE RLS / owner transaction guard and grants remain unchanged.
COMMIT;
