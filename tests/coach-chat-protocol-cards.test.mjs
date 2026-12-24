import test from 'node:test'
import assert from 'node:assert/strict'
import {projectCoachProtocolCards,validCoachProtocolCard,CHAT_PROTOCOL_LIMIT} from '../lib/app/coach-chat-protocol-cards.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const at='2026-12-10T16:00:00.000Z',later='2026-12-10T16:05:00.000Z'
const reviewed=(n,personaId='mira',turns=[{role:'user',content:'private'}])=>({id:id(n),personaId,turns,provenance:'client_reviewed_dialogue',completedAt:at})
const draft=(n,personaId='mira',status='paused')=>({id:id(n),personaId,updatedAt:later,turnCount:2,logicalTime:{status}})
const note=(n,coachId,closed)=>({id:id(n),updatedAt:new Date(later),native:{coachId,closed},text:'private'})
const readers={readNative:entry=>entry.native||null,readFormat:entry=>entry.format||null}
test('deduplicates canonical saved protocol and draft; sends only safe metadata',()=>{
 const result=projectCoachProtocolCards({saved:[reviewed(1)],drafts:[draft(1),draft(2),draft(3,'mira','active'),draft(4,'caesar')]},'mira',readers)
 assert.deepEqual(result,{cards:[{id:id(2),at:later,state:'draft'},{id:id(1),at,state:'reviewed'}],truncated:false})
 assert.ok(result.cards.every(validCoachProtocolCard))
 assert.ok(!JSON.stringify(result).includes('private'))
})
test('only verified participating coach history is included; raw chunks alone never become final cards',()=>{
 const saved=[reviewed(1,'caesar',[{role:'assistant',content:'reply',authorPersonaId:'mira'}]),reviewed(2,'caesar',[{role:'assistant',content:'reply',authorPersonaId:'mira',interrupted:true}]),reviewed(3,'caesar')]
 const journal=[note(4,'mira',true),note(5,'mira',false),note(6,'caesar',true),{id:id(7),nativeDraft:{sessionId:id(6),coachId:'mira',events:[{}]}},{id:id(8),nativeDraft:{sessionId:id(8),coachId:'mira',events:[{}]}},{id:id(9),updatedAt:at,format:{coachId:'mira',status:'reviewed'}},{id:id(10),updatedAt:at,format:{coachId:'mira',status:'in_progress'}}]
 const result=projectCoachProtocolCards({saved,journal},'mira',readers)
 assert.deepEqual(result.cards.map(({id,state})=>[id,state]),[[id(4),'closed'],[id(5),'partial'],[id(6),'closed'],[id(1),'reviewed'],[id(9),'reviewed']])
})
test('bounds results and rejects malformed identifiers, dates and payloads',()=>{
 const saved=Array.from({length:CHAT_PROTOCOL_LIMIT+2},(_,i)=>reviewed(i+1))
 const result=projectCoachProtocolCards({saved:[...saved,{...reviewed(100),id:'wrong'},{...reviewed(101),completedAt:'bad'}]},'mira',readers)
 assert.equal(result.cards.length,CHAT_PROTOCOL_LIMIT)
 assert.equal(result.truncated,true)
 for(const bad of [{id:null,at:null,state:'draft'},{id:id(1),at,state:'reviewed',text:'private'},{id:id(1),at:'bad',state:'draft'},{id:id(1),at,state:'unknown'}])assert.equal(validCoachProtocolCard(bad),false)
})

// The source contract is registered in the existing focused coaching suite.
import {readFileSync} from 'node:fs'
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('completion and the saved report lead to the same coach chat, never before the save gate',()=>{
 const ui=source('components/my-coach-live-dialogue.jsx'),native=source('components/anti-stress-native-rehearsal.jsx'),menu=source('components/my-coach-early-exit.jsx')
 const leave=ui.slice(ui.indexOf('async function leaveEarlySession'),ui.indexOf('function endWithProtocol'))
 assert.ok(leave.indexOf("if(!revision)throw Error('DRAFT_NOT_SYNCED')")<leave.indexOf('window.location.assign('))
 assert.match(ui,/protocolSaved&&protocolOwnerReady&&<Link data-coach-saved-protocol-chat href=\{channelHref\('written-chat'\)\}/)
 assert.match(ui,/protocolSaved&&protocolOwnerReady&&<Link data-coach-rating-chat href=\{channelHref\('written-chat'\)\}/)
 const end=native.slice(native.indexOf('async function chooseEndAction'),native.indexOf('useImperativeHandle(ref'))
 assert.match(end,/action==='chat'/)
 assert.ok(end.indexOf('await flushNativeReviewedScope')<end.indexOf('window.location.assign(href)'))
 assert.ok(end.indexOf('await recoverNativeDraftOutbox')<end.indexOf('window.location.assign(href)'))
 assert.match(menu,/data-native-end-chat/)
 assert.match(menu,/data-coach-completion-chat/)
})
test('chat is a private first-party projection with exact edit link and account fencing',()=>{
 const route=source('app/api/app/my-coach/chat-protocols/route.js'),cards=source('components/coach-chat-protocol-cards.jsx'),editor=source('components/app/protocol-client-correction.jsx')
 assert.match(route,/await auth\.verified\(\)/)
 assert.match(route,/request\.headers\.get\('x-hh-account-id'\)!==actor\.id/)
 assert.match(route,/headers:PRIVATE_HEADERS/)
 assert.match(cards,/response\?\.accountId!==accountId\|\|response\.coachId!==coachId/)
 assert.match(cards,/protocolPageHref\(lang,row\.id\)\+\(row\.state==='draft'\?'':'#protocol-correction'\)/)
 assert.match(editor,/window\.location\.hash!=='#protocol-correction'/)
 assert.match(editor,/anchor\.current\?\.scrollIntoView/)
 assert.match(editor,/protocolCorrectionId\(protocolId\)/)
})

test('inline review only reads the exact private record and never falls back on authorization or network errors',async()=>{
 const {readSessionProtocol}=await import('../lib/coaching/session-protocol-history.mjs')
 const accountId='synthetic-owner',card={id:id(7),at,state:'reviewed'},currentId=id(8)
 const value={kind:'saved',protocol:{...reviewed(7),savedAt:at,locale:'es'}}
 const calls=[]
 const read=(result,options={})=>readSessionProtocol({accountId,currentId,card,fetcher:async(path,body,method,scope)=>{
  calls.push(path)
  assert.equal(scope.accountId,accountId);assert.equal(method,'GET');assert.equal(body,undefined)
  if(result instanceof Error)throw result
  return result
 },...options})
 await assert.rejects(read(value,{currentId:card.id}))
 await assert.rejects(read(value,{accountId:null}))
 await assert.rejects(read(value,{signal:AbortSignal.abort()}))
 assert.equal(calls.length,0)
 assert.deepEqual(await read(value),value)
 await assert.rejects(read({...value,protocol:{...value.protocol,id:currentId}}))
 for(const [status,code] of [[403,'DENIED'],[409,'ACCOUNT_CHANGED'],[404,'OTHER'],[500,'ERROR']]){
  const error=Object.assign(Error(code),{code,status})
  await assert.rejects(read(error),error)
 }
 assert.deepEqual(calls,Array(6).fill('my-coach/protocol?view=page&id='+card.id))
 const draft={kind:'draft',draft:{id:card.id,revision:2,protocol:{...value.protocol,provenance:'client_autosaved_unreviewed_draft'}}}
 const settings={card:{...card,state:'draft'}}
 await assert.rejects(read(draft))
 assert.deepEqual(await read(draft,settings),{kind:'draft',protocol:draft.draft.protocol})
 await assert.rejects(read({...draft,draft:{...draft.draft,logicalTime:{status:'active'}}},settings))
})

test('protocol history mounts on demand and the in-session view cannot write or change the active coach',()=>{
 const preview=source('components/coach-protocol-preview.jsx'),cards=source('components/coach-chat-protocol-cards.jsx')
 const panel=source('components/native-rehearsal-protocol.jsx'),host=source('components/anti-stress-native-rehearsal.jsx')
 const privateUI=source('components/my-coach-live-dialogue.jsx')
 assert.match(panel,/tab==='previous'&&history/)
 assert.match(host,/history=\{accountId&&protocolOpen\?<SessionProtocolHistory/)
 assert.match(privateUI,/data-coach-progress-accordion[\s\S]+<SessionProtocolHistory[\s\S]+<MyCoachSessionStateCard/)
 assert.ok(cards.includes("key={accountId+':'+filter}"))
 assert.match(cards,/row.id!==currentDraftId\|\|!inSession/)
 assert.match(preview,/return \(\)=>controller.abort\(\)/)
 assert.doesNotMatch(preview,/localStorage|sessionStorage|setPersona|createNativeReviewedAutosave|window.location|sendMessage/)
 assert.match(panel,/data-native-retry-reviewed onClick=\{\(\)=>void currentController\(\)\?\.flush\(\)\}/)
 assert.match(panel,/!awaitingChoice&&saveFeedback/)
 assert.match(panel,/status.state==='error'\?failed:transferCopy.reviewed/)
})

test('early results stay an explicit review and do not bypass timed Clarity or archive consent',()=>{
 const ui=source('components/my-coach-live-dialogue.jsx'),exit=source('components/my-coach-early-exit.jsx')
 assert.match(exit,/earlyReviewAvailable&&<button[^>]*onClick=\{\(\)=>onChoice\('results'\)\}[^>]*data-coach-early-results/)
 const leave=ui.slice(ui.indexOf('async function leaveEarlySession'),ui.indexOf('function endWithProtocol'))
 const review=leave.slice(leave.indexOf("if(choice==='results'"),leave.indexOf("if(choice==='chat'"))
 assert.match(review,/!clarityCourseActive&&!clarityCourseDay\(selectedCourseId\)&&turnsRef.current.length>0/)
 assert.match(review,/endWithProtocol\(\)/)
 assert.doesNotMatch(review,/saveProtocol|window.location|fetch\(/)
})

test('the newest saved card is featured once; drafts and older reviewed records stay in history',async()=>{
 const {runInNewContext}=await import('node:vm')
 const ui=source('components/coach-chat-protocol-cards.jsx')
 const code=ui.slice(ui.indexOf(' const featured='),ui.indexOf(' const renderCard='))
 const cards=[{id:id(1),state:'draft'},{id:id(2),state:'partial'},{id:id(3),state:'reviewed'},{id:id(4),state:'closed'}]
 for(const inSession of [true,false]){
  const result=runInNewContext(code+'; ({featured,archive})',{cards,inSession})
  assert.equal(result.featured?.id,inSession?undefined:id(2))
  assert.equal(result.archive.some(card=>card.id===id(3)),true)
  assert.equal(result.archive.length,inSession?4:3)
  assert.equal(result.archive[0].state,'draft')
 }
 assert.match(ui,/data-coach-featured-protocol>\{renderCard\(featured\)\}/)
 assert.match(ui,/\{archive.map\(renderCard\)\}/)
})

test('the newest saved partial protocol is featured after an early stop without pretending it is final',()=>{
 const seen=source('components/coach-chat-protocol-cards.jsx')
 const line=seen.split('\n').find(row=>row.includes('const featured='))
 assert.ok(line,'test exercises the actual chat-card selector')
 const pick=Function('cards','inSession',line+'\nreturn featured||null')
 const other=note(4,'caesar',false)
 const interrupted=note(2,'mira',false)
 const latestDraft={...draft(3),updatedAt:'2026-12-10T16:10:00.000Z'}
 const result=projectCoachProtocolCards({saved:[reviewed(1)],drafts:[latestDraft],journal:[interrupted,other]},'mira',readers)
 assert.deepEqual(pick(result.cards,false),{id:id(2),at:later,state:'partial'})
 assert.equal(pick(result.cards,true),null)
 assert.equal(pick(result.cards.filter(row=>row.state==='draft'),false),null)
 assert.match(seen,/partial:'Сохранённая запись · может быть неполной'/)
 assert.match(seen,/partial:'Saved record · may be incomplete'/)
 assert.match(seen,/partial:'Registro guardado · puede estar incompleto'/)
})
