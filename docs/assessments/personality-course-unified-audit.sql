-- Read-only source inventory; never reads customer runs, answers or reports.
-- All counts are version-specific. Draft forms and numeric contracts are not approved clinical instruments.
with p as (
 select instrument_key,array_agg(distinct tier order by tier) tiers from app_private.pa_v13_course_practice group by instrument_key
), c as (
 select c.*,
 (select count(*) from app_private.pa_v13_item_weights w where w.contract_id=c.contract_id) n_weights,
 (select count(*) from app_private.pa_v13_dimension_guidance g where g.contract_id=c.contract_id) n_guides,
 jsonb_array_length(c.dimensions) n_dims,
 case when jsonb_typeof(c.question_metadata)='array' then jsonb_array_length(c.question_metadata) else 0 end n_meta,
 exists(select 1 from app.assessment_versions v
 where v.id=c.assessment_version_id and v.content_hash=c.content_hash and v.status='published'
 and v.questions=v.definition->'questions' and jsonb_array_length(v.questions)=c.question_count
 and v.scoring_key=c.scoring_key and v.scoring_version=c.scoring_version
 and v.definition_version=c.definition_version and v.translation_version=c.translation_version and v.instrument_locale=c.locale
 and not exists(select 1 from jsonb_array_elements(v.questions) q where coalesce(btrim(q->>'text'),'')='' or q->>'id' is null)
 and (select count(distinct q->>'id') from jsonb_array_elements(v.questions) q)=c.question_count) exact_link,
 not exists(select 1 from jsonb_array_elements(c.question_metadata) q
 where coalesce(q->>'min',c.response_schema->'default_scale'->>'min') is null
 or coalesce(q->>'max',c.response_schema->'default_scale'->>'max') is null) response_ranges_present,
 not exists(select 1 from jsonb_array_elements(c.dimensions) d where not exists(select 1 from app_private.pa_v13_dimension_guidance g
 where g.contract_id=c.contract_id and g.dimension_key=coalesce(d->>'key',d->>'name') and btrim(g.meaning_ru)<>'' and btrim(g.recommendation_ru)<>'')) exact_guidance,
 (select count(distinct r.report_locale) from app.assessment_interpretation_versions r
 where r.assessment_version_id=c.assessment_version_id and r.definition_content_hash=c.content_hash
 and r.report_locale in ('en','ru') and jsonb_typeof(r.payload->'dimensions')='array'
 and not exists(select 1 from jsonb_array_elements(c.dimensions) d where not exists
 (select 1 from jsonb_array_elements(r.payload->'dimensions') rd where rd->'signature'->>'key'=coalesce(d->>'key',d->>'name') and jsonb_typeof(rd->'variants')='array' and jsonb_array_length(rd->'variants')>0))) n_report_locales
 from app_private.pa_v13_score_contracts c
), i as (
 select p.instrument_key,p.tiers,m.expected_scored_items,m.import_state,m.rights_status,m.release_enabled,m.source_url,m.candidate_definition,
 (select count(*) from c where c.instrument_key=p.instrument_key and c.exact_link and c.n_meta=c.question_count and c.response_ranges_present) linked_versions,
 (select count(*) from c where c.instrument_key=p.instrument_key and c.contract_state='draft_form' and c.n_meta=c.question_count and c.question_count>0 and c.response_ranges_present and
 ((jsonb_typeof(c.response_schema->'options')='array' and jsonb_array_length(c.response_schema->'options')>0)
 or not exists(select 1 from jsonb_array_elements(c.question_metadata) q where jsonb_typeof(q->'responseAnchors') is distinct from 'array'))) draft_versions,
 (select count(*) from c where c.instrument_key=p.instrument_key and c.n_dims>0 and c.n_weights>0 and c.n_guides=c.n_dims and c.exact_guidance) numeric_guided_contracts,
 (select count(*) from c where c.instrument_key=p.instrument_key and c.exact_link and c.n_report_locales=2) linked_report_en_ru,
 (select count(*) from c where c.instrument_key=p.instrument_key and c.exact_link and c.n_report_locales<2) linked_missing_reports,
 (select coalesce(sum(c.question_count),0) from c where c.instrument_key=p.instrument_key and c.exact_link) linked_questions,
 (select coalesce(sum(c.n_dims),0) from c where c.instrument_key=p.instrument_key and c.exact_link) linked_dims
 from p join app_private.pa_v13_instrument_import m using(instrument_key)
)
select instrument_key,tiers,expected_scored_items,import_state,rights_status,release_enabled,source_url,
 linked_versions,draft_versions,numeric_guided_contracts,linked_report_en_ru,linked_missing_reports,linked_questions,linked_dims,
 case when candidate_definition is null then 0
 when jsonb_typeof(candidate_definition->'localized_candidates')='array' then (select sum(jsonb_array_length(e->'questions')) from jsonb_array_elements(candidate_definition->'localized_candidates') e)
 when jsonb_typeof(candidate_definition->'questions')='array' then jsonb_array_length(candidate_definition->'questions') else 0 end candidate_question_rows
from i order by instrument_key;
