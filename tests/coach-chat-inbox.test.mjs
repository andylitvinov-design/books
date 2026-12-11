import test from 'node:test'
import assert from 'node:assert/strict'
import {projectCoachChatInbox} from '../lib/app/coach-chat-inbox.mjs'
const id='abc',groups=[{coachId:'mira',sessions:[{id,at:'2026-12-10',state:'draft'}]},{coachId:'harry',sessions:[{id,at:'2026-12-10',state:'draft'}]}],drafts=[{id,personaId:'mira',chatTurns:[{role:'user',content:'client'},{role:'assistant',content:'real'},{role:'assistant',content:'other',authorPersonaId:'harry'},{role:'assistant',content:'hidden',privateGreetingPrefix:true}]}]
test('bounded real previews, strict attribution, chronological saved history and genuine read receipts',()=>{
 const rows=projectCoachChatInbox(groups,[],drafts,{})
 assert.equal(rows[0].latest.text,'real')
 assert.equal(rows[1].latest.text,'other')
 assert.equal(rows[0].messages,undefined)
 assert.equal(rows[0].readStatus,'unread')
 const thread=projectCoachChatInbox(groups,[],drafts,{},'mira')[0]
 assert.deepEqual(thread.messages.map(m=>m.text),['client','real'])
 assert.match(thread.latestIncomingKey,/^[a-f0-9]{64}$/)
 assert.equal(projectCoachChatInbox(groups,[],drafts,{mira:thread.latestIncomingKey},'mira')[0].readStatus,'read')
 assert.equal(projectCoachChatInbox(groups,[],drafts,null,'mira')[0].readStatus,'unknown')
})
test('reviewed record supersedes draft; unavailable native text is not fabricated',()=>{
 const rows=projectCoachChatInbox(groups,[{id,personaId:'mira',provenance:'client_reviewed_dialogue',turns:[{role:'assistant',content:'reviewed'}]}],drafts,{})
 assert.equal(rows[0].latest.text,'reviewed')
 assert.equal(rows[1].latest,null)
 assert.equal(rows[1].readStatus,'unknown')
})
