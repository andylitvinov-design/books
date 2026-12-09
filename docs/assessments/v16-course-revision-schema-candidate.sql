-- Staged schema candidate for the reviewed RU V16 release. Apply through the existing
-- migration process only after isolated DB/CI acceptance. No client answers or scores here.
begin;
create table if not exists app_private.sd_v16_course_revisions (
 catalog_release text not null check (catalog_release = 'hh-self-discovery-v16-ru-20261209-r1'),
 revision_number integer not null check (revision_number >= 2),
 revision jsonb not null,
 published_by uuid not null,
 published_at timestamptz not null default now(),
 primary key (catalog_release, revision_number),
 check (jsonb_typeof(revision) = 'object' and revision->>'schema' = 'hh.self-discovery.v16.revision.v1'
  and (revision->>'number')::integer = revision_number
  and jsonb_typeof(revision->'placements') = 'array' and jsonb_array_length(revision->'placements') = 64)
);
alter table app_private.sd_v16_course_revisions enable row level security;
alter table app_private.sd_v16_course_revisions force row level security;
revoke all on app_private.sd_v16_course_revisions from public, anon, authenticated, hh_app_backend;
grant select, insert on app_private.sd_v16_course_revisions to hh_app_backend;
drop policy if exists sd_v16_revision_read on app_private.sd_v16_course_revisions;
create policy sd_v16_revision_read on app_private.sd_v16_course_revisions
 for select to hh_app_backend using ((select app_private.account_active()) and (select app_private.session_active()));
drop policy if exists sd_v16_revision_publish on app_private.sd_v16_course_revisions;
create policy sd_v16_revision_publish on app_private.sd_v16_course_revisions
 for insert to hh_app_backend with check (
 published_by = (select auth.uid()) and (select app_private.account_active())
 and (select app_private.session_active()) and current_setting('hh.sd_v16_owner_publish',true) = 'approved'
);
commit;
