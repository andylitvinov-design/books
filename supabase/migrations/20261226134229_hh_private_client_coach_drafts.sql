-- Encrypted private authoring only. No catalogue, provider or launch permission.
set local lock_timeout = '3s';
create table app_private.client_coach_drafts (
 account_id uuid not null references app.accounts(id) on delete cascade,
 coach_id uuid not null,
 revision integer not null check (revision between 1 and 2147483646),
 state text not null default 'active' check (state in ('active','discarded')),
 payload_ciphertext text,
 updated_at timestamptz not null default now(),
 primary key (account_id,coach_id),
 check ((state='active' and payload_ciphertext is not null and length(payload_ciphertext) between 1 and 50000) or
        (state='discarded' and payload_ciphertext is null))
);
create index client_coach_drafts_owner_recent_idx on app_private.client_coach_drafts(account_id,updated_at desc,coach_id) where state='active';
alter table app_private.client_coach_drafts enable row level security;
alter table app_private.client_coach_drafts force row level security;
revoke all on app_private.client_coach_drafts from public,anon,authenticated,service_role,hh_app_inbox,hh_crm_backend,hh_app_backend;
grant select,insert on app_private.client_coach_drafts to hh_app_backend;
grant update (revision,state,payload_ciphertext,updated_at) on app_private.client_coach_drafts to hh_app_backend;
create policy client_coach_owner_select on app_private.client_coach_drafts for select to hh_app_backend
 using (account_id=(select auth.uid()) and (select app_private.account_active()));
create policy client_coach_owner_insert on app_private.client_coach_drafts for insert to hh_app_backend
 with check (account_id=(select auth.uid()) and (select app_private.account_active()));
create policy client_coach_owner_update on app_private.client_coach_drafts for update to hh_app_backend
 using (account_id=(select auth.uid()) and (select app_private.account_active()))
 with check (account_id=(select auth.uid()) and (select app_private.account_active()));
comment on table app_private.client_coach_drafts is 'Private encrypted user-authored coach draft. No public catalogue or provider admission. Discard removes content and keeps minimal revision tombstone; account deletion cascades.';
