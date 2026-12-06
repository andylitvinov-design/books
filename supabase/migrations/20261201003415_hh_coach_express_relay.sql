-- One server-owned slot per account and character. No audio, text or profile data is stored here.
create table app_private.coach_express_relay_sessions(
  account_id uuid not null references auth.users(id) on delete cascade,
  persona_id text not null check(persona_id in ('mira','max','sofia','alex','merlin','harry','genie','caesar')),
  session_id uuid not null,
  locale text not null check(locale in ('en','ru','es')),
  deadline_at timestamptz not null,
  claim_id uuid,
  connection_id uuid,
  activated boolean not null default false,
  primary key(account_id,persona_id)
);
alter table app_private.coach_express_relay_sessions enable row level security;
alter table app_private.coach_express_relay_sessions force row level security;
revoke all on app_private.coach_express_relay_sessions from public,anon,authenticated,hh_app_backend;
grant select,insert,update on app_private.coach_express_relay_sessions to hh_app_backend;
create policy coach_express_relay_owner on app_private.coach_express_relay_sessions to hh_app_backend
using(account_id=(select auth.uid()) and (select app_private.account_active()))
with check(account_id=(select auth.uid()) and (select app_private.account_active()));
