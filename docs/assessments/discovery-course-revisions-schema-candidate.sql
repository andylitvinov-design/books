-- CANDIDATE ONLY. Apply via reviewed repository migration workflow after isolated DB tests.
-- No personal answers, scores or profile records are stored here.
begin;
create table if not exists app_private.discovery_course_revisions (
 course_id text not null check (course_id ~ '^[a-z][a-z0-9-]{1,79}$'),
 catalog_release text not null check (catalog_release ~ '^hh-[a-z0-9-]{1,120}$'),
 revision_number integer not null check (revision_number >= 2),
 revision jsonb not null,
 published_by uuid not null,
 published_at timestamptz not null default now(),
 primary key (course_id,catalog_release,revision_number),
 check (jsonb_typeof(revision)='object'
   and revision->>'schema' = 'hh.discovery.' || course_id || '.revision.v1'
   and (revision->>'number')::integer=revision_number
   and jsonb_typeof(revision->'placements')='array'
   and jsonb_array_length(revision->'placements') between 1 and 128)
);
alter table app_private.discovery_course_revisions enable row level security;
alter table app_private.discovery_course_revisions force row level security;
revoke all on app_private.discovery_course_revisions from public, anon, authenticated, hh_app_backend;
grant select, insert on app_private.discovery_course_revisions to hh_app_backend;
drop policy if exists discovery_revision_read on app_private.discovery_course_revisions;
create policy discovery_revision_read on app_private.discovery_course_revisions
 for select to hh_app_backend using ((select app_private.account_active()) and (select app_private.session_active()));
drop policy if exists discovery_revision_publish on app_private.discovery_course_revisions;
create policy discovery_revision_publish on app_private.discovery_course_revisions
 for insert to hh_app_backend with check (
 published_by=(select auth.uid()) and (select app_private.account_active())
 and (select app_private.session_active()) and current_setting('hh.discovery_owner_publish',true)='approved'
);
commit;
