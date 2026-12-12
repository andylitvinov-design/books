import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachCourseMenuEntries,COACH_MENU_IDS} from '../lib/coaching/my-coach-course-menu.mjs'
import {STANDARD_SCENARIO_GROUP,STANDARD_PROGRAM_GROUPS} from '../lib/coaching/standard-scenario-public.mjs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const picker=read('components/native-session-type-picker.jsx')
const native=read('components/anti-stress-native-rehearsal.jsx')
test('native picker uses the exact six current courses in RU EN ES',()=>{
 for(const lang of ['ru','en','es']){
  const items=coachCourseMenuEntries(lang,'genie',getVisibleCoachPrograms(lang).programs)
  assert.deepEqual(items.map(row=>row.id),[...COACH_MENU_IDS,...STANDARD_SCENARIO_GROUP.sessions.map(s=>s.id),...STANDARD_PROGRAM_GROUPS.map(g=>g.id)])
  assert.match(items[0].duration,/20/)
  assert.match(items[1].duration,/5/)
  assert.equal(items[2].href,'/'+lang+'/my-coach/programs/new-year-dream-session?coach=genie')
 }
 assert.match(picker,/coachCourseMenuEntries\(locale,personaId,getVisibleCoachPrograms\(locale\)\.programs\)/)
 assert.match(picker,/expressRelaxSessionHref\(locale,personaId\)\|\|row.href/)
})
test('current title and confirmation are separate from selecting an option',()=>{
 assert.doesNotMatch(native,/AI COACH · LIVE DIALOGUE/)
 assert.match(native,/currentName=\{sessionName\} currentId=\{mini\?'express-relax':null\}/)
 const select=picker.slice(picker.indexOf('function select(row)'),picker.indexOf('function confirm()'))
 assert.match(select,/setTarget\(row\)/)
 assert.doesNotMatch(select,/onConfirm|stop\(/)
 const dismiss=picker.slice(picker.indexOf('function dismiss()'),picker.indexOf('function select(row)'))
 assert.doesNotMatch(dismiss,/onConfirm|stop\(/)
 assert.match(picker,/dismiss\(\)\s+onConfirm\(selected\)/)
})
test('confirmed switch retires only the current transport without completion, then saves before navigation',()=>{
 const request=native.slice(native.indexOf('function requestSessionTypeSwitch'),native.indexOf('async function chooseEndAction'))
 assert.match(request,/r!==nativeWindow\|\|r.closed\|\|r.view!==viewRef.current/)
 assert.match(request,/pendingSessionSwitchRef.current=target\s+stop\(r,'ended',null,null,false,true\)/)
 const end=native.slice(native.indexOf('async function chooseEndAction'),native.indexOf('useImperativeHandle(ref'))
 assert.match(end,/if\(action==='session-type'&&active.current\)return/)
 assert.match(end,/if\(!href\|\|reviewBeforeLeave\(\)\)return/)
 assert.ok(end.indexOf('flushNativeReviewedScope')<end.indexOf('window.location.assign(href)'))
 assert.ok(end.indexOf('recoverNativeDraftOutbox')<end.indexOf('window.location.assign(href)'))
 assert.match(end,/pendingSessionSwitchRef.current=null[\s\S]*chooseEndAction\('session-type',target.href\)/)
})
