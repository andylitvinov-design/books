BEGIN;
ALTER TABLE app_private.telegram_owner_router_drafts
 ADD COLUMN dot_delivery_body_sha256 text,
 ADD COLUMN dot_delivery_armed_at timestamptz,
 ADD COLUMN dot_delivery_inbound_sha256 text,
 ADD COLUMN dot_delivery_inbound_at timestamptz,
 ADD CONSTRAINT hh_dots_delivery_body_proof_pair
 CHECK ((dot_delivery_body_sha256 IS NULL AND dot_delivery_armed_at IS NULL)
   OR (dot_delivery_body_sha256 IS NOT NULL AND dot_delivery_armed_at IS NOT NULL
       AND dot_delivery_body_sha256 ~ '^[a-f0-9]{64}$'
       AND dot_delivery_state IS NOT NULL AND dot_delivery_state IN ('send_unknown','email_sent','dot_ack'))),
 ADD CONSTRAINT hh_dots_delivery_inbound_proof_pair
 CHECK ((dot_delivery_inbound_sha256 IS NULL AND dot_delivery_inbound_at IS NULL)
   OR (dot_delivery_inbound_sha256 IS NOT NULL AND dot_delivery_inbound_at IS NOT NULL
       AND dot_delivery_body_sha256 IS NOT NULL AND dot_delivery_armed_at IS NOT NULL
       AND dot_delivery_inbound_sha256 ~ '^[a-f0-9]{64}$'
       AND dot_delivery_inbound_at >= dot_delivery_armed_at AND dot_delivery_inbound_at < expires_at
       AND dot_delivery_state IS NOT NULL AND dot_delivery_state IN ('email_sent','dot_ack')));
COMMIT;
