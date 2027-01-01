-- CANDIDATE ONLY: not an applied migration. Generate/apply a real migration only
-- after isolated database, consent, export/deletion, account/session and privacy review.
begin;
set local lock_timeout='5s';
create table app_private.business_effectiveness_states (
 account_id uuid primary key references app.accounts(id) on delete cascade,
 payload_ciphertext text check (payload_ciphertext is null or octet_length(payload_ciphertext)<=260000),
 revision integer not null check (revision>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table app_private.business_effectiveness_states enable row level security;
alter table app_private.business_effectiveness_states force row level security;
revoke all on app_private.business_effectiveness_states from public,anon,authenticated;
grant select,insert,update on app_private.business_effectiveness_states to hh_app_backend;
create policy business_effectiveness_owner on app_private.business_effectiveness_states for all to hh_app_backend
 using (account_id=(select auth.uid()) and (select app_private.account_active()))
 with check (account_id=(select auth.uid()) and (select app_private.account_active()));
-- A delete clears ciphertext but retains owner-scoped revision to reject stale
-- writes. Account deletion cascades the tombstone. No HR or organization grant.
commit;
