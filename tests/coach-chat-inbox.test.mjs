import './coach-chat-telegram.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {projectCoachChatInbox,nextCoachChatReceipt} from '../lib/app/coach-chat-inbox.mjs'
import {projectCoachChatJournal} from '../lib/app/coach-chat-journal.mjs'
import {coachChatSessionHref,projectCoachChats} from '../lib/app/personal-chats.mjs'
import {nativeRehearsalProtocolSpec,nativeRehearsalJournalDraft,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {nativeMiniRelaxLesson} from '../lib/coaching/express-relax.mjs'
import {analysisJournalDraft,newAnalysisProtocol,appendAnalysisTurn} from '../lib/coaching/express-analysis-voice.mjs'
const id='abc',groups=[{coachId:'mira',sessions:[{id,at:'2026-12-10',state:'draft'}]},{coachId:'harry',sessions:[{id,at:'2026-12-10',state:'draft'}]}],drafts=[{id,personaId:'mira',chatTurns:[{role:'user',content:'client'},{role:'assistant',content:'real'},{role:'assistant',content:'other',authorPersonaId:'harry'},{role:'assistant',content:'hidden',privateGreetingPrefix:true}]}]
const get=(rows,coach)=>rows.find(r=>r.coachId===coach)
test('bounded real previews, strict attribution, chronological history and receipts',()=>{
 const rows=projectCoachChatInbox(groups,[],drafts,{})
 assert.equal(get(rows,'mira').latest.text,'real')
 assert.equal(get(rows,'harry').latest.text,'other')
 assert.equal(get(rows,'mira').messages,undefined)
 assert.equal(get(rows,'mira').readStatus,'unread')
 const thread=projectCoachChatInbox(groups,[],drafts,{},'mira')[0]
 assert.deepEqual(thread.messages.map(m=>m.text),['client','real'])
 assert.match(thread.latestIncomingKey,/^[a-f0-9]{64}$/)
 assert.equal(projectCoachChatInbox(groups,[],drafts,{mira:thread.latestIncomingKey},'mira')[0].readStatus,'read')
 assert.equal(projectCoachChatInbox(groups,[],drafts,{mira:[thread.latestIncomingKey]},'mira')[0].readStatus,'read')
 assert.equal(projectCoachChatInbox(groups,[],drafts,null,'mira')[0].readStatus,'unknown')
})
test('reviewed record supersedes draft; unavailable native text is not fabricated',()=>{
 const rows=projectCoachChatInbox(groups,[{id,personaId:'mira',provenance:'client_reviewed_dialogue',turns:[{role:'assistant',content:'reviewed'}]}],drafts,{})
 assert.equal(get(rows,'mira').latest.text,'reviewed')
 assert.equal(get(rows,'harry').latest,null)
 assert.equal(get(rows,'harry').readStatus,'unknown')
})
test('handoff client turns follow actual reply author, not original persona',()=>{
 const d=[{id,personaId:'mira',activeCoachId:'harry',chatTurns:[{role:'user',content:'A'},{role:'assistant',content:'B',coachId:'mira'},{role:'user',content:'C'},{role:'assistant',content:'D',coachId:'harry'},{role:'user',content:'E'}]}]
 assert.deepEqual(projectCoachChatInbox(groups,[],d,{},'mira')[0].messages.map(m=>m.text),['A','B'])
 assert.deepEqual(projectCoachChatInbox(groups,[],d,{},'harry')[0].messages.map(m=>m.text),['C','D','E'])
})
test('read receipt set remains bounded and delayed older receipts cannot overwrite the new one',()=>{
 const keys=Array.from({length:10},(_,i)=>String(i).repeat(64))
 const recent=keys.reduce(nextCoachChatReceipt,[])
 assert.equal(recent.length,8)
 const delayed=nextCoachChatReceipt(recent,keys[7])
 assert.ok(delayed.includes(keys[9]))
 assert.equal(delayed.length,8)
 assert.deepEqual(nextCoachChatReceipt(null,keys[0]),[keys[0]])
})
test('private summary remains separate; read receipt requires exact actor and server proof or persisted draft; written intro remains visible',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const api=read('app/api/app/my-coach/chats/route.js'),generic=read('app/api/app/my-coach/draft/route.js'),store=read('lib/app/my-coach-protocol-drafts.js'),css=read('components/my-coach-live-dialogue.module.css'),ui=read('components/my-coach-live-dialogue.jsx')
 assert.match(store,/view==='summary'\?selected\.map\(item=>coachDraftListSummary/)
 assert.match(store,/drafts:inbox\?selected\.map/)
 assert.doesNotMatch(generic,/listCoachInboxDrafts|includeInboxTurns|chatTurns/)
 assert.match(api,/request\.headers\.get\('x-hh-account-id'\)!==actor\.id/)
 assert.match(api,/verifyCoachRecoveryProof\(config\.encryptionKey,\['coach-inbox-read',actor\.id,actor\.claims\.session_id,coachId,key\]/)
 assert.match(api,/thread\?\.latestIncomingKey!==key/)
 assert.match(css,/data-coach-written-chat="true"\]\[data-coach-greeting-stage="introduction"\] > \[data-coach-chat-history\]/)
 assert.match(ui,/writtenChatEntry&&entryRecoveryPanel/)
 assert.match(ui,/useCoachChatLiveReceipt\(/)
})

test('missing capture times do not reorder a legacy question after its recorded reply',()=>{
 const source=[{id,personaId:'mira',chatTurns:[{role:'user',content:'before'},{role:'assistant',content:'answer',capturedAt:'2026-12-09T12:00:00Z'},{role:'user',content:'after'}]}]
 const row=projectCoachChatInbox(groups,[],source,{},'mira')[0]
 assert.deepEqual(row.messages.map(m=>m.text),['before','answer','after'])
 assert.equal(row.latest.text,'after')
 assert.equal(row.messages[0].timeKnown,false)
 assert.equal(row.messages[1].timeKnown,true)
 assert.ok(row.messages.every(m=>!Object.hasOwn(m,'sortAt')))
})

const sessionId='235973a7-9389-4c8a-a97b-45d2e54b7082',day={timezone:'UTC',localDay:'2026-12-11'},at='2026-12-11T12:00:00Z'
test('a draft indexes actual handoff authors while only the eligible current ordinary coach can resume',()=>{
 const chatTurns=[{role:'assistant',content:'Original'},{role:'user',content:'For Harry'},
  {role:'assistant',authorPersonaId:'sofia',content:'Interim',interim:true},
  {role:'assistant',authorPersonaId:'harry',content:'Reply'},
  {role:'assistant',coachId:'alex',content:'Stopped',interrupted:true},
  {role:'assistant',coachId:'merlin',content:'Greeting',privateGreetingPrefix:true},
  {role:'user',content:'For Max'}]
 for(const courseSessionId of ['clarity_day_1','introductory']){
  const ds=[{id:sessionId,personaId:'mira',activeCoachId:'max',courseSessionId,privateHandoff:true,turnCount:chatTurns.length,chatTurns,updatedAt:at}]
  const groups=projectCoachChats([],ds,PUBLIC_COACH_PERSONA_IDS)
  assert.deepEqual(groups.map(g=>g.coachId),['harry','max','mira'])
  assert.deepEqual(groups.filter(g=>g.sessions[0].canResumeChat).map(g=>g.coachId),courseSessionId==='introductory'?['max']:[])
  const messages=coach=>projectCoachChatInbox(groups,[],ds,{},coach)[0].messages.map(m=>m.text)
  assert.deepEqual(messages('harry'),['For Harry','Reply'])
  assert.deepEqual(messages('mira'),['Original'])
  assert.deepEqual(messages('max'),['For Max'])
 }
})
function voice(personaId='mira',locale='en',program='clarity',lesson='clarity_day_1'){
 const spec=nativeRehearsalProtocolSpec(program,lesson,locale,{personaId,relaxPreferences:true,compactExpress:true})
 const snapshot={...createNativeRehearsalCapture(sessionId,spec).snapshot(),resumeCursor:lesson==='anti_stress_mini'?'start_permission':'intro'}
 const entry={...nativeRehearsalJournalDraft(snapshot,day),revision:1,updatedAt:at}
 function chunk(events,chunkIndex=0,first=1,coachId=personaId){
  const raw={schema:'HH_NATIVE_DRAFT_V1',sessionId,program,courseSessionId:lesson,locale,coachId,version:spec.version,releaseId:spec.releaseId??null,chunkIndex,
   events:events.map((event,i)=>({sequence:first+i,atMs:Date.parse(at)+first+i,...event}))}
  return {...day,id:'235973a7-9389-4c8a-a97b-'+String(chunkIndex).padStart(12,'0'),kind:'note',revision:1,locale,goalId:null,
   tags:['native-draft-v1',sessionId],text:renderNativeDraft(raw),nativeDraft:raw}
 }
 return {entry,chunk}
}
function history(entries,coachId=null,saved=[]){
 const journal=projectCoachChatJournal(entries,coachId)
 const groups=projectCoachChats(saved,[],PUBLIC_COACH_PERSONA_IDS,journal.groups)
 const inbox=projectCoachChatInbox(groups,saved,[],{},coachId,journal.records)
 return {partial:journal.partial,inbox,thread:inbox[0]}
}
test('owner chats show actual saved native turns across the coach and scenario inventory, never the Daybook note',()=>{
 for(const coach of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en']){
  const scenarios=[['acquaintance','acquaintance_public'],...['ground','calm','resource'].map(s=>['anti-stress','anti_stress_'+s]),...[1,2,3].map(n=>['clarity','clarity_day_'+n])]
  if(nativeMiniRelaxLesson(coach))scenarios.push(['anti-stress','anti_stress_mini'])
  for(const [program,lesson] of scenarios){
   const {entry,chunk}=voice(coach,locale,program,lesson)
   const src=[chunk([{coach:'Question?'},{client:'Answer',inputFinal:true},{client:'Answer'},{coach:'Reflection'}]),entry]
   const {thread,partial}=history(src,coach)
   assert.equal(partial,false)
   assert.deepEqual(thread.messages.map(m=>[m.role,m.text]),[['assistant','Question?'],['user','Answer'],['assistant','Reflection']],coach+' '+locale+' '+lesson)
   assert.equal(thread.messages[1].at,'2026-12-11T12:00:00.002Z')
   assert.equal(thread.sessions[0].canResumeChat,undefined)
   assert.equal(coachChatSessionHref(locale,coach,thread.sessions[0]),'/'+locale+'/app/protocols/'+sessionId)
   assert.equal(thread.latest.text,'Reflection')
   assert.equal(thread.latestIncomingKey,thread.latest.key)
   assert.equal(thread.readStatus,'unread')
   assert.ok(!JSON.stringify(thread).includes('nativeDraft'))
  }
 }
})
test('voice projection preserves each coach, excludes unresolved ASR and interrupted speech, and requires canonical scope',()=>{
 const {entry,chunk}=voice()
 const a=chunk([{coach:'One?'},{client:'Answer',inputFinal:true}])
 const b=chunk([{client:'Answer'},{client:'unstable',inputFinal:true},{inputRejected:true},{client:'fragment',inputIncomplete:true},{coach:'cut',coachInterrupted:true}],1,3)
 const c=chunk([{coach:'Two?'},{client:'Other'},{client:'not yet',inputFinal:true}],2,8,'max')
 const src=[c,b,a,entry]
 const messages=coach=>history(src,coach).thread.messages.map(m=>m.text)
 assert.deepEqual(messages('mira'),['One?','Answer'])
 assert.deepEqual(messages('max'),['Two?','Other'])
 assert.deepEqual(history(src,'harry').inbox,[])
 const directory=history(src).inbox
 assert.equal(get(directory,'max').latest.text,'Other')
 assert.equal(get(directory,'mira').latest.text,'Answer')
 assert.ok(!JSON.stringify(directory).includes('One?'))
 assert.deepEqual(history([a,b,c]).inbox,[])
 for(const broken of [[a,{...b,text:'forged'}],[a,a],[a,chunk([{coach:'Overlap'}],1,2)],[voice('mira','ru').chunk([{coach:'Wrong locale'}])]]){
  const {thread,partial}=history([entry,...broken],'mira')
  assert.equal(partial,true)
  assert.deepEqual(thread.messages,[])
 }
 assert.equal(history([entry,c],'max').partial,true)
 const reviewed={id:sessionId,personaId:'mira',savedAt:at,provenance:'client_reviewed_dialogue',turns:[{role:'assistant',content:'Real archive'}]}
 assert.deepEqual(history(src,'mira',[reviewed]).thread.messages.map(m=>m.text),['Real archive'])
 assert.deepEqual(history(src,'max',[reviewed]).inbox,[])
})
test('Express Analysis uses the exact authenticated intake and literal turns, never edited fields or generated answers',()=>{
 for(const locale of ['ru','en','es']){
  let p=newAnalysisProtocol({id:sessionId,personaId:'merlin',locale})
  for(const role of ['coach','client'])p=appendAnalysisTurn(p,{id:role,role,final:true,text:'Spoken '+role})
  const entry={...analysisJournalDraft({...p,answers:{request:'Review edit'}},{...day,revision:3}),updatedAt:new Date(at)}
  const {thread}=history([entry],'merlin')
  assert.deepEqual(thread.messages.map(m=>m.text),['Spoken coach','Spoken client'])
  assert.ok(thread.messages.every(m=>!m.timeKnown))
  assert.equal(thread.sessions[0].analysisLocale,locale)
  assert.equal(coachChatSessionHref('en','merlin',thread.sessions[0]),'/'+locale+'/coaching/intake?express=1&coach=merlin&attempt='+sessionId)
  assert.equal(thread.sessions[0].canResumeChat,undefined)
  assert.deepEqual(history([entry],'mira').inbox,[])
  assert.deepEqual(history([{...entry,text:entry.text+' '}]).inbox,[])
  assert.ok(!JSON.stringify(thread).includes('Review edit'))
 }
})
