import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {exactSmartStartVoiceGesture} from '../lib/coaching/smart-start-standard-gesture.mjs'
const gate = readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
const smart = readFileSync(new URL('../components/my-coach-smart-start.jsx',import.meta.url),'utf8')
const routeStart=gate.indexOf(' function smartStartStandardNotice(')
const routeEnd=gate.indexOf('\n // Keep discovery URLs separate',routeStart)
assert.ok(routeStart>=0&&routeEnd>routeStart)
const code=gate.slice(routeStart,routeEnd)+'\nnavigateSmartStart'
const newYearId='module_new_year_dream_live_v1'
const tarotId='module_tarot_session_v1'
const dreamsId='module_dreams_fixture_v1'
const disclosure='Fictional examples only; this button starts microphone.'
function fixture({...o}={},locale='ru',personaId='dion'){
 const id=o.tarot?tarotId:o.dreams?dreamsId:newYearId
 const titleId=o.tarot||o.dreams?id:'new-year-dream-session'
 const href='/'+locale+'/coaching/sessions?coach='+personaId+'&goalCourse='+id
 const doc={visibilityState:'visible',documentElement:{clientWidth:390,clientHeight:685},
  getElementById:()=>notice,elementFromPoint:()=>o.cover?null:notice}
 const notice={ownerDocument:doc,dataset:{smartStartStandardNotice:id},textContent:disclosure,
  getBoundingClientRect:()=>({top:45,bottom:90,left:20,right:357,width:337,height:45}),contains:v=>v===notice}
 const button={ownerDocument:doc,isConnected:true,disabled:false,dataset:{smartStartStandardVoice:o.mismatchedScenario?(o.tarot?newYearId:tarotId):id},
  getAttribute:()=>':mock-voice:',closest:()=>({contains:v=>v===notice})}
 const event={isTrusted:!o.synthetic,type:o.eventType||'click',target:{closest:()=>button}}
 const calls=[],scope={key:'scope'},newYear=!o.express,scenario=newYear?id:'mini-rest',choiceId=newYear?titleId:'express-relax'
 const allowed=!o.unready&&personaId!=='diana'&&locale!=='es'
 const ctx={usableSmartStartPlayback:()=>false,resumeBusy:false,smartStartAllowed:true,
  smartStartScope:scope,smartStartKey:scope.key,smartStartVisit:{current:scope},entryPending:Boolean(o.busy),
  entryRecoveryVisible:false,gate:{busy:false},chosen:{},switching:{},relaxBusy:false,
  smartStartChoices:[{id:choiceId,sessionId:scenario,href:o.wrongHref?href+'&extra=1':href,credits:o.paid?1:0}],
  accountSaving:true,resumeLookupReady:true,resumeError:false,accountId:'synthetic-owner',lang:locale,personaId,
  standardVoicePracticeEntry:x=>x===id?{href,target:id}:null,dismissSmartStart:()=>calls.push('dismiss'),
  router:{push:()=>calls.push('route')},smartStartNativeTarget:()=>({program:'anti-stress',topic:scenario}),
  openNativeVoice:()=>{calls.push('express');return true},NEW_YEAR_DREAM_LIVE_ID:newYearId,document:doc,
  hasVoicePracticeEntry:x=>x===newYearId||x===tarotId,
  standardVoiceNotice:allowed?disclosure:null,nativeOwner:allowed,nativeOwnerPending:false,
  resolvePrimaryCoachEntry:()=>({kind:o.saved?'resume':'new'}),entryInput:()=>({}),
  exactSmartStartVoiceGesture,chooseSession:(session,opts)=>{assert.equal(session,id);
   assert.equal(opts.startVoice,true);assert.equal(opts.autoEnterModule,true);
   assert.equal(opts.smartStartStandardEvent,event);calls.push('voice');return true}}
 const navigate=runInNewContext(code,ctx)
 const actual=navigate(choiceId,scenario,!o.synthetic,o.voice!==false,o.playback?{}:null,o.missingEvent?null:event)
 return {actual,calls}
}
for(const locale of ['ru','en'])for(const coach of PUBLIC_COACH_PERSONA_IDS){
 test('fresh '+locale+' '+coach+' keeps the trusted gesture on the exact New Year module',()=>{
  assert.deepEqual(fixture({},locale,coach),{actual:true,calls:['voice','dismiss']})
 })
}
for(const mode of ['cover','synthetic','saved','busy','wrongHref','paid','unready','playback','missingEvent']){
 test(mode+' does not start New Year voice or a hidden text alternative',()=>{
  assert.deepEqual(fixture({[mode]:true}),{actual:false,calls:[]})
 })
}
test('non-click, held Diana, and ES never carry trusted voice admission',()=>{
 assert.deepEqual(fixture({eventType:'pointerdown'}),{actual:false,calls:[]})
 assert.deepEqual(fixture({},'en','diana'),{actual:false,calls:[]})
 assert.deepEqual(fixture({},'es','cleopatra'),{actual:false,calls:[]})
})
test('plain New Year remains navigation-only and Express starts as before',()=>{
 assert.deepEqual(fixture({voice:false}),{actual:true,calls:['dismiss','route']})
 assert.deepEqual(fixture({express:true}),{actual:true,calls:['dismiss','express']})
})
test('actual Smart Start UI renders a scenario-bound description and forwards its native click',()=>{
 assert.match(smart,/data-smart-start-standard-notice=\{chosen.sessionId\}/)
 assert.match(smart,/data-smart-start-standard-voice=\{chosen.sessionId\}/)
 assert.match(smart,/standardNotice\?event.nativeEvent:null/)
})

for(const locale of ['ru','en'])for(const coach of PUBLIC_COACH_PERSONA_IDS){
 test('fresh '+locale+' '+coach+' starts the exact disclosed Tarot module',()=>{
  assert.deepEqual(fixture({tarot:true},locale,coach),{actual:true,calls:['voice','dismiss']})
 })
}
test('Tarot preserves saved sessions, admission, exact routes and disclosure scope',()=>{
 for(const config of ['saved','unready','cover','missingEvent','wrongHref','paid','mismatchedScenario']){
  assert.deepEqual(fixture({tarot:true,[config]:true}),{actual:false,calls:[]})
 }
 assert.deepEqual(fixture({tarot:true},'en','diana'),{actual:false,calls:[]})
 assert.deepEqual(fixture({tarot:true,voice:false}),{actual:true,calls:['dismiss','route']})
 assert.deepEqual(fixture({dreams:true}),{actual:false,calls:[]})
})
