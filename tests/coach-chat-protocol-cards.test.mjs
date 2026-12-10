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
