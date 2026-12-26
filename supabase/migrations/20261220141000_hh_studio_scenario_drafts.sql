-- Unpublished authoring sources only. No session data or authority to admit a run.
create table app_private.my_coach_scenario_sources (
  owner_id uuid not null references app.accounts(id) on delete cascade,
  id uuid not null,
  revision integer not null default 1 check (revision > 0),
  source jsonb not null check (jsonb_typeof(source)='object' and source->'published'='false'::jsonb and octet_length(source::text)<=131072),
  updated_at timestamptz not null default now(),
  primary key(owner_id,id)
);
alter table app_private.my_coach_scenario_sources enable row level security;
alter table app_private.my_coach_scenario_sources force row level security;
revoke all on app_private.my_coach_scenario_sources from public, anon, authenticated, service_role, hh_app_inbox, hh_crm_backend;
grant select, insert on app_private.my_coach_scenario_sources to hh_app_backend;
grant update(source,revision,updated_at) on app_private.my_coach_scenario_sources to hh_app_backend;
create policy studio_source_owner on app_private.my_coach_scenario_sources for all to hh_app_backend
  using (owner_id=(select auth.uid()) and (select app_private.account_active())
    and current_setting('hh.my_coach_studio_access',true)='verified_admin');
