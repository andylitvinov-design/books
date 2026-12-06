-- Whole assessment library, metadata only. No participant runs, answers, or results.
-- Approved report version is checked against exact code digest allowlist separately.
with v as(select * from app.assessment_versions where status='published'), a as(
select v.id,v.definition_key,l.locale,
exists(select 1 from app.assessment_interpretation_versions r where r.assessment_version_id=v.id and r.definition_content_hash=v.content_hash and r.report_locale=l.locale and r.interpretation_version='2026-10-17.v3') approved,
exists(select 1 from app_private.pa_v13_interpretation_candidates c where c.assessment_version_id=v.id and c.definition_content_hash=v.content_hash and c.report_locale=l.locale and c.review_status='review_only' and not c.release_enabled and c.payload_sha256='sha256:'||encode(extensions.digest(convert_to(c.payload::text,'UTF8'),'sha256'),'hex')) candidate
from v cross join (values('en'),('ru')) l(locale))
select count(distinct id) versions,count(distinct definition_key) methods,count(*) language_pairs,count(*) filter(where approved) approved_pairs,count(*) filter(where not approved and candidate) candidate_pairs,count(*) filter(where not approved and not candidate) missing_pairs,count(distinct id) filter(where not approved) versions_not_approved from a;

-- Exact numeric structure of every published definition.
with v as (select id,definition_key,definition_version,instrument_locale,scoring_key,definition,questions,definition->'answerScale' scale,definition->'scoring'->'dimensions' dims from app.assessment_versions where status='published'),
q as (select v.*,a.item,coalesce((a.item->>'min')::numeric,(scale->>'min')::numeric) lo,coalesce((a.item->>'max')::numeric,(scale->>'max')::numeric) hi from v cross join lateral jsonb_array_elements(questions) a(item)),
d as(select v.*,s.dim from v cross join lateral jsonb_array_elements(coalesce(dims,'[]'::jsonb)) s(dim))
select (select count(*) from v) versions,(select count(*) from q) questions,
(select count(*) from q where lo is null or hi is null or hi<=lo or lo<>trunc(lo) or hi<>trunc(hi)) invalid_response_bounds,
(select count(*) from d) explicit_dimensions,
(select count(*) from d where dim->>'key' is null or dim->>'method' is null or jsonb_typeof(dim->'items')<>'array' or jsonb_array_length(dim->'items')=0) invalid_dimensions,
(select count(*) from d where exists(select 1 from jsonb_array_elements_text(dim->'items') i(id) where not exists(select 1 from jsonb_array_elements(questions) a(item) where a.item->>'id'=i.id))) unresolved_question_references,
(select count(*) from d where exists(select 1 from jsonb_array_elements_text(coalesce(dim->'reverseItems','[]'::jsonb)) r(id) where not(dim->'items' @> jsonb_build_array(r.id)))) invalid_reverse_references,
(select count(*) from d where (select count(distinct a.item) from jsonb_array_elements_text(dim->'items') a(item))<>jsonb_array_length(dim->'items')) duplicate_item_keys,
(select count(*) from d where coalesce((dim->>'max')::numeric,-1)<coalesce((dim->>'min')::numeric,0)) invalid_scale_ranges,
(select count(*) from v where scoring_key not in ('configured','raw-state','raw-dimensions','bach-flower','mini-ipip-20','cfpb-short-2017','asrs-v1-6-classic','itq-adult-trauma','pcl5-trauma')) unknown_scorers;
