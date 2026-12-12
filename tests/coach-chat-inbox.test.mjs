import './coach-chat-telegram.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {projectCoachChatInbox,nextCoachChatReceipt} from '../lib/app/coach-chat-inbox.mjs'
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
