import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizeInboxCommand,createInboxState,validInboxState,eligibleCourseEvent,applyInboxSnapshot,dismissInboxMessage,inboxProjection} from '../lib/app/coach-companion-inbox.mjs'
import {companionEditorialEventText} from '../lib/app/coach-companion.mjs'
const ids=['mira','max'],now=Date.parse('2026-12-10T01:00:00Z'),day=86400000,g='a1234567-1234-4234-8234-123456789012',a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64),d='d'.repeat(64)
const event=(id,kind='course',at=now)=>({id,kind,at,text:'safe editorial text'})
test('strict consent and only authorized commands',()=>{
 for(const raw of [{action:'enable',consent:true,locale:'ru',coachId:null,accountId:'other'},{action:'enable',consent:false,locale:'ru',coachId:null},{action:'enable',consent:true,locale:'ru',coachId:'bad'},{action:'sync',coachId:'max'}])assert.equal(normalizeInboxCommand(raw,ids),null)
 assert.deepEqual(normalizeInboxCommand({action:'disable'},ids),{action:'disable'})
})
test('complete baseline, stable dedup, immutable sender, rate caps and dismissal',()=>{
 let s=createInboxState({locale:'ru',coachId:null},g,now)
 assert.ok(validInboxState(s))
 s=applyInboxSnapshot(s,{courses:[event(a)],courseCoverageComplete:false,coachId:'mira'},now,ids)
 assert.equal(s.baseline,false)
 s=applyInboxSnapshot(s,{courses:[event(a)],courseCoverageComplete:true,coachId:'mira'},now,ids)
 assert.equal(s.baseline,true);assert.deepEqual(s.seen,[a]);assert.equal(s.messages.length,0)
 s=applyInboxSnapshot(s,{courses:[event(a),event(b)],courseCoverageComplete:true,coachId:'mira'},now+1,ids)
 assert.equal(s.messages.length,1);assert.equal(s.messages[0].id,b)
 s=applyInboxSnapshot(s,{courses:[event(b),event(c)],courseCoverageComplete:true,coachId:'max'},now+2,ids)
 assert.equal(s.messages.length,1)
 s=applyInboxSnapshot(s,{courses:[event(b),event(c)],courseCoverageComplete:true,coachId:'max'},now+day+1,ids)
 assert.deepEqual(s.messages.map(m=>m.coachId),['mira','max'])
 s=applyInboxSnapshot(s,{test:event(d,'test',now+1),coachId:'mira'},now+2*day+1,ids)
 assert.equal(s.messages.length,3)
 s=dismissInboxMessage(s,b)
 assert.ok(s.seen.includes(b));assert.equal(s.messages.length,2)
 assert.equal(applyInboxSnapshot(s,{courses:[event(b),event('e'.repeat(64))],courseCoverageComplete:true,coachId:'mira'},now+3*day+1,ids).messages.length,2)
 assert.doesNotMatch(JSON.stringify(inboxProjection(s,true)),/"seen"|"generation"|"deliveries"|"enabledAt"/)
})
test('test date and coach authorization; course identity and completion',()=>{
 const s=createInboxState({locale:'en',coachId:'max'},g,now)
 assert.equal(applyInboxSnapshot(s,{test:event(a,'test'),coachId:'mira'},now,ids).messages[0].coachId,'max')
 assert.equal(applyInboxSnapshot(s,{test:event(a,'test',now-1)},now,ids).messages.length,0)
 assert.equal(applyInboxSnapshot(createInboxState({locale:'es',coachId:null},g,now),{test:event(a,'test')},now,ids).messages.length,0)
 const course={id:'1',key:'clarity:1',kind:'clarity',state:'completed',done:3600000,total:3600000,percent:100}
 assert.equal(eligibleCourseEvent(course),true)
 for(const bad of [{key:'other'},{done:3500000},{state:'active'},{kind:'legacy'},{kind:'self-discovery'}])assert.equal(eligibleCourseEvent({...course,...bad}),false)
})
test('editorial parity and no fabricated voice',()=>{
 for(const locale of ['ru','en','es']){
  for(const coach of ['mira','max','sofia','alex','merlin','harry','genie','caesar']){
   assert.ok(companionEditorialEventText(locale,'course',null,coach))
   assert.ok(companionEditorialEventText(locale,'test','energy',coach))
  }
  assert.notEqual(companionEditorialEventText(locale,'course',null,'mira'),companionEditorialEventText(locale,'course',null,'max'))
  assert.equal(companionEditorialEventText(locale,'test','invalid','mira'),null)
 }
})

// Course and Messenger navigation tests share this existing required test entry.
import './personal-course-chats.test.mjs'
import './chat-new-picker.test.mjs'
import './messenger-chat-navigation.test.mjs'
