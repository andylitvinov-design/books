-- Add Anti-Stress storage and align the existing shared credential table with
-- the server adapters. Existing Clarity leases retain their original window.
-- Schema alone does not activate the relay or authorize provider use.
alter table app_private.clarity_live_credential_windows
 add column program_kind text not null default 'clarity'
  constraint coaching_credential_program_kind check(program_kind in ('clarity','therapy')),
 add constraint coaching_therapy_credential_duration
  check(program_kind <> 'therapy' or possible_expires_at_ms-reserved_at_ms<=900000);
grant update(program_kind) on app_private.clarity_live_credential_windows to hh_app_backend;

create table app_private.anti_stress_runs (
 account_id uuid not null references app.accounts(id) on delete cascade,
 id uuid not null,
 revision bigint not null check(revision>=1),
 payload_ciphertext text not null,
 live_active boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(account_id,id)
);
create unique index anti_stress_one_live_run on app_private.anti_stress_runs(account_id) where live_active;
create table app_private.anti_stress_sessions (
 account_id uuid not null,
 course_run_id uuid not null,
 session_number smallint not null check(session_number between 1 and 3),
 protocol_id uuid not null,
 review_revision bigint not null default 0 check(review_revision>=0),
 ledger_ciphertext text,
 log_ciphertext text,
 last_reviewed_at_ms bigint check(last_reviewed_at_ms is null or (last_reviewed_at_ms between 0 and 8640000000000000 and review_revision>0)),
 check((review_revision=0)=(ledger_ciphertext is null)),
 check((review_revision=0)=(log_ciphertext is null)),
 meditation_revision bigint not null default 0 check(meditation_revision>=0),
 meditation_ciphertext text,
 check((meditation_revision=0)=(meditation_ciphertext is null)),
 primary key(account_id,course_run_id,session_number),
 unique(account_id,protocol_id),
 foreign key(account_id,course_run_id) references app_private.anti_stress_runs(account_id,id) on delete cascade
);
create index anti_stress_latest_review on app_private.anti_stress_sessions(account_id,last_reviewed_at_ms desc,protocol_id desc) where last_reviewed_at_ms is not null;
alter table app_private.anti_stress_runs enable row level security;
alter table app_private.anti_stress_runs force row level security;
alter table app_private.anti_stress_sessions enable row level security;
alter table app_private.anti_stress_sessions force row level security;
revoke all on app_private.anti_stress_runs,app_private.anti_stress_sessions from public,anon,authenticated;
grant select,insert on app_private.anti_stress_runs,app_private.anti_stress_sessions to hh_app_backend;
grant update(revision,payload_ciphertext,live_active,updated_at) on app_private.anti_stress_runs to hh_app_backend;
grant update(review_revision,ledger_ciphertext,log_ciphertext,last_reviewed_at_ms,meditation_revision,meditation_ciphertext) on app_private.anti_stress_sessions to hh_app_backend;
create policy anti_stress_run_select on app_private.anti_stress_runs for select to hh_app_backend using(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy anti_stress_run_insert on app_private.anti_stress_runs for insert to hh_app_backend with check(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy anti_stress_run_update on app_private.anti_stress_runs for update to hh_app_backend using(account_id=(select auth.uid()) and (select app_private.account_active())) with check(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy anti_stress_session_select on app_private.anti_stress_sessions for select to hh_app_backend using(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy anti_stress_session_insert on app_private.anti_stress_sessions for insert to hh_app_backend with check(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy anti_stress_session_update on app_private.anti_stress_sessions for update to hh_app_backend using(account_id=(select auth.uid()) and (select app_private.account_active())) with check(account_id=(select auth.uid()) and (select app_private.account_active()));
