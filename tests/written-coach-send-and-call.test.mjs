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
