import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {writtenChatSendScope,writtenChatSendIntent,writtenChatSendDecision} from '../lib/coaching/written-chat-send-intent.mjs'
import {introductoryCoachHref} from '../lib/coaching/goal-entry-link.mjs'
const path=relative=>readFileSync(new URL('../'+relative,import.meta.url),'utf8')
const bound={owner:'owner-fixture',coachId:'max',locale:'en',draftId:null}
const scope=writtenChatSendScope(bound)
const phrase='Yes, let’s start'
test('a selected reply retains the exact text, waits behind consent and consumes once',()=>{
 let pending=writtenChatSendIntent(scope,phrase),sent=[]
 const tick=({blocked=false,ready=false,draft=phrase}={})=>{
  const decision=writtenChatSendDecision(pending,{scope,draft,blocked,ready})
  if(decision==='send'){const queued=pending;pending=null;sent.push(queued.message)}
  return decision
 }
 assert.equal(tick({blocked:true}),'wait')
 assert.equal(tick(),'consent')
 assert.deepEqual(sent,[])
 assert.equal(tick({ready:true}),'send')
 assert.equal(tick({ready:true}),'drop')
 assert.deepEqual(sent,[phrase])
})
test('queued send is invalidated on text edit or session scope change',()=>{
 const q=writtenChatSendIntent(scope,phrase)
 for(const changes of [{owner:'other'},{coachId:'mira'},{locale:'ru'},{draftId:'different-draft'}])
  assert.equal(writtenChatSendDecision(q,{scope:writtenChatSendScope({...bound,...changes}),draft:phrase,ready:true}), 'drop')
 assert.equal(writtenChatSendDecision(q,{scope,draft:'a different manual draft',ready:true}),'drop')
 assert.equal(writtenChatSendIntent(writtenChatSendScope({...bound,owner:null}),phrase),null)
})
test('mic and conversation suggestions share presentation navigation without a draft id',()=>{
 const ui=path('components/my-coach-live-dialogue.jsx'), chats=path('components/app/personal-chats.jsx'), suggestions=path('components/my-coach-written-chat-assist.jsx')
 assert.match(chats,/call=introductoryCoachHref\(base\)/)
 assert.doesNotMatch(chats,/'resume-call'/)
 assert.match(ui,/const writtenCallHref=writtenChatEntry\?introductoryCoachHref\(/)
 assert.match(suggestions,/data-coach-chat-suggestion-call/)
 assert.match(suggestions,/onClick=\{\(\)=>onSend\(item.text\)\}/)
 assert.match(ui,/writtenSendRef.current=null\s+void sendMessage\(queued.message\)/)
 assert.match(ui,/writtenChannelReady=geminiEngineReady&&\(!restoredDraft\|\|restoredGeminiChatAuthorized\)/)
 const dest=introductoryCoachHref('/en/coaching/sessions?coach=harry')
 assert.equal(dest,'/en/coaching/sessions?coach=harry&greetingProgram=clarity&greetingTopic=introductory')
})

import {createCoachActiveClock} from '../lib/coaching/coach-active-clock.mjs'

function leaveFixture({wrote=false,alreadyPaused=false,written=true,confirmed=false,scheduled=false}={}){
 const host=path('components/my-coach-live-dialogue.jsx')
 const start=host.indexOf('function navigateBackToCoaches(')
 const end=host.indexOf('function resumeFromProtocol(',start)
 assert.ok(start>=0&&end>start)
 const ref=current=>({current})
 const clock=createCoachActiveClock(),calls=[]
 let now=1000,shown=alreadyPaused,next=shown
 clock.setRunning(0,!shown)
 function commitPause(){
  if(shown===next)return
  shown=next
  clock.setRunning(now,!shown)
 }
 const env={
  headerBackPendingRef:ref(false),profileV3BusyRef:ref(false),courseGateBusyRef:ref(false),
  clarityCourseDay:()=>false,selectedCourseId:'introductory',
  speechRef:ref(null),replayControllerRef:ref(null),replayPlayerRef:ref(null),
  freezeActiveClock:()=>clock.setRunning(now,false),cancelPendingCoachTurn:()=>{},retainPendingClient:()=>true,
  setPaused:value=>{next=value},autoSaveRef:ref(true),protocolSaved:false,turnsRef:ref(['fixture']),
  profileV3Ref:ref(null),profileV3FaultRef:ref(false),queuePrivateDraft:()=>scheduled||wrote,
  courseGateAttemptRef:ref(null),courseGateRef:ref(null),
  autoSaveQueueRef:ref({flush:async()=>{
   if(scheduled){commitPause();await Promise.resolve();now=2000}
   return wrote?'ack':null
  }}),
  window:{confirm:()=>{calls.push('confirm');return confirmed},location:{assign:href=>calls.push(href)}},
  lang:'ru',paused:alreadyPaused,writtenChatEntry:written
 }
 const click=new Function(...Object.keys(env),host.slice(start,end)+'\nreturn navigateBackToCoaches;')(...Object.values(env))
 return async()=>{
  const href='/ru/coaching/sessions?coach=mira'
  await click({button:0,currentTarget:{href},preventDefault(){calls.push('handled')}})
  commitPause()
  return {calls,paused:shown,seconds:clock.sample(3000)}
 }
}

test('declining a call after a save failure keeps written chat and its clock usable',async()=>{
 for(const scheduled of [false,true]){
  const got=await leaveFixture({scheduled})()
  assert.deepEqual(got,{calls:['handled','confirm'],paused:false,seconds:scheduled?2:3})
 }
})

test('a cancelled call preserves previous pauses; accepted navigation and live voice keep their existing rules',async()=>{
 assert.deepEqual(await leaveFixture({alreadyPaused:true})(),{calls:['handled','confirm'],paused:true,seconds:0})
 assert.deepEqual(await leaveFixture({wrote:true})(),{calls:['handled','/ru/coaching/sessions?coach=mira'],paused:true,seconds:1})
 assert.deepEqual(await leaveFixture({confirmed:true})(),{calls:['handled','confirm','/ru/coaching/sessions?coach=mira'],paused:true,seconds:1})
 assert.deepEqual(await leaveFixture({written:false})(),{calls:['handled','confirm'],paused:true,seconds:1})
})
