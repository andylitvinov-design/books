import test from 'node:test'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {declarativeCoachMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
import {BOUNDARIES_VOICE_PROGRAM_ID,boundariesSessionPickerChoices,standardVoicePracticeEntry} from '../lib/coaching/meditation-live-entry.mjs'
import {portraitCoachChatHref,smartStartNavigationOptions} from '../lib/coaching/scenario-modules/smart-start.mjs'
import {boundariesLessons} from '../lib/commerce/personal-boundaries-offer.mjs'

test('Native session picker exposes all eight registered Boundaries lessons in canonical order, with exact coach URLs and price note',()=>{
 for(const locale of ['ru','en'])for(const coachId of PUBLIC_COACH_PERSONA_IDS){
  const entry=declarativeCoachMenuEntries(locale,coachId).find(row=>row.id===BOUNDARIES_VOICE_PROGRAM_ID)
  const rows=boundariesSessionPickerChoices(entry,locale,coachId)
  assert.deepEqual(rows.map(row=>row.id),boundariesLessons)
  assert.equal(entry.href,rows[0].href)
  for(const [i,row] of rows.entries()){
   const url='/'+locale+'/coaching/sessions?coach='+coachId+'&goalCourse='+row.id
   assert.equal(row.href,url)
   assert.equal(entry.sessions[i].href,url)
   assert.equal(standardVoicePracticeEntry(row.id,locale,coachId).href,url)
   assert.match(row.status,i<3?/Free trial|Бесплатно/:/purchase required|подтверждённая покупка/)
   const session=entry.sessions.find(item=>item.id===row.id)
   assert.equal(portraitCoachChatHref({locale,coachId,entry,session}),url)
   assert.equal(portraitCoachChatHref({locale,coachId,entry,session:{...session,href:'/en/malicious'}}),null)
  }
  const options=smartStartNavigationOptions({locale,coachId,entries:[entry]})
  assert.deepEqual(options.filter(row=>row.href).map(row=>row.sessionId).sort(),boundariesLessons.slice(0,3).slice().sort())
  assert.equal(boundariesSessionPickerChoices({...entry,status:'Closed'},locale,coachId),null)
  assert.equal(standardVoicePracticeEntry('module_personal_boundaries_unknown_v1',locale,coachId),null)
 }
})
test('Spanish stays visibly unadmitted, never an implied live launch',()=>{
 const entry=declarativeCoachMenuEntries('es','carmen').find(row=>row.id===BOUNDARIES_VOICE_PROGRAM_ID)
 assert.equal(entry.href,null)
 assert.ok(entry.sessions.every(row=>row.href===null))
 assert.ok(boundariesSessionPickerChoices(entry,'es','carmen').every(row=>row.href===null))
 assert.equal(portraitCoachChatHref({locale:'es',coachId:'carmen',entry,session:entry.sessions[0]}),null)
})
test('native course dialog uses explicit lesson selection and existing switch handshake',()=>{
 const src=readFileSync(new URL('../components/native-session-type-picker.jsx',import.meta.url),'utf8')
 assert.match(src,/boundariesSessionPickerChoices\(row,locale,personaId\)/)
 assert.match(src,/onClick=\{\(\)=>grouped\?setExpandedGroup/)
 assert.match(src,/onClick=\{\(\)=>select\(lesson\)\}/)
 assert.match(src,/onConfirm\(selected,event\)/)
})

import {requireBoundariesAccess} from '../lib/commerce/personal-boundaries-access.mjs'
test('direct paid lesson navigation still requires independent server purchase evidence',async()=>{
 const actor={id:'owner-fixture'}
 let calls=[]
 const db={query:async(sql,args)=>{calls.push({sql,args});return {rows:sql.includes('to_regclass')?[{installed:true}]:[]}}}
 for(const id of boundariesLessons.slice(0,3))await requireBoundariesAccess(db,actor,id)
 assert.equal(calls.length,0)
 for(const id of boundariesLessons.slice(3))await assert.rejects(requireBoundariesAccess(db,actor,id),error=>error.code==='COURSE_PURCHASE_REQUIRED')
 assert.equal(calls.length,10)
 assert.match(calls[1].sql,/status='paid' and currency='USD'/)
 assert.deepEqual(calls[1].args,[actor.id,2000,JSON.stringify([{id:'personal-boundaries-v1',amountMinor:2000}])])
 db.query=async(sql)=>({rows:sql.includes('to_regclass')?[{installed:true}]:[{entitled:1}]})
 await requireBoundariesAccess(db,actor,boundariesLessons[3])
 await assert.rejects(requireBoundariesAccess(db,null,boundariesLessons[3]),error=>error.code==='COURSE_ACCESS_UNAVAILABLE')
})

import {nativeVoicePickerEntry} from '../lib/coaching/meditation-live-entry.mjs'
import {scenarioModuleMenuEntry} from '../lib/coaching/scenario-module-catalog.mjs'
test('the session header enters New Year and Tarot directly in RU/EN, without altering catalogue or unavailable entries',()=>{
 for(const locale of ['ru','en'])for(const coach of ['max','carmen','cleopatra','dion']){
  const row=scenarioModuleMenuEntry('new-year-dream-session',locale,coach)
  assert.equal(row.href,'/'+locale+'/my-coach/programs/new-year-dream-session?coach='+coach)
  const selected=nativeVoicePickerEntry(row,locale,coach)
  assert.equal(selected.href,'/'+locale+'/coaching/sessions?coach='+coach+'&goalCourse=module_new_year_dream_live_v1')
  assert.equal(row.href,'/'+locale+'/my-coach/programs/new-year-dream-session?coach='+coach)
  const tarot={id:'module_tarot_session_v1',href:'/'+locale+'/coaching/sessions?coach='+coach+'&goalCourse=module_tarot_session_v1'}
  assert.equal(nativeVoicePickerEntry(tarot,locale,coach).href,tarot.href)
  const blocked={...row,status:'Closed',href:null}
  assert.equal(nativeVoicePickerEntry(blocked,locale,coach),blocked)
  assert.equal(nativeVoicePickerEntry(row,locale,'unknown'),row)
 }
 const spanish=scenarioModuleMenuEntry('new-year-dream-session','es','carmen')
 assert.equal(nativeVoicePickerEntry(spanish,'es','carmen'),spanish)
 const picker=readFileSync(new URL('../components/native-session-type-picker.jsx',import.meta.url),'utf8')
 assert.match(picker,/nativeVoicePickerEntry\(row,locale,personaId\)/)
})

test('disabled, ambiguous or mismatched trial links stay closed in all three entry points',()=>{
 const original=declarativeCoachMenuEntries('en','max').find(row=>row.id===BOUNDARIES_VOICE_PROGRAM_ID)
 const [first,...rest]=original.sessions
 for(const sessions of [[{...first,available:false}],[{...first,status:'Closed'}],[{...first,href:null}],
  [{...first,href:first.href.replace('coach=max','coach=mira')}],[first,first]]){
  const entry={...original,sessions:[...sessions,...rest]}
  const args={locale:'en',coachId:'max'}
  const rows=boundariesSessionPickerChoices(entry,'en','max')
  assert.equal(rows[0].href,null)
  assert.equal(rows[1].href,rest[0].href)
  assert.equal(portraitCoachChatHref({...args,entry,session:sessions[0]}),null)
  assert.deepEqual(smartStartNavigationOptions({...args,entries:[entry]}).filter(row=>row.href).map(row=>row.sessionId).sort(),boundariesLessons.slice(1,3).sort())
 }
})
