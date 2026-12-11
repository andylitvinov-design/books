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
