import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loveStoriesTrialPreview} from '../lib/coaching/love-stories-trial-preview.mjs'
import {createLoveStoriesTrialState,loveStoriesTrialTransition} from '../lib/coaching/love-stories-trial-state.mjs'
import {loveStoriesCoachProtocolDrafts} from '../lib/coaching/love-stories-coach-protocol-drafts.mjs'
import {LOVE_STORIES_TRIAL_ID,LOVE_STORIES_COACH_SESSION_IDS} from '../lib/coaching/love-stories-identities.mjs'
import {coachVoiceModeForScenario} from '../lib/coaching/coach-program-mode.mjs'
import {isSexCoachingReservedSession,sexCoachingProtocolDraftTemplates} from '../lib/coaching/sex-coaching-protocol-drafts.mjs'
test('separate written example: every setting, detail and ending honors adult and method consent; stop/reset clears choices',()=>{
 for(const lang of ['ru','en','es']){
  const m=loveStoriesTrialPreview(lang)
  const advance=(s,type,value)=>loveStoriesTrialTransition(s,{type,value},m)
  for(const location of m.settings){
   const initial=createLoveStoriesTrialState()
   assert.equal(advance(initial,'setting',location.id),initial)
   let s=advance(initial,'adult-confirmed');assert.equal(s.stage,'setting')
   assert.equal(advance(s,'setting','bad'),s)
   s=advance(s,'setting',location.id);assert.equal(s.stage,'method')
   assert.equal(advance(s,'detail',null),s)
   assert.deepEqual(advance(s,'decline'),{...initial,stage:'stopped'})
   s=advance(s,'allow');assert.equal(s.stage,'opening')
   for(const detail of [null,...m.details.map(d=>d.id)]){
    const d=advance(s,'detail',detail);assert.equal(d.stage,'development')
    const t=advance(d,'next');assert.equal(t.stage,'turning')
    assert.equal(advance(t,'ending',-1),t)
    for(const end of [0,1,2,null]){
     const e=advance(t,'ending',end);assert.equal(e.stage,'ending');assert.equal(e.endingIndex,end)
     const r=advance(e,'next');assert.equal(r.stage,'reflection')
     assert.equal(advance(r,'quality',null).stage,'done')
     assert.deepEqual(advance(r,'stop'),{...initial,stage:'stopped'})
     assert.deepEqual(advance(r,'reset'),initial)
    }
   }
  }
 }
})
test('nine new held protocol drafts have exact clocks and no free-text content or persistence admission',()=>{
 const drafts=loveStoriesCoachProtocolDrafts()
 assert.deepEqual(drafts.map(x=>x.sessionId),LOVE_STORIES_COACH_SESSION_IDS)
 assert.equal(drafts[0].durationSeconds,600)
 assert.ok(drafts.slice(1).every(x=>x.durationSeconds===1500))
 for(const d of drafts){
  assert.equal(d.providerAdmission,'held');assert.equal(d.requiresAdultAdmission,true);assert.equal(d.requiresSeparateConsent,true)
  assert.equal(d.storagePolicy,'no-session-content')
  assert.ok(d.fields.every(f=>f.persist===false&&f.kind!=='text'&&f.kind!=='rating'))
  assert.equal(d.stages.at(-1).to,d.durationSeconds)
 }
 assert.ok(drafts.slice(1).every(d=>d.fields.filter(f=>f.id.match(/^practice_[1-3]_consent$/)).length===3))
 assert.equal(coachVoiceModeForScenario({courseSessionId:LOVE_STORIES_TRIAL_ID}),'therapy')
 assert.equal(isSexCoachingReservedSession(LOVE_STORIES_TRIAL_ID),true)
 assert.ok(!sexCoachingProtocolDraftTemplates().some(d=>d.sessionId===LOVE_STORIES_TRIAL_ID))
})
test('landing preserves coach-first CTA and only embeds a separately labeled local sample',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const page=read('components/erotic-fantasies-landing.jsx'),ui=read('components/love-stories-trial-preview.jsx')
 assert.ok(page.includes('startHref={chooserHref}'))
 assert.ok(page.includes('beforeProgram={<LoveStoriesTrialPreview'))
 assert.doesNotMatch(ui,/localStorage|sessionStorage|fetch\(|sendBeacon|MediaRecorder|getUserMedia|\/api\//)
 assert.match(ui,/adult-confirmed/)
 assert.match(ui,/send\('reset'\)/)
})
