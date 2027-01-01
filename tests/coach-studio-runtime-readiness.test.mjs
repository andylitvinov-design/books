import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachStudioRuntimeReadiness} from '../lib/coaching/coach-studio-runtime-readiness.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import {coachModuleMotionMedia} from '../lib/coaching/coach-module-media.mjs'
import {coachSessionPortrait} from '../lib/coaching/coach-greeting-loops.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
test('admin roster derives all new source-owned coaching modules, including unpublished Diana',()=>{
 const rows=coachStudioRuntimeReadiness()
 assert.deepEqual(rows.map(r=>r.id),COACH_MODULE_REGISTRY.ids)
 for(const row of rows){
  assert.equal(row.publicCard,COACH_MODULE_REGISTRY.isAdmitted(row.id))
  assert.equal(row.liveEvidence,'not-checked')
  for(const locale of ['ru','en'])assert.equal(row.voice[locale].approved,lockedCoachSessionVoice(row.id,locale))
  const expectedMotion=coachModuleMotionMedia(row.id)?'opening-and-listening':coachSessionPortrait(row.id,'session')?'single-silent-portrait':'none'
  assert.equal(row.motion,expectedMotion)
  assert.deepEqual(row.motionBlockedBy,[...COACH_MODULE_REGISTRY.get(row.id).motionBlockedBy])
  if(!row.publicCard)for(const locale of ['ru','en']){
   assert.equal(row.voice[locale].approved,null)
   assert.equal(row.voice[locale].candidate,COACH_MODULE_REGISTRY.get(row.id).voices[locale])
  }
 }
 const diana=rows.find(r=>r.id==='diana')
 assert.ok(diana);for(const id of ['carmen','cleopatra','dion'])assert.ok(rows.some(row=>row.id===id))
})
test('only verified admin page renders source readiness, no provider or media fetch',()=>{
 const page=readFileSync(new URL('../app/admin/my-coach/coaches/page.jsx',import.meta.url),'utf8')
 assert.match(page,/if \(result.status === 'forbidden'\) redirect/)
 assert.match(page,/result.status !== 'ok'[\s\S]*?coachStudioRuntimeReadiness\(\)/)
 assert.match(page,/Это не подтверждение реального звонка/)
 assert.doesNotMatch(page,/\bfetch\(|<video|<audio|native-live-token/)
})
