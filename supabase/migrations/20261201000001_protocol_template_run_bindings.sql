-- No transcript, answers, client identity copy, or clock is stored in this binding.
create table app_private.protocol_template_run_bindings (
  account_id uuid not null references app.accounts(id) on delete cascade,
  protocol_id uuid not null,
  course_run_id uuid not null,
  session_id text not null,
  release_id text not null,
  template_version text not null,
  primary key(account_id, protocol_id),
  foreign key(session_id,release_id,template_version)
    references app_private.protocol_templates(session_id,release_id,version)
);
alter table app_private.protocol_template_run_bindings enable row level security;
alter table app_private.protocol_template_run_bindings force row level security;
revoke all on app_private.protocol_template_run_bindings from public, anon, authenticated;
grant select,insert on app_private.protocol_template_run_bindings to hh_app_backend;
create policy own_protocol_binding_read on app_private.protocol_template_run_bindings
  for select to hh_app_backend using(account_id=auth.uid() and app_private.session_active());
create policy own_protocol_binding_create on app_private.protocol_template_run_bindings
  for insert to hh_app_backend with check(account_id=auth.uid() and app_private.session_active());
