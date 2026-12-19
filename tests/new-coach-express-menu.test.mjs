import test from 'node:test'
import assert from 'node:assert/strict'
import {coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
const programs=[{id:'express-relax',available:true,amount:0,price:'Free',count:8,durationMinutes:8}]
const lookup=(coach,locale)=>coachCourseMenuEntries(locale,coach,programs).find(row=>row.id==='express-relax')
test('RU and EN hold applies to exact new coach identity; menu cannot promise unavailable voice',()=>{
 for(const id of ['carmen','cleopatra','dion','diana'])for(const lang of ['ru','en']){
  const row=lookup(id,lang)
  assert.equal(row.href,null)
  assert.match(row.status,/Недоступно|Not available/)
 }
})
test('existing approved coaches retain their exact launch URL and longer catalog duration',()=>{
 for(const id of ['mira','merlin'])for(const lang of ['ru','en']){
  const row=lookup(id,lang)
  assert.ok(row.href.includes('/'+lang+'/'));assert.ok(row.href.includes('coach='+id));assert.equal(row.status,null)
  assert.match(row.duration,/^8 /)
 }
})
test('Spanish keeps the independent existing entry; does not receive RU/EN release',()=>{
 const row=lookup('carmen','es');assert.ok(row.href.startsWith('/es/'));assert.equal(row.status,null)
})
import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from '../lib/coaching/express-scenario-releases.mjs'
import {GUIDED_IMMERSION_EXISTING_COURSE_IDS,GUIDED_IMMERSION_EDITORIAL_IDS,guidedImmersionPractice} from '../lib/coaching/express-relax-guided-immersion.mjs'
for(const locale of ['ru','en','es'])for(const coachId of GUIDED_IMMERSION_EDITORIAL_IDS)test('editorial, launch and release state match for '+coachId+' '+locale,()=>{
 const practice=guidedImmersionPractice(coachId,locale),fresh=resolveExpressScenarioRelease(coachId,locale,FRESH_EXPRESS_SCENARIO_RELEASE),row=lookup(coachId,locale)
 assert.ok(practice)
 const active=GUIDED_IMMERSION_EXISTING_COURSE_IDS.includes(coachId)
 if(locale==='es'){assert.equal(fresh,null);assert.ok(row.href?.startsWith('/es/'));return}
 assert.equal(Boolean(fresh),active)
 assert.equal(Boolean(row.href),active)
 if(active){assert.equal(row.status,null);assert.ok(row.href.includes('coach='+coachId))}
 else assert.match(row.status,/Недоступно|Not available/)
})

import {portraitCoachChatHref,smartStartNavigationOptions} from '../lib/coaching/scenario-modules/smart-start.mjs'
import {expressRelaxSessionHref} from '../lib/coaching/express-relax-completion.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
for(const locale of ['ru','en'])test('the course menu and both voice launchers agree with the native release: '+locale,()=>{
 for(const coachId of GUIDED_IMMERSION_EDITORIAL_IDS){
  const entry=lookup(coachId,locale),relaxHref=expressRelaxSessionHref(locale,coachId)
  const options={locale,coachId,entries:[entry],relaxHref}
  const expected=nativeMiniScenarioSupported(coachId,locale,FRESH_EXPRESS_SCENARIO_RELEASE)?relaxHref:null
  const row=smartStartNavigationOptions(options).find(item=>item.id==='express-relax')
  assert.equal(row?.href??null,expected,coachId)
  assert.equal(portraitCoachChatHref({...options,entry}),expected,coachId)
 }
})
