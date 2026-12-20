import test from 'node:test'
import assert from 'node:assert/strict'
import {studioSource,checkStudioSource} from '../lib/coaching/studio-standard-draft.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '../lib/coaching/scenario-modules/runtime-index.mjs'

for (const row of rows) test('studio clone '+row.id,()=>{
  const source=structuredClone(studioSource(row))
  assert.throws(()=>checkStudioSource(source,rows))
  source.slug=row.slug
  source.edition=row.edition
  assert.throws(()=>checkStudioSource(source,rows),/version/)
  source.slug='studio_preview'
  const copy=checkStudioSource(source,rows)
  assert.equal(copy.published,false)
  assert.equal(copy.interactions?.length,row.interactions?.length)
  assert.deepEqual(copy.stages.map(s=>s.fields.map(f=>f.question)),row.stages.map(s=>s.fields.map(f=>f.question)))
  assert.throws(()=>checkStudioSource({...source,published:true},rows))
  source.title.es=''
  assert.throws(()=>checkStudioSource(source,rows))
})
