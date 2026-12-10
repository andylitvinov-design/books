-- PROPOSAL ONLY. Do not activate until protected PG17 isolation, export/deletion
-- acceptance and explicit schema/feature release gates are complete.
-- Separate delivery ledger, not a second conversation archive or client memory.
create table app_private.coach_companion_inboxes (
 account_id uuid primary key references app.accounts(id) on delete cascade,
 payload_ciphertext text not null check(char_length(payload_ciphertext) between 1 and 120000),
 revision bigint not null check(revision>=1),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table app_private.coach_companion_inboxes enable row level security;
alter table app_private.coach_companion_inboxes force row level security;
revoke all on app_private.coach_companion_inboxes from public,anon,authenticated;
grant select,insert,delete on app_private.coach_companion_inboxes to hh_app_backend;
grant update(payload_ciphertext,revision,updated_at) on app_private.coach_companion_inboxes to hh_app_backend;
create policy coach_companion_select on app_private.coach_companion_inboxes for select to hh_app_backend
 using(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coach_companion_insert on app_private.coach_companion_inboxes for insert to hh_app_backend
 with check(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coach_companion_update on app_private.coach_companion_inboxes for update to hh_app_backend
 using(account_id=(select auth.uid()) and (select app_private.account_active()))
 with check(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coach_companion_delete on app_private.coach_companion_inboxes for delete to hh_app_backend
 using(account_id=(select auth.uid()) and (select app_private.account_active()));
-- Account ownership is immutable. Account deletion cascades. Server encrypts
-- only bounded opt-in state, event hashes and editorial messages; never raw test
-- scores, user notes, audio or transcripts. No worker role or external delivery.
