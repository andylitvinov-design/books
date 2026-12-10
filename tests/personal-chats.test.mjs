import test from 'node:test'
import assert from 'node:assert/strict'
import {projectCoachChats,emptyChatOffer,selectPersonalCoachChatDraft} from '../lib/app/personal-chats.mjs'
const id='b671cbe1-c42c-4cc8-99bf-933c8a3f56de',id2='017609da-954d-4f40-99e2-8ba2d334b7cc',at='2026-12-09T21:00:00Z',later='2026-12-09T22:00:00Z'
test('real saved and started conversations grouped by coach, with handoff and no transcript',()=>{
 const result=projectCoachChats([{id,personaId:'max',provenance:'client_reviewed_dialogue',savedAt:at,turns:[{role:'assistant',authorPersonaId:'mira',content:'private text'}]}],[{id,personaId:'max',updatedAt:later,turnCount:5},{id:id2,personaId:'max',updatedAt:later,turnCount:1}],['max','mira'])
 assert.deepEqual(result,[{coachId:'max',sessions:[{id:id2,at:later,state:'draft'},{id,at,state:'saved'}]},{coachId:'mira',sessions:[{id,at,state:'saved'}]}])
 assert.ok(!JSON.stringify(result).includes('private text'))
})
test('do not show unstarted drafts, unknown coach IDs, invalid dates or fabricated archive',()=>{
 assert.deepEqual(projectCoachChats([{id,personaId:'max',savedAt:at,turns:[{}]}],[{id,personaId:'max',updatedAt:at,turnCount:0},{id:id2,personaId:'unknown',updatedAt:later,turnCount:2},{id:id2,personaId:'max',updatedAt:'bad',turnCount:1}],['max']),[])
})
test('show welcome offers only to guests or confirmed complete empty histories',()=>{
 for(const input of [{ready:true,partial:true},{ready:false},{ready:true,count:1},{ready:false,count:0}])assert.equal(emptyChatOffer(input),false)
 assert.equal(emptyChatOffer({guest:true}),true)
 assert.equal(emptyChatOffer({ready:true,count:0}),true)
})

test('only active ordinary owner draft receives an exact chat handoff',()=>{
 const rows=projectCoachChats([],[{id,personaId:'max',activeCoachId:'mira',courseSessionId:'introductory',privateHandoff:true,updatedAt:later,turnCount:4},{id:id2,personaId:'mira',courseSessionId:'clarity_day_1',privateHandoff:true,updatedAt:at,turnCount:2}],['max','mira'])
 assert.equal(rows.find(r=>r.coachId==='mira').sessions[0].canResumeChat,true)
 assert.equal(rows.find(r=>r.coachId==='max').sessions[0].canResumeChat,undefined)
 assert.equal(rows.find(r=>r.coachId==='mira').sessions[1].canResumeChat,undefined)
})


test('continue the most recent eligible ordinary draft even after a newer saved or structured session',()=>{
 const first={id,at,state:'draft',canResumeChat:true},second={id:id2,at:later,state:'draft',canResumeChat:true}
 const latest={id:id2,at:later,state:'saved'}
 assert.equal(selectPersonalCoachChatDraft([latest,first]),first)
 assert.equal(selectPersonalCoachChatDraft([first,second]),second)
 assert.equal(selectPersonalCoachChatDraft([{...latest,canResumeChat:true},first]),first)
 assert.equal(selectPersonalCoachChatDraft([{...second,canResumeChat:false},first]),first)
 assert.equal(selectPersonalCoachChatDraft([{...second,id:'bad'},first]),first)
 assert.equal(selectPersonalCoachChatDraft([{...second,at:'bad'},first]),first)
 assert.equal(selectPersonalCoachChatDraft([latest,{...first,canResumeChat:false}]),null)
 const original=[first,second];selectPersonalCoachChatDraft(original);assert.deepEqual(original,[first,second])
 assert.equal(selectPersonalCoachChatDraft(null),null)
})
