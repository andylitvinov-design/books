-- Applied to the shared Supabase project as pa_v13_bilingual_review_guidance.
-- Metadata only; no change to RLS, grants or participant scoring.
alter table app_private.pa_v13_dimension_guidance add column if not exists localization_en jsonb;
alter table app_private.pa_v13_guidance_rules add column if not exists localization_en jsonb;
alter table app_private.pa_v13_profile_domain_review add column if not exists localization_en jsonb;
alter table app_private.pa_v13_score_bands add column if not exists localization_en jsonb;
