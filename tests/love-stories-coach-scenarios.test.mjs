import test from 'node:test'
import assert from 'node:assert/strict'
import {LOVE_STORIES_COACH_EDITION as edition,LOVE_STORIES_TRIAL_ID,loveStoriesCoachScenario} from '../lib/coaching/love-stories-coach-scenarios.mjs'
import {EROTIC_FANTASIES_TRACK} from '../lib/coaching/erotic-fantasies-curriculum.mjs'
import {isSexCoachingReservedSession,sexCoachingProtocolDraftTemplates} from '../lib/coaching/sex-coaching-protocol-drafts.mjs'
import {sexGuidedSchemeKey,sexGuidedEntry} from '../lib/coaching/sex-coaching-guided-catalog.mjs'
const locales=['ru','en','es']
const localized=v=>locales.every(k=>typeof v?.[k]==='string'&&v[k].trim())
test('trial is a separate planned free ten-minute held authoring scenario',()=>{
 assert.equal(edition.status,'editorial-held')
 assert.equal(edition.trial.id,LOVE_STORIES_TRIAL_ID)
 assert.equal(edition.trial.minutes,10)
 assert.equal(edition.trial.credits,0)
 assert.equal(edition.trial.access,'planned-free')
 assert.equal(edition.trial.admission,'held')
 assert.equal(edition.trial.requiredAdultConsent,true)
 assert.equal(edition.trial.requiredSeparatePracticeConsent,true)
 assert.equal(edition.trial.settings.length,3)
 assert.ok(edition.trial.settings.every(s=>s.endings.length===3&&[s.title,s.opening,s.development,s.turningPoint,...s.endings].every(localized)))
 assert.ok(isSexCoachingReservedSession(LOVE_STORIES_TRIAL_ID))
 assert.equal(sexGuidedSchemeKey(LOVE_STORIES_TRIAL_ID),null)
 assert.equal(sexGuidedEntry({start:'hh_sex_guided_'+LOVE_STORIES_TRIAL_ID+'_v1'}),null)
 assert.ok(!sexCoachingProtocolDraftTemplates().some(s=>s.sessionId===LOVE_STORIES_TRIAL_ID))
})
test('eight distinct existing lesson identities and 24 localized practicums retain held status',()=>{
 assert.deepEqual(edition.lessons.map(s=>s.id),EROTIC_FANTASIES_TRACK.sessions.map(s=>s.id))
 assert.equal(edition.lessons.flatMap(s=>s.practicums).length,24)
 assert.ok(edition.lessons.every(s=>s.minutes===25&&s.admission==='held'&&s.practicums.length===3&&s.practicums.every(p=>[p.title,p.narration,p.question].every(localized))))
 assert.equal(new Set(edition.lessons.flatMap(s=>s.practicums.map(p=>p.title.ru))).size,24)
 assert.ok([edition.trial,...edition.lessons].every(s=>Object.isFrozen(s)&&loveStoriesCoachScenario(s.id)===s&&localized(s.title)&&localized(s.purpose)&&s.stages.length===6&&s.stages[0].fromSec===0&&s.stages.at(-1).toSec===s.minutes*60&&s.stages.every((p,i)=>p.toSec>p.fromSec&&(!i||p.fromSec===s.stages[i-1].toSec)&&localized(p.title)&&localized(p.script)&&(!p.question||localized(p.question)))))
 assert.equal(edition.delivery.narratorOnly,true)
 assert.equal(edition.delivery.explicitSceneEnactment,false)
 assert.equal(edition.delivery.providerAdmission,'held')
 assert.equal(edition.delivery.paidEnrollment,'held')
 assert.equal(loveStoriesCoachScenario('unknown'),null)
})
