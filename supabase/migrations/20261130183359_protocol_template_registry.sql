-- Definitions only. No client answers, transcripts, or consent are stored here.
create table app_private.protocol_templates (
  session_id text not null check (session_id ~ '^[A-Za-z0-9_-]{1,100}$'),
  release_id text not null default '' check (length(release_id)<=120),
  version text not null check (version ~ '^[A-Za-z0-9_.:-]{1,160}$'),
  payload jsonb not null check (jsonb_typeof(payload)='object'
    and payload ?& array['sessionId','releaseId','templateVersion','schemaVersion','stages','fields']
    and payload->>'sessionId'=session_id and payload->>'templateVersion'=version
    and payload->>'releaseId'=release_id),
  primary key(session_id,release_id,version)
);
create table app_private.protocol_template_heads (
  session_id text not null, release_id text not null, version text not null,
  revision integer not null default 1 check(revision>0),
  primary key(session_id,release_id),
  foreign key(session_id,release_id,version) references app_private.protocol_templates
);
create table app_private.protocol_template_drafts (
  session_id text not null, release_id text not null, parent_revision integer not null check(parent_revision>0),
  revision integer not null check(revision>0), payload jsonb not null,
  primary key(session_id,release_id),
  foreign key(session_id,release_id) references app_private.protocol_template_heads
);
create table app_private.protocol_template_audit (
  session_id text not null, release_id text not null, revision integer not null,
  previous_version text not null, version text not null, actor_id uuid not null,
  operation text not null check(operation in ('publish','rollback')), created_at timestamptz not null default now(),
  primary key(session_id,release_id,revision),
  foreign key(session_id,release_id,version) references app_private.protocol_templates,
  foreign key(session_id,release_id,previous_version) references app_private.protocol_templates
);
alter table app_private.protocol_templates enable row level security;
alter table app_private.protocol_template_heads enable row level security;
alter table app_private.protocol_template_drafts enable row level security;
alter table app_private.protocol_template_audit enable row level security;
alter table app_private.protocol_templates force row level security;
alter table app_private.protocol_template_heads force row level security;
alter table app_private.protocol_template_drafts force row level security;
alter table app_private.protocol_template_audit force row level security;
revoke all on app_private.protocol_templates, app_private.protocol_template_heads,
  app_private.protocol_template_drafts, app_private.protocol_template_audit from public, anon, authenticated, hh_app_backend;
grant select,insert on app_private.protocol_templates,app_private.protocol_template_audit to hh_app_backend;
grant select,update(version,revision) on app_private.protocol_template_heads to hh_app_backend;
grant select,insert,update,delete on app_private.protocol_template_drafts to hh_app_backend;
create policy template_read on app_private.protocol_templates for select to hh_app_backend using ((select app_private.session_active()));
create policy head_read on app_private.protocol_template_heads for select to hh_app_backend using ((select app_private.session_active()));
create policy template_insert on app_private.protocol_templates for insert to hh_app_backend with check (
 (select app_private.session_active()) and current_setting('hh.protocol_editor',true)='1');
create policy head_update on app_private.protocol_template_heads for update to hh_app_backend using (
 (select app_private.session_active()) and current_setting('hh.protocol_editor',true)='1');
create policy draft_editor on app_private.protocol_template_drafts for all to hh_app_backend using (
 (select app_private.session_active()) and current_setting('hh.protocol_editor',true)='1');
create policy audit_editor_read on app_private.protocol_template_audit for select to hh_app_backend using (
 (select app_private.session_active()) and current_setting('hh.protocol_editor',true)='1');
create policy audit_editor_write on app_private.protocol_template_audit for insert to hh_app_backend with check (
 (select app_private.session_active()) and current_setting('hh.protocol_editor',true)='1' and actor_id=(select auth.uid()));
create function app_private.reject_protocol_history_mutation() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
  raise exception 'PROTOCOL_HISTORY_IMMUTABLE';
end;
$$;
revoke all on function app_private.reject_protocol_history_mutation() from public;
create trigger protocol_version_immutable before update or delete on app_private.protocol_templates
for each row execute function app_private.reject_protocol_history_mutation();
create trigger protocol_audit_immutable before update or delete on app_private.protocol_template_audit
for each row execute function app_private.reject_protocol_history_mutation();
