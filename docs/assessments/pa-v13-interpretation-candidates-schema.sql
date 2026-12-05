-- Already applied to the shared Supabase project. Reproducible reviewed-source staging only.
create table if not exists app_private.pa_v13_interpretation_candidates (
 contract_id text not null references app_private.pa_v13_score_contracts(contract_id),
 assessment_version_id uuid not null references app.assessment_versions(id),
 definition_content_hash text not null check(definition_content_hash ~ '^sha256:[0-9a-f]{64}$'),
 report_locale text not null check(report_locale in ('en','ru','es')),
 review_version text not null,
 payload jsonb not null check(jsonb_typeof(payload)='object' and payload->>'status'='review_only' and jsonb_typeof(payload->'dimensions')='array'),
 payload_sha256 text not null check(payload_sha256 ~ '^sha256:[0-9a-f]{64}$'),
 review_status text not null default 'review_only' check(review_status='review_only'),
 release_enabled boolean not null default false check(release_enabled=false),
 created_at timestamptz not null default now(),
 primary key(contract_id,report_locale,review_version)
);
alter table app_private.pa_v13_interpretation_candidates enable row level security;
revoke all on table app_private.pa_v13_interpretation_candidates from public, anon, authenticated, service_role, hh_app_backend;
comment on table app_private.pa_v13_interpretation_candidates is 'Exact-version, non-runnable reviewer material. Never a replacement for approved app.assessment_interpretation_versions or owner-scoped scoring.';
