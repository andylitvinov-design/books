import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DREAMS_LANDING_COPY} from '../lib/coaching/dreams-landing-copy.mjs'
import {publicCoachOffer} from '../lib/coaching/public-coach-offers.mjs'
test('Dreams voice course has three modules, six lessons, and temporary free access in all locales',()=>{
 for(const lang of ['en','ru','es']){
  const t=DREAMS_LANDING_COPY[lang],offer=publicCoachOffer(lang,'dreams-coaching')
  assert.equal(t.modules.length,3);assert.equal(t.lessons.length,6);assert.equal(t.scales.length,6)
  assert.equal(offer.amount,0);assert.equal(offer.count,6);assert.equal(offer.durationMinutes,20);assert.equal(offer.available,true)
  assert.equal(offer.price,({en:'Free',ru:'Бесплатно',es:'Gratis'})[lang])
  assert.ok(t.example)
  assert.ok(t.lessons.every(l=>l.length===4&&l.every(Boolean)))
 }
 assert.deepEqual(DREAMS_LANDING_COPY.ru.lessons.map(l=>l[0]),['Моя мечта','Моё истинное желание','За пределами ограничений','Сокровищница возможностей','От мечты к плану','Семя будущего'])
 const source=readFileSync(new URL('../components/dreams-coaching-landing.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('<details>'));assert.ok(source.includes('course.price'));assert.ok(source.includes('data-course-landing-start'));assert.ok(source.includes('href={voice(n)}'));assert.ok(!source.includes('basic-coaching'))
})

import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
import {resolveCoachPresentationFormat} from '../lib/coaching/coach-profile-navigation.mjs'
import {portraitCoachChatHref,smartStartNavigationOptions} from '../lib/coaching/scenario-modules/smart-start.mjs'
import {authoredStandardScenarioTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {resolveSessionContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {coachCourseSessionBrief,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs'
import {safePageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
test('Dreams uses the selected coach and six distinct free Smart Start, Chat and protocol routes',()=>{
 const templates=authoredStandardScenarioTemplates().map(row=>row.template)
 for(const locale of ['en','ru','es']){
  const {programs}=getVisibleCoachPrograms(locale)
  for(const coachId of PUBLIC_COACH_PERSONA_IDS){
   const entries=coachCourseMenuEntries(locale,coachId,programs)
   const {entry,session:first}=resolveCoachPresentationFormat(entries,'dreams-coaching')
   assert.equal(entry.sessions.length,6)
   assert.equal(first,entry.sessions[0])
   assert.equal(entries.filter(e=>e.sessions?.some(s=>s.id===first.id)).length,1)
   const options=smartStartNavigationOptions({locale,coachId,entries}).filter(o=>o.id===entry.id)
   assert.equal(options.length,6)
   for(const [index,session] of entry.sessions.entries()){
    const id=session.id,href='/'+locale+'/coaching/sessions?coach='+coachId+'&goalCourse='+id
    assert.equal(resolveCoachPresentationFormat(entries,id).session,session)
    assert.equal(portraitCoachChatHref({locale,coachId,entry,session}),href)
    assert.equal(options[index].credits,0)
    assert.equal(options[index].href,href)
    assert.equal(safePageAuthReturnPath(href,'my-coach-action',locale),true)
    if(coachId!==PUBLIC_COACH_PERSONA_IDS[0])continue
    const template=templates.find(t=>t.sessionId===id)
    const contract=resolveSessionContract({entryKind:'course',courseSessionId:id,locale,template})
    assert.equal(contract.kind,'course-ready')
    assert.equal(contract.schema.checkpoints.length,8)
    const brief=coachCourseSessionBrief(id,locale)
    assert.equal(brief.sessionNumber,index+1)
    assert.equal(brief.sessionCount,6)
    assert.equal(template.durationSeconds,1200)
    assert.match(coachCourseLiveInstruction(id,locale,undefined,undefined,template),/Dreams Coaching/)
   }
  }
 }
})
