import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkStudioSource,studioSource} from '../lib/coaching/studio-standard-draft.mjs'
import {newStudioCourse,normalizeStudioCourse} from '../lib/coaching/studio-course-draft.mjs'
const loc=x=>({ru:'RU '+x,en:'EN '+x,es:'ES '+x})
const scenario={slug:'fixture_safe_draft',edition:1,published:false,title:loc('Title'),description:loc('Description'),stages:['situation','method','insight','support','integration'].map(id=>({id,label:loc(id),fields:[{key:id,label:loc(id),question:loc('Question '+id)}]}))}
const course={...newStudioCourse(),slug:'fixture_safe_course',title:loc('Title'),description:loc('Description')}
const malformed=source=>[undefined,null,true,'false',0].map(value=>{const copy={...source,published:value};if(value===undefined)delete copy.published;return copy})
test('authoring creates explicit unpublished sources and validates exact false',()=>{
 assert.equal(studioSource().published,false);assert.equal(newStudioCourse().published,false)
 assert.equal(checkStudioSource(scenario,[]).published,false)
 assert.equal(normalizeStudioCourse(course).published,false)
 for(const invalid of malformed(scenario))assert.throws(()=>checkStudioSource(invalid,[]))
 for(const invalid of malformed(course))assert.throws(()=>normalizeStudioCourse(invalid))
})
test('candidate database constraint matches JSON boolean false, preserves historical review and does not change admission',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/20261220192500_hh_studio_explicit_unpublished_sources.sql',import.meta.url),'utf8')
 assert.match(sql,/check\s*\(\(source->'published'\) is not distinct from 'false'::jsonb\) not valid/i)
 assert.doesNotMatch(sql,/\b(?:update|delete|insert|grant|revoke|policy|validate constraint|drop constraint)\b/i)
})
test('review and release snapshots require explicit JSON false for future writes only',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/20261226155500_hh_studio_release_explicit_unpublished.sql',import.meta.url),'utf8')
 for(const table of ['reviews','releases']){
  const statement=sql.split(';').find(x=>x.includes('alter table app_private.studio_scenario_'+table))
  assert.ok(statement)
  assert.match(statement,/check\s*\(\(source->'published'\) is not distinct from 'false'::jsonb\) not valid/i)
 }
 assert.doesNotMatch(sql,/\b(?:update|delete|insert|grant|revoke|policy|validate constraint|drop constraint)\b/i)
})
