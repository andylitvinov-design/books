-- Internal authoring only. No catalogue, protocol head, voice or entitlement grant.
-- Fail promptly on contention with the existing schema during the migration.
set local lock_timeout = '3s';
create table app_private.studio_scenario_reviews (
 owner_id uuid not null,source_id uuid not null,revision integer not null check(revision>0),review_id uuid not null,
 source jsonb not null check(jsonb_typeof(source)='object' and source->'published'='false'::jsonb),
 session_id text not null,template_version text not null,
 primary key(owner_id,review_id),
 foreign key(owner_id,source_id) references app_private.my_coach_scenario_sources(owner_id,id) on delete cascade
);
create table app_private.studio_scenario_releases (
 owner_id uuid not null,source_id uuid not null,revision integer not null check(revision>0),review_id uuid not null,release_id uuid not null,
 slug text not null,prior_release_id uuid,prior_head_revision integer not null check(prior_head_revision>=0),session_id text not null unique,protocol_release_id text not null default '' check(protocol_release_id=''),template_version text not null,
 source jsonb not null check(jsonb_typeof(source)='object' and source->'published'='false'::jsonb),
 primary key(owner_id,release_id),
 unique(owner_id,slug,release_id),
 foreign key(owner_id,source_id) references app_private.my_coach_scenario_sources(owner_id,id) on delete cascade,
 foreign key(owner_id,review_id) references app_private.studio_scenario_reviews(owner_id,review_id) on delete cascade,
 foreign key(session_id,protocol_release_id,template_version) references app_private.protocol_templates(session_id,release_id,version)
);
create index studio_scenario_reviews_source_idx
 on app_private.studio_scenario_reviews(owner_id,source_id);
create index studio_scenario_releases_history_idx
 on app_private.studio_scenario_releases(owner_id,source_id,slug,revision desc,release_id);
create index studio_scenario_releases_review_idx
 on app_private.studio_scenario_releases(owner_id,review_id);
alter table app_private.studio_scenario_reviews enable row level security;
alter table app_private.studio_scenario_reviews force row level security;
alter table app_private.studio_scenario_releases enable row level security;
alter table app_private.studio_scenario_releases force row level security;
revoke all on app_private.studio_scenario_reviews,app_private.studio_scenario_releases from public,anon,authenticated,service_role,hh_app_inbox,hh_crm_backend,hh_app_backend;
grant select,insert on app_private.studio_scenario_reviews,app_private.studio_scenario_releases to hh_app_backend;
create policy studio_scenario_review_owner_read on app_private.studio_scenario_reviews for select to hh_app_backend
 using(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');
create policy studio_scenario_review_owner_insert on app_private.studio_scenario_reviews for insert to hh_app_backend
 with check(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');
create policy studio_scenario_release_owner_read on app_private.studio_scenario_releases for select to hh_app_backend
 using(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');
create policy studio_scenario_release_owner_insert on app_private.studio_scenario_releases for insert to hh_app_backend
 with check(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');
-- No public view, no protocol head, no voice admission and no public release yet.

-- Separate mutable pointer. Immutable release rows and template pins remain
-- available to a future reviewed continuation/rollback adapter.
create table app_private.studio_scenario_heads (
 slug text primary key,owner_id uuid not null,source_id uuid not null,active_release_id uuid,revision integer not null check(revision>0),
 -- One stable identity per authored source, including unpublished/rolled-back heads.
 unique(owner_id,source_id),
 foreign key(owner_id,source_id) references app_private.my_coach_scenario_sources(owner_id,id) on delete cascade,
 foreign key(owner_id,slug,active_release_id) references app_private.studio_scenario_releases(owner_id,slug,release_id) on delete cascade
);
alter table app_private.studio_scenario_heads enable row level security;
alter table app_private.studio_scenario_heads force row level security;
revoke all on app_private.studio_scenario_heads from public,anon,authenticated,service_role,hh_app_inbox,hh_crm_backend,hh_app_backend;
grant select,insert on app_private.studio_scenario_heads to hh_app_backend;
grant update(active_release_id,revision) on app_private.studio_scenario_heads to hh_app_backend;
create policy studio_scenario_head_owner_read on app_private.studio_scenario_heads for select to hh_app_backend
 using(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');
create policy studio_scenario_head_owner_insert on app_private.studio_scenario_heads for insert to hh_app_backend
 with check(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');
create policy studio_scenario_head_owner_update on app_private.studio_scenario_heads for update to hh_app_backend
 using(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin')
 with check(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');

create table app_private.studio_scenario_pointer_operations (
 owner_id uuid not null references app.accounts(id) on delete cascade,operation_id uuid not null,slug text not null,
 previous_release_id uuid, target_release_id uuid, expected_revision integer not null check(expected_revision>0),
 action text not null check(action in ('rollback','unpublish')),
 primary key(owner_id,operation_id),
 check((action='unpublish')=(target_release_id is null))
);
alter table app_private.studio_scenario_pointer_operations enable row level security;
alter table app_private.studio_scenario_pointer_operations force row level security;
revoke all on app_private.studio_scenario_pointer_operations from public,anon,authenticated,service_role,hh_app_inbox,hh_crm_backend,hh_app_backend;
grant select,insert on app_private.studio_scenario_pointer_operations to hh_app_backend;
create policy studio_scenario_pointer_owner_read on app_private.studio_scenario_pointer_operations for select to hh_app_backend
 using(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');
create policy studio_scenario_pointer_owner_insert on app_private.studio_scenario_pointer_operations for insert to hh_app_backend
 with check(owner_id=(select auth.uid()) and (select app_private.account_active()) and current_setting('hh.my_coach_studio_access',true)='verified_admin');
