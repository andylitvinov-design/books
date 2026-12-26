import assert from 'node:assert/strict'
import test from 'node:test'
import {studioSource,checkStudioSource as compile} from '../lib/coaching/studio-standard-draft.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '../lib/coaching/scenario-modules/runtime-index.mjs'
import {checkStudioSource} from '../lib/app/studio-validated-source.mjs'

const draft=row=>({...structuredClone(studioSource(row)),slug:'studio_schema_preview'})
for(const row of rows)test('server accepts an editable copy of '+row.id,()=>{
 const source=draft(row)
 assert.deepEqual(checkStudioSource(source,rows),compile(source,rows))
 assert.throws(()=>checkStudioSource({...source,slug:row.slug,edition:row.edition},rows),/version/)
})
test('closed server schema rejects markup, external URLs, missing translations and authority fields',()=>{
 for(const change of [
  s=>{s.title.en='<b>test</b>'},s=>{s.description.ru='JaVaScRiPt:alert(0)'},
  s=>{s.stages[0].fields[0].label.es='https://example.invalid'},
  s=>{delete s.title.en},s=>{s.description.es='  '},
  s=>{s.price=20},s=>{s.published=true},s=>{s.stages[0].voice='other'},
  s=>{s.stages[0].fields[0].onClick='run()'},s=>{s.interactions=[{kind:'script',field:'one'}]},
  s=>{Object.defineProperty(s,'__proto__',{enumerable:true,value:{}})},
  s=>{s.title=Object.create(s.title)}
 ]){
  const source=draft(rows[0])
  change(source)
  assert.throws(()=>checkStudioSource(source,rows),/invalid_source/)
 }
})
