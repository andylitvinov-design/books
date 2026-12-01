-- Compatible editorial extension of the existing personality/video catalogs.
-- No client conversation, provider, storage object, runtime enablement or source
-- overwrite. Published manifests stay immutable; rollback moves one pointer.
begin;

create table if not exists app_private.hh_coach_emotion_video_releases (
 release_id text primary key check(release_id ~ '^[A-Za-z0-9][A-Za-z0-9:_-]{0,119}$'),
 persona_id text not null check(persona_id in ('mira','max','sofia','alex','merlin','harry','genie')),
 camera_group text not null check(camera_group in ('primary','alternate')),
 revision integer not null default 1 check(revision>0),
 status text not null default 'draft' check(status in ('draft','published')),
 document jsonb not null check(jsonb_typeof(document)='object' and octet_length(document::text)<=65536),
 document_sha256 text not null check(document_sha256 ~ '^[a-f0-9]{64}$'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(coalesce(document->>'schema'='hh.coach.emotion-video.v2' and
  document->>'releaseId'=release_id and document->>'personaId'=persona_id and
  document->>'cameraGroup'=camera_group and jsonb_typeof(document->'anchors')='array' and
  jsonb_typeof(document->'assets')='array',false)),
 unique(release_id,persona_id,camera_group)
);
create table if not exists app_private.hh_coach_emotion_video_rollout (
 persona_id text not null,
 camera_group text not null,
 release_id text not null,
 enabled boolean not null default false,
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(persona_id,camera_group),
 foreign key(release_id,persona_id,camera_group)
  references app_private.hh_coach_emotion_video_releases(release_id,persona_id,camera_group)
);
create table if not exists app_private.hh_coach_emotion_video_audit (
 operation_id uuid primary key,
 actor_id uuid not null,
 action text not null check(action in ('create','save','publish','activate','rollback','disable')),
 release_id text not null references app_private.hh_coach_emotion_video_releases(release_id),
 revision integer not null check(revision>0),
 request_sha256 text not null check(request_sha256 ~ '^[a-f0-9]{64}$'),
 document_sha256 text not null check(document_sha256 ~ '^[a-f0-9]{64}$'),
 previous_release_id text,
 created_at timestamptz not null default now()
);

create or replace function app_private.hh_coach_emotion_release_immutable()
returns trigger language plpgsql set search_path=pg_catalog as $function$
begin
 if old.status='published' or new.release_id<>old.release_id or
    new.persona_id<>old.persona_id or new.camera_group<>old.camera_group or
    new.revision<>old.revision+1 then
  raise exception 'EMOTION_RELEASE_IMMUTABLE' using errcode='23514';
 end if;
 return new;
end;
$function$;
revoke all on function app_private.hh_coach_emotion_release_immutable() from public;
drop trigger if exists hh_coach_emotion_release_immutable on app_private.hh_coach_emotion_video_releases;
create trigger hh_coach_emotion_release_immutable before update
 on app_private.hh_coach_emotion_video_releases for each row
 execute function app_private.hh_coach_emotion_release_immutable();

alter table app_private.hh_coach_emotion_video_releases enable row level security;
alter table app_private.hh_coach_emotion_video_rollout enable row level security;
alter table app_private.hh_coach_emotion_video_audit enable row level security;
revoke all on app_private.hh_coach_emotion_video_releases,
 app_private.hh_coach_emotion_video_rollout,app_private.hh_coach_emotion_video_audit
 from public,anon,authenticated,service_role;
grant select,insert,update on app_private.hh_coach_emotion_video_releases,
 app_private.hh_coach_emotion_video_rollout to hh_app_backend;
grant select,insert on app_private.hh_coach_emotion_video_audit to hh_app_backend;

create policy hh_emotion_release_admin_read on app_private.hh_coach_emotion_video_releases
 for select to hh_app_backend using(current_setting('hh.coach_emotion_admin',true)='owner_verified');
create policy hh_emotion_release_published_read on app_private.hh_coach_emotion_video_releases
 for select to hh_app_backend using(status='published' and app_private.account_active());
create policy hh_emotion_release_admin_insert on app_private.hh_coach_emotion_video_releases
 for insert to hh_app_backend with check(current_setting('hh.coach_emotion_admin',true)='owner_verified' and status='draft');
create policy hh_emotion_release_admin_update on app_private.hh_coach_emotion_video_releases
 -- Published rows must remain lockable for pointer operations. The immutable
 -- trigger rejects every actual write to their content, including admin writes.
 for update to hh_app_backend using(current_setting('hh.coach_emotion_admin',true)='owner_verified')
 with check(current_setting('hh.coach_emotion_admin',true)='owner_verified');
create policy hh_emotion_rollout_read on app_private.hh_coach_emotion_video_rollout
 for select to hh_app_backend using(current_setting('hh.coach_emotion_admin',true)='owner_verified' or
  (enabled and app_private.account_active()));
create policy hh_emotion_rollout_admin_insert on app_private.hh_coach_emotion_video_rollout
 for insert to hh_app_backend with check(current_setting('hh.coach_emotion_admin',true)='owner_verified');
create policy hh_emotion_rollout_admin_update on app_private.hh_coach_emotion_video_rollout
 for update to hh_app_backend using(current_setting('hh.coach_emotion_admin',true)='owner_verified')
 with check(current_setting('hh.coach_emotion_admin',true)='owner_verified');
create policy hh_emotion_audit_admin_read on app_private.hh_coach_emotion_video_audit
 for select to hh_app_backend using(current_setting('hh.coach_emotion_admin',true)='owner_verified');
create policy hh_emotion_audit_admin_insert on app_private.hh_coach_emotion_video_audit
 for insert to hh_app_backend with check(current_setting('hh.coach_emotion_admin',true)='owner_verified' and
  actor_id=nullif(current_setting('hh.coach_emotion_actor',true),'')::uuid);

-- Reuse existing source IDs and owner reviews read-only. The original
-- CHECK(NOT runtime_approved) remains; inventory labels do not activate media.
grant select on app_private.hh_coach_reaction_video_assets,
 app_private.hh_coach_video_artistic_reviews,app_private.hh_coach_emotion_video_mapping
 to hh_app_backend;
create policy hh_emotion_source_admin_read on app_private.hh_coach_reaction_video_assets
 for select to hh_app_backend using(current_setting('hh.coach_emotion_admin',true)='owner_verified');
create policy hh_emotion_review_admin_read on app_private.hh_coach_video_artistic_reviews
 for select to hh_app_backend using(current_setting('hh.coach_emotion_admin',true)='owner_verified');
create policy hh_emotion_mapping_admin_read on app_private.hh_coach_emotion_video_mapping
 for select to hh_app_backend using(current_setting('hh.coach_emotion_admin',true)='owner_verified');

commit;
