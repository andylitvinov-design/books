import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const source=read('components/app/coaching-course-dashboard.jsx')
const middleware=read('middleware.ts')
test('course dashboard starts the selected voice session with a full document navigation',()=>{
 assert.match(source,/<a href=\{sessionHref\} className=\{css.cta\} data-coaching-session-start=\{selected\} onClick=\{onLeave\}>[^\n]*?<\/a>/)
 assert.doesNotMatch(source,/<Link href=\{sessionHref\}/)
 assert.match(source,/const sessionHref=sessionAvailable&&coach\?dashboardSessionHref\(lang,program,selected,coach.id,goalVersion\):null/)
 assert.match(source,/<Link href=\{backHref\|\|coachCourseDetailsHref/)
})
test('dashboard keeps the exact session number, edition and unavailable-route checks',()=>{
 const start=source.indexOf('export function dashboardSessionHref(')
 const end=source.indexOf('\nconst courseUnavailable=',start)
 const actual=source.slice(start,end).replace('export function','function')
 const coachSessionHref=(locale,id)=>id==='fixture'?'/'+locale+'/coaching/sessions?coach='+id:null
 const GOAL_V2_GROUP={sessions:[{id:'v2-goal'}]}
 const COACH_PROGRAM_GROUPS=[{id:'goal',sessions:[{id:'legacy-goal'}]}]
 const href=Function('coachSessionHref','GOAL_V2_GROUP','COACH_PROGRAM_GROUPS',actual+';return dashboardSessionHref')(coachSessionHref,GOAL_V2_GROUP,COACH_PROGRAM_GROUPS)
 for(const locale of ['ru','en','es']){
  assert.equal(href(locale,'clarity',3,'fixture'),'/'+locale+'/coaching/sessions?coach=fixture&clarityDay=3')
  assert.equal(href(locale,'goal',1,'fixture',2),'/'+locale+'/coaching/sessions?coach=fixture&goalCourse=v2-goal')
  assert.equal(href(locale,'goal',1,'fixture',1),'/'+locale+'/coaching/sessions?coach=fixture&goalCourse=legacy-goal')
  assert.equal(href(locale,'clarity',4,'fixture'),null)
  assert.equal(href(locale,'goal',2,'fixture',2),null)
  assert.equal(href(locale,'goal',1,'unknown',2),null)
  assert.equal(href(locale,'goal',1,'fixture',3),null)
  assert.equal(href(locale,'goal',0,'fixture',2),null)
 }
})
test('Gemini socket policy remains restricted to the session document',()=>{
 const rule=middleware.slice(middleware.indexOf('const geminiCoachLiveSocket'),middleware.indexOf('const liveAudioPage'))
 assert.match(rule,/coaching\\\/sessions/)
 assert.match(rule,/HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED === 'true'/)
 assert.match(rule,/wss:\/\/generativelanguage\.googleapis\.com/)
 assert.doesNotMatch(rule,/app\/daybook/)
})
