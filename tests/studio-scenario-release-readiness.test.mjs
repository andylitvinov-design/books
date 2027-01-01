import assert from 'node:assert/strict'
import test from 'node:test'
import {inspectStudioScenarioRelease} from '../lib/coaching/studio-scenario-release-readiness.mjs'
import {checkStudioSource, studioSource} from '../lib/coaching/studio-standard-draft.mjs'
import {standardScenarioCandidateTemplate} from '../lib/coaching/protocol-template-seed.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '../lib/coaching/scenario-modules/runtime-index.mjs'
import {COACH_MODULE_PACKAGES} from '../lib/coaching/coach-modules/public-index.mjs'
import {COACH_SKILL_KEYS} from '../lib/coaching/coach-skill-catalog.mjs'
import {studioVoices} from '../lib/coaching/coach-studio-voices.mjs'

const source=studioSource(rows.find(row=>!row.interactions?.length))
source.slug='release_check_fixture'
const candidate=standardScenarioCandidateTemplate(checkStudioSource(source,rows))
const publicContent=structuredClone(COACH_MODULE_PACKAGES.staged[0].publicContent)
publicContent.persona.id='release-coach'
const coach={
  slug:'release-coach',revision:3,active_version:2,media:{version:'photo-revision'},
  content:{publicContent,skillScores:Object.fromEntries(COACH_SKILL_KEYS.map(key=>[key,5])),
    voiceCandidates:{ru:studioVoices.ru[0].name,en:studioVoices.en[0].name}},
}
const identity={protocolId:candidate.sessionId,expectedVersion:candidate.templateVersion}
const args={saved:{revision:4,source},revision:4,coach,coachRevision:3,locale:'ru',sourceRows:rows}

test('release checks the exact protocol payload and reports the active prior card and owner-only voice', async()=>{
  for(const [registered,expected] of [
    [undefined,'missing'],
    [{version:'previous-version',payload:candidate},'version_mismatch'],
    [{version:candidate.templateVersion,payload:null},'content_mismatch'],
    [{version:candidate.templateVersion,payload:{...candidate,fields:[{...candidate.fields[0],question:{...candidate.fields[0].question,ru:'Предыдущий вопрос'}},...candidate.fields.slice(1)]}},'content_mismatch'],
    [{version:candidate.templateVersion,payload:candidate},'matches'],
  ]){
    const result=await inspectStudioScenarioRelease({...args,readProtocol:id=>{
      assert.equal(id,candidate.sessionId)
      return registered
    }})
    assert.deepEqual(result,{status:'checked',protocol:expected,...identity,registeredVersion:registered?.version??null,card:'previous_revision_active',voice:'public_transport_unavailable'})
  }
})

test('stale or invalid saved selections do not read the registry',async()=>{
  const readProtocol=()=>assert.fail('Invalid selection reached registry')
  assert.deepEqual(await inspectStudioScenarioRelease({...args,revision:3,readProtocol}),{status:'conflict'})
  assert.deepEqual(await inspectStudioScenarioRelease({...args,coachRevision:2,readProtocol}),{status:'conflict'})
  const bad=structuredClone(source)
  bad.stages[0].fields[0].question.en=''
  const result=await inspectStudioScenarioRelease({...args,saved:{revision:4,source:bad},readProtocol})
  assert.equal(result.status,'invalid_language')
  assert.equal(result.issue.locale,'en')
  const taken={...source,slug:rows[0].slug,edition:rows[0].edition}
  assert.deepEqual(await inspectStudioScenarioRelease({...args,saved:{revision:4,source:taken},readProtocol}),{status:'source_version_used'})
})

test('scenario readiness keeps public voice, draft card and protocol statuses independent by language',async()=>{
  const readProtocol=()=>({version:candidate.templateVersion,payload:candidate})
  const es=await inspectStudioScenarioRelease({...args,locale:'es',coach:{...coach,active_version:3},readProtocol})
  assert.deepEqual(es,{status:'checked',protocol:'matches',...identity,registeredVersion:candidate.templateVersion,card:'active_revision',voice:'language_unsupported'})
  const en=await inspectStudioScenarioRelease({...args,locale:'en',coach:{...coach,active_version:null,content:{...coach.content,voiceCandidates:{}}},readProtocol})
  assert.deepEqual(en,{status:'checked',protocol:'matches',...identity,registeredVersion:candidate.templateVersion,card:'unpublished',voice:'voice_required'})
})

const sourceId='11111111-1111-4111-8111-111111111111',releaseId='22222222-2222-4222-8222-222222222222'
const activeHistory={sourceId,revision:4,slug:source.slug,activeReleaseId:releaseId,activeRevision:1,
 releases:[{releaseId,revision:4,sessionId:candidate.sessionId,templateVersion:candidate.templateVersion}],
 active:{sessionId:candidate.sessionId,templateVersion:candidate.templateVersion,admitted:false}}
test('an exact active dynamic registration is shown separately from the absent base protocol and held voice',async()=>{
 const result=await inspectStudioScenarioRelease({...args,sourceId,readProtocol:()=>null,readDynamic:async()=>activeHistory})
 assert.equal(result.protocol,'missing')
 assert.equal(result.dynamicRegistration.status,'active_revision')
 assert.equal(result.dynamicRegistration.revision,4)
 assert.equal(result.voice,'public_transport_unavailable')
})
test('dynamic status distinguishes older active version, no active pointer and unverifiable metadata',async()=>{
 for(const [history,expected] of [
  [{...activeHistory,releases:[{...activeHistory.releases[0],revision:3}]},'previous_revision_active'],
  [{...activeHistory,activeReleaseId:null,active:null},'not_registered'],
  [{...activeHistory,sourceId:'other'},'unavailable'],
  [{...activeHistory,activeRevision:0},'unavailable'],
  [{...activeHistory,revision:5},'unavailable'],
  [{...activeHistory,releases:[{...activeHistory.releases[0],templateVersion:'other'}]},'unavailable'],
  [{...activeHistory,active:{...activeHistory.active,admitted:true}},'unavailable'],
  [{...activeHistory,active:{...activeHistory.active,templateVersion:'other'}},'unavailable'],
  [{...activeHistory,releases:[]},'unavailable'],
 ]){
  const result=await inspectStudioScenarioRelease({...args,sourceId,readProtocol:()=>null,readDynamic:()=>history})
  assert.equal(result.dynamicRegistration.status,expected)
  assert.equal(result.voice,'public_transport_unavailable')
 }
 const fail=await inspectStudioScenarioRelease({...args,sourceId,readProtocol:()=>null,readDynamic:()=>{throw Error('unavailable')}})
 assert.equal(fail.dynamicRegistration.status,'unavailable')
 assert.equal(fail.protocol,'missing')
})
test('an invalid revision cannot reach a dynamic registry read',async()=>{
 const result=await inspectStudioScenarioRelease({...args,sourceId,revision:3,readProtocol:()=>assert.fail(),readDynamic:()=>assert.fail()})
 assert.equal(result.status,'conflict')
})
