-- Restrict all future writes without rewriting existing private drafts. Historical validation is separate.
alter table app_private.my_coach_scenario_sources
  add constraint studio_source_explicit_unpublished
  check ((source->'published') is not distinct from 'false'::jsonb) not valid;
