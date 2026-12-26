import test from 'node:test'
import assert from 'node:assert/strict'
import {projectCoachProtocolCards} from '../lib/app/coach-chat-protocol-cards.mjs'
import {projectCoachChats,coachChatTurnAuthors} from '../lib/app/personal-chats.mjs'
const id='00000000-0000-4000-8000-000000000123',stamp='2026-12-25T01:00:00.000Z'
const base={id,personaId:'mira',provenance:'client_reviewed_dialogue',savedAt:stamp}
const ghost=flags=>[{role:'assistant',coachId:'mira',content:'Actual greeting'},{role:'assistant',coachId:'dion',content:'Unfinished reply',...flags}]
test('interim or interrupted secondary coach cannot create a phantom reviewed protocol card',()=>{
 for(const flags of [{interim:true},{interrupted:true},{privateGreetingPrefix:true}]){
  const saved=[{...base,turns:ghost(flags)}]
  assert.deepEqual(projectCoachProtocolCards({saved},'dion').cards,[])
  assert.equal(projectCoachProtocolCards({saved},'mira').cards.length,1)
  assert.deepEqual(projectCoachChats(saved,[],['mira','dion']).map(g=>g.coachId),['mira'])
  assert.equal(coachChatTurnAuthors(saved[0].turns,'mira')[1],null)
 }
})
test('actual secondary coach and original participant are retained in both projections',()=>{
 const saved=[{...base,turns:ghost({})}]
 assert.equal(projectCoachProtocolCards({saved},'dion').cards[0].id,id)
 assert.equal(projectCoachProtocolCards({saved},'mira').cards[0].id,id)
 assert.deepEqual(new Set(projectCoachChats(saved,[],['mira','dion']).map(g=>g.coachId)),new Set(['mira','dion']))
})
test('a literal unanswered user message is not silently removed from personal history',()=>{
 const turns=[{role:'assistant',coachId:'mira',content:'Question'},{role:'user',coachId:'mira',content:'My question',unanswered:true}]
 assert.deepEqual(coachChatTurnAuthors(turns,'mira'),['mira','mira'])
})
