-- Review and test on an isolated database before any separate production approval.
begin;

create table app_private.my_coach_studio_drafts (
  id uuid primary key,
  owner_id uuid not null references app.accounts(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z][a-z0-9-]{1,63}$'),
  revision integer not null default 1 check (revision > 0),
  content jsonb not null check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 262144),
  media jsonb check (media is null or jsonb_typeof(media) = 'object' and octet_length(media::text) <= 4096),
  reviewed_revision integer check (reviewed_revision between 1 and revision),
  active_version integer check (active_version > 0),
  updated_at timestamptz not null default now()
);

create index my_coach_studio_owner_updated on app_private.my_coach_studio_drafts
  (owner_id, updated_at desc, id);

alter table app_private.my_coach_studio_drafts enable row level security;
alter table app_private.my_coach_studio_drafts force row level security;
revoke all on app_private.my_coach_studio_drafts from public, anon, authenticated, service_role, hh_app_inbox, hh_crm_backend;
grant select, insert on app_private.my_coach_studio_drafts to hh_app_backend;
grant update (revision, content, media, reviewed_revision, active_version, updated_at) on app_private.my_coach_studio_drafts to hh_app_backend;

create policy my_coach_studio_owner_draft on app_private.my_coach_studio_drafts
  for all to hh_app_backend
  using (owner_id = (select auth.uid())
    and (select app_private.account_active())
    and current_setting('hh.my_coach_studio_access', true) = 'verified_admin')
  with check (owner_id = (select auth.uid())
    and (select app_private.account_active())
    and current_setting('hh.my_coach_studio_access', true) = 'verified_admin');


create table app_private.my_coach_studio_versions (
  draft_id uuid not null references app_private.my_coach_studio_drafts(id) on delete cascade,
  revision integer not null check (revision > 0),
  content jsonb not null,
  media jsonb not null,
  approved_at timestamptz not null default now(),
  primary key (draft_id, revision)
);

alter table app_private.my_coach_studio_drafts add constraint my_coach_studio_release_pointer
  foreign key (id, active_version) references app_private.my_coach_studio_versions(draft_id, revision);

create table app_private.my_coach_studio_releases (
  operation_id uuid primary key,
  draft_id uuid not null references app_private.my_coach_studio_drafts(id) on delete cascade,
  actor_id uuid not null,
  action text not null check (action in ('publish', 'rollback', 'unpublish')),
  old_version integer,
  new_version integer,
  created_at timestamptz not null default now(),
  foreign key (draft_id, old_version) references app_private.my_coach_studio_versions(draft_id, revision),
  foreign key (draft_id, new_version) references app_private.my_coach_studio_versions(draft_id, revision),
  check ((action = 'unpublish') = (new_version is null))
);

alter table app_private.my_coach_studio_versions enable row level security;
alter table app_private.my_coach_studio_versions force row level security;
alter table app_private.my_coach_studio_releases enable row level security;
alter table app_private.my_coach_studio_releases force row level security;
revoke all on app_private.my_coach_studio_versions, app_private.my_coach_studio_releases
  from public, anon, authenticated, service_role, hh_app_inbox, hh_crm_backend;
grant select, insert on app_private.my_coach_studio_versions, app_private.my_coach_studio_releases to hh_app_backend;
create policy my_coach_studio_owner_versions on app_private.my_coach_studio_versions
  for all to hh_app_backend
  using (exists (select 1 from app_private.my_coach_studio_drafts where id = draft_id))
  with check (exists (select 1 from app_private.my_coach_studio_drafts where id = draft_id));
create policy my_coach_studio_owner_releases on app_private.my_coach_studio_releases
  for all to hh_app_backend
  using (exists (select 1 from app_private.my_coach_studio_drafts where id = draft_id))
  with check (actor_id = (select auth.uid())
    and exists (select 1 from app_private.my_coach_studio_drafts where id = draft_id));

-- Definer view owned by the migration role. Read access is limited to the app
-- backend and the exact active snapshot. Private passport fields never enter it.
create view app_private.my_coach_studio_public_cards with (security_barrier = true) as
select d.slug, v.revision,
  v.content #> '{publicContent,persona,name}' as name,
  v.content #> '{publicContent,persona,role}' as role,
  v.content #> '{publicContent,persona,description}' as description,
  v.content #> '{publicContent,persona,approach}' as approach,
  v.content #> '{publicContent,persona,suitable}' as suitable,
  v.content #> '{publicContent,persona,opening}' as opening,
  v.content #> '{publicContent,compact,quote}' as quote,
  v.media -> 'alt' as alt,
  v.media ->> 'version' as media_version,
  v.media -> 'variants' as variants
from app_private.my_coach_studio_drafts d
join app_private.my_coach_studio_versions v on v.draft_id = d.id and v.revision = d.active_version;
revoke all on app_private.my_coach_studio_public_cards from public, anon, authenticated, service_role, hh_app_inbox, hh_crm_backend;
grant select on app_private.my_coach_studio_public_cards to hh_app_backend;

commit;
