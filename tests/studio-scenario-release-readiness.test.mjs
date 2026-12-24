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
