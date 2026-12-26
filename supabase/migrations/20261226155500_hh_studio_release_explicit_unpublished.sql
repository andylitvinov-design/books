-- New immutable review/release rows must include an explicit unpublished source.
-- Do not rewrite or validate historical rows in this migration.
set local lock_timeout = '3s';
alter table app_private.studio_scenario_reviews
 add constraint studio_review_source_explicit_unpublished
 check ((source->'published') is not distinct from 'false'::jsonb) not valid;
alter table app_private.studio_scenario_releases
 add constraint studio_release_source_explicit_unpublished
 check ((source->'published') is not distinct from 'false'::jsonb) not valid;
