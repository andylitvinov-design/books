-- Candidate, apply only AFTER #6800 migration and independent security review.
-- No new tables, grants, cron or executable provider. Existing FORCE RLS retained.
BEGIN;
ALTER TABLE app_private.telegram_owner_router_drafts
 ADD COLUMN dot_delivery_state text,
 ADD COLUMN dot_delivery_generation integer NOT NULL DEFAULT 0,
 ADD COLUMN dot_delivery_claim uuid,
 ADD COLUMN dot_gmail_message_id text,
 ADD COLUMN dot_gmail_thread_id text,
 ADD COLUMN dot_delivery_updated_at timestamptz;
UPDATE app_private.telegram_owner_router_drafts
 SET dot_delivery_state='registered',dot_delivery_updated_at=now()
 WHERE status='queued' AND chosen_target='dots';
ALTER TABLE app_private.telegram_owner_router_drafts
 DROP CONSTRAINT owner_router_dot_queue_shape,
 ADD CONSTRAINT owner_router_dot_queue_shape CHECK (
   (status='queued' AND chosen_target IS NOT DISTINCT FROM 'dots'
    AND dot_reference IS NOT NULL AND dot_reference ~ '^HH-DOT-[A-F0-9]{32}$'
    AND dot_delivery_state IS NOT NULL
    AND dot_delivery_updated_at IS NOT NULL
    AND (
      (dot_delivery_state IN ('registered','wait_config','claimed','send_unknown','email_sent')
       AND payload_ciphertext IS NOT NULL)
      OR (dot_delivery_state IN ('dot_ack','cancelled','expired') AND payload_ciphertext IS NULL)
    ))
   OR (status<>'queued' AND chosen_target IS DISTINCT FROM 'dots' AND dot_reference IS NULL
       AND dot_delivery_state IS NULL AND dot_delivery_updated_at IS NULL)
 ),
 ADD CONSTRAINT owner_router_dot_delivery_generation CHECK (
  (dot_delivery_generation=0 AND dot_delivery_claim IS NULL AND
   (dot_delivery_state IS NULL OR dot_delivery_state IN ('registered','wait_config','cancelled','expired')))
  OR (dot_delivery_generation=1 AND dot_delivery_claim IS NOT NULL AND
   dot_delivery_state IS NOT NULL AND dot_delivery_state IN ('claimed','send_unknown','email_sent','dot_ack','cancelled'))
 ),
 ADD CONSTRAINT owner_router_dot_delivery_receipt CHECK (
  (dot_delivery_state IS NOT NULL AND dot_delivery_state IN ('email_sent','dot_ack')
   AND dot_gmail_message_id IS NOT NULL AND dot_gmail_message_id ~ '^[A-Za-z0-9_-]{8,128}$'
   AND dot_gmail_thread_id IS NOT NULL AND dot_gmail_thread_id ~ '^[A-Za-z0-9_-]{8,128}$')
  OR ((dot_delivery_state IS NULL OR dot_delivery_state NOT IN ('email_sent','dot_ack'))
   AND dot_gmail_message_id IS NULL AND dot_gmail_thread_id IS NULL)
 );
-- Preserve A's original INSERT/UPDATE contract: A queues without B columns.
-- Before release B, this trigger only initializes metadata; no side effects.
CREATE FUNCTION app_private.hh_dot_delivery_initialize_v1()
 RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.status='queued' AND NEW.chosen_target='dots'
   AND NEW.dot_delivery_state IS NULL THEN
  NEW.dot_delivery_state='registered';
  NEW.dot_delivery_updated_at=now();
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION app_private.hh_dot_delivery_initialize_v1() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER hh_dot_delivery_initialize_v1
 BEFORE INSERT OR UPDATE ON app_private.telegram_owner_router_drafts
 FOR EACH ROW EXECUTE FUNCTION app_private.hh_dot_delivery_initialize_v1();
CREATE INDEX hh_dot_delivery_pending_v1 ON app_private.telegram_owner_router_drafts(dot_delivery_updated_at,dot_reference)
 WHERE chosen_target='dots' AND dot_delivery_state IN ('registered','wait_config','claimed','send_unknown','email_sent');
COMMIT;
