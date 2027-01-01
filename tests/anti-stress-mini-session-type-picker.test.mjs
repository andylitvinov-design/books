import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachCourseMenuEntries,COACH_MENU_IDS} from '../lib/coaching/my-coach-course-menu.mjs'
import {scenarioModuleIds} from '../lib/coaching/scenario-module-catalog.mjs'
import {STANDARD_SCENARIO_GROUP,ADDITIONAL_PROGRAM_GROUPS} from '../lib/coaching/standard-scenario-public.mjs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
import {TAROT_SESSION_ID} from '../lib/coaching/coach-tarot-session-id.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const picker=read('components/native-session-type-picker.jsx')
const native=read('components/anti-stress-native-rehearsal.jsx')
test('native picker preserves current courses and the released Tarot entry in RU EN ES',()=>{
 for(const lang of ['ru','en','es']){
  const items=coachCourseMenuEntries(lang,'genie',getVisibleCoachPrograms(lang).programs)
  assert.deepEqual(items.map(row=>row.id),[...COACH_MENU_IDS,...scenarioModuleIds.filter(id=>!COACH_MENU_IDS.includes(id)),...STANDARD_SCENARIO_GROUP.sessions.map(s=>s.id),...ADDITIONAL_PROGRAM_GROUPS.map(g=>g.id)])
  const tarot=items.find(row=>row.id===TAROT_SESSION_ID)
  assert.ok(tarot,'Released Tarot remains in the native picker')
  assert.equal(tarot.title,({ru:'Таро-сессия',en:'Tarot Session',es:'Sesión de Tarot'})[lang])
  assert.match(tarot.duration,/20/)
  assert.equal(tarot.count,1)
  assert.equal(tarot.href,'/'+lang+'/coaching/sessions?coach=genie&goalCourse='+TAROT_SESSION_ID)
  assert.equal(tarot.sessions[0].id,TAROT_SESSION_ID)
  assert.match(items[0].duration,/20/)
  assert.match(items[1].duration,lang==='es'?/^5 /:/^8 /)
  assert.equal(items[2].href,'/'+lang+'/my-coach/programs/new-year-dream-session?coach=genie')
 }
 assert.match(picker,/coachCourseMenuEntries\(locale,personaId,getVisibleCoachPrograms\(locale\)\.programs\)/)
 assert.match(picker,/expressRelaxSessionHref\(locale,personaId\)\|\|row.href/)
})
test('current title and confirmation are separate from selecting an option',()=>{
 assert.doesNotMatch(native,/AI COACH · LIVE DIALOGUE/)
 assert.match(native,/currentName=\{sessionName\} currentId=\{mini\?'express-relax':null\}/)
 const select=picker.slice(picker.indexOf('function select(row)'),picker.indexOf('function confirm(event)'))
 assert.match(select,/setTarget\(row\)/)
 assert.doesNotMatch(select,/onConfirm|stop\(/)
 const dismiss=picker.slice(picker.indexOf('function dismiss()'),picker.indexOf('function select(row)'))
 assert.doesNotMatch(dismiss,/onConfirm|stop\(/)
 assert.match(picker,/dismiss\(\)\s+onConfirm\(selected,event\)/)
})
test('confirmed switch retires only the current transport without completion, then saves before navigation',()=>{
 const request=native.slice(native.indexOf('function requestSessionTypeSwitch'),native.indexOf('async function chooseEndAction'))
 assert.match(request,/r!==nativeWindow\|\|r.closed\|\|r.view!==viewRef.current/)
 assert.match(request,/pendingSessionSwitchRef.current=target\s+stop\(r,'ended',null,null,false,true\)/)
 const end=native.slice(native.indexOf('async function chooseEndAction'),native.indexOf('useImperativeHandle(ref'))
 assert.match(end,/if\(action==='session-type'&&active.current\)return/)
 assert.match(end,/if\(!href\)return/)
 assert.match(end,/if\(reviewBeforeLeave\(false,action==='session-type'\?href:null\)\)return/)
 assert.ok(end.indexOf('flushNativeReviewedScope')<end.indexOf('window.location.assign(href)'))
 assert.ok(end.indexOf('recoverNativeDraftOutbox')<end.indexOf('window.location.assign(href)'))
 assert.match(end,/pendingSessionSwitchRef.current=null[\s\S]*chooseEndAction\('session-type',target.href\)/)
})
