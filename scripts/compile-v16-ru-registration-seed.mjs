// Offline release gate. Write SQL only for an explicitly approved list of exact, canonical RU IDs.
// No database connection or production side effect.
import {readFile,writeFile} from 'node:fs/promises'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {V16_RU_EDITIONS} from '../data/assessments/v16-ru-edition-release.mjs'
import {V16_RUSSIAN_REVIEW_DEFINITIONS} from '../data/assessments/v16-russian-review-definitions.mjs'
import {exactV16RussianDefinition} from '../lib/app/personality-v16-russian-release.mjs'
export function makeV16RussianRegistrationSql(definitions){
 const payload=JSON.stringify(definitions)
 if(payload.includes('$hh_v16_ru$'))throw Error('V16_RU_SEED_UNSAFE_DELIMITER')
 return `-- Generated from exact source-pinned RU review candidates.
-- Do NOT apply before canonical registry integration, explicit source/linguistic approval and isolated DB/CI.
begin;
do $$
declare d jsonb;
begin
 for d in select value from jsonb_array_elements($hh_v16_ru$
${payload}
$hh_v16_ru$::jsonb) loop
 if d->>'instrumentLocale'<>'ru' then raise exception 'Non-Russian candidate'; end if;
 if exists (select 1 from app.assessment_versions where id=(d->>'id')::uuid and (definition<>d or questions<>d->'questions' or content_hash<>d->>'contentHash')) then raise exception 'Conflicting Russian ID %',d->>'id'; end if;
 if exists (select 1 from app.assessment_versions where definition_key=d->>'key' and definition_version=d->>'version' and instrument_locale=d->>'instrumentLocale' and id<>(d->>'id')::uuid) then raise exception 'Conflicting Russian version %',d->>'key'; end if;
 insert into app.assessment_versions(id,definition_key,definition_version,instrument_locale,translation_version,definition,questions,answer_schema,scoring_key,scoring_version,result_schema,timeframe,source_metadata,content_hash) values((d->>'id')::uuid,d->>'key',d->>'version',d->>'instrumentLocale',d->>'translationVersion',d,d->'questions',jsonb_build_object('type','integer','minimum',(d->'answerScale'->>'min')::int,'maximum',(d->'answerScale'->>'max')::int),d->>'scoringKey',d->>'scoringVersion',jsonb_build_object('version',d->>'resultVersion'),d->>'timeframe',d->'source',d->>'contentHash') on conflict(id) do nothing;
 end loop;
end $$;
commit;
`
}
export function approvedV16RussianSeedDefinitions(ids,lookup=getDefinitionById){
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('V16_RU_SEED_APPROVAL_REQUIRED')
 return ids.map(id=>{
  const edition=V16_RU_EDITIONS.find(e=>e.pin.id===id&&e.stage==='review-candidate')
  const definition=V16_RUSSIAN_REVIEW_DEFINITIONS.find(d=>d.id===id)
  if(!edition||!exactV16RussianDefinition(edition,definition))throw Error('V16_RU_SEED_NOT_ELIGIBLE')
  const canonical=lookup(id)
  if(canonicalJSON(canonical)!==canonicalJSON(definition))throw Error('V16_RU_SEED_CANONICAL_MISMATCH')
  return definition
 })
}
if(process.argv[1]&&new URL('file://'+process.argv[1]).href===import.meta.url){
 const approvalPath=process.argv[2],output=process.argv[3]
 if(!approvalPath||!output)throw Error('Explicit approval manifest and output required')
 const approval=JSON.parse(await readFile(approvalPath,'utf8'))
 if(approval?.release!=="hh-self-discovery-v16-ru-20261209-r1"||approval?.approved!==true)throw Error('V16_RU_SEED_APPROVAL_REQUIRED')
 await writeFile(output,makeV16RussianRegistrationSql(approvedV16RussianSeedDefinitions(approval.definitionIds)))
}
