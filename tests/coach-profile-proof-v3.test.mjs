import test from 'node:test'
import assert from 'node:assert/strict'
import {startCoachProfileDirectorV3,confirmCoachProfilePromptV3,answerCoachProfileDirectorV3} from '../lib/coaching/coach-profile-director-v3.mjs'
import {issueCoachProfileArchiveProof,verifyCoachProfileArchiveProof,assertCoachProfileArchiveProof} from '../lib/app/my-coach-profile-proof.js'
import {restartCoachProfileDraftV3,coachProfileDraftTransitionV3} from '../lib/coaching/coach-profile-draft-v3.mjs'
import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../lib/coaching/coach-opening-protocol.mjs'
const config={encryptionKey:Buffer.alloc(32,17)}
const actor={id:'11111111-1111-4111-8111-111111111111'}
const other={id:'22222222-2222-4222-8222-222222222222'}
const time='2026-11-25T12:00:00.000Z'
test('profile Restart retains a real account-bound signed archive while a fresh traversal receives its own evidence',()=>{
 const id='33333333-3333-4333-8333-333333333333',courseSessionId='introductory',locale='en'
 const openingAnswers=['Yes','Alice','Personal profile','I feel calm','Yes']
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:openingAnswers,locale,personaId:'mira'}))
 const prefix=openingAnswers.flatMap(content=>[{role:'user',content},{role:'assistant',content:'Opening response'}])
 let ledger=startCoachProfileDirectorV3({sessionId:id,courseSessionId,locale},time)
 const q=ledger.pending
 ledger=confirmCoachProfilePromptV3(ledger,{expectedRevision:0,questionTurnId:q.questionTurnId,content:q.question.text},time)
 ledger=answerCoachProfileDirectorV3(ledger,{expectedRevision:0,questionId:q.question.id,content:'5'},time)
 const signed=issueCoachProfileArchiveProof(config,actor,{...ledger,acknowledgedPrefix:prefix})
 const protocol={id,courseSessionId,locale,personaId:'mira',opening,
  turns:[...prefix,...ledger.transcript.map(({role,content})=>({role,content}))],lifeBalanceCheckin:signed}
 assert.equal(assertCoachProfileArchiveProof(config,actor,protocol),protocol)
 const draft={revision:3,courseSessionId,protocol,profileDirectorV3:{prefixLength:prefix.length,ledger}}
 const next=restartCoachProfileDraftV3(draft,{mode:'restart',coachId:'max',chosenAt:'2026-11-25T12:07:00.000Z',
  request:'a'.repeat(64),consentRevision:4,sessionId:'owner-auth-session'})
 const archived=next.traversalHistory[0].lifeBalanceCheckin
 assert.deepEqual(archived,signed)
 assert.equal(verifyCoachProfileArchiveProof(config,actor,next.protocol,archived),true)
 assert.equal(verifyCoachProfileArchiveProof(config,other,next.protocol,archived),false)
 const changed={...next.protocol,turns:next.protocol.turns.map((row,index)=>index===prefix.length+1?{...row,content:'9'}:row)}
 assert.equal(verifyCoachProfileArchiveProof(config,actor,changed,archived),false)
 const opened={...next,protocol:{...next.protocol,opening,turns:[...next.protocol.turns,...prefix]}}
 const restartedAt=next.recoveryDecision.chosenAt
 const started=coachProfileDraftTransitionV3(opened,{action:'profile-start',id,revision:opened.revision,consent:true},restartedAt)
 const fresh={...opened,...started,revision:opened.revision+1}
 const pending=fresh.profileDirectorV3.ledger.pending
 const answered=coachProfileDraftTransitionV3(fresh,{action:'profile-answer',id,revision:fresh.revision,consent:true,
  questionId:pending.question.id,questionTurnId:pending.questionTurnId,content:'7'},restartedAt)
 const newSigned=issueCoachProfileArchiveProof(config,actor,answered.serverLedger)
 assert.equal(verifyCoachProfileArchiveProof(config,actor,answered.protocol,newSigned),true)
 assert.equal(verifyCoachProfileArchiveProof(config,actor,answered.protocol,archived),true)
 assert.equal(newSigned.block.snapshot.ratings[0].current.value,7)
 assert.equal(archived.block.snapshot.ratings[0].current.value,5)
 assert.ok(newSigned.block.bindings[0].questionTurnIndex>=next.traversal.startTurnIndex)
 assert.deepEqual(next.traversalHistory[0].lifeBalanceCheckin,signed)
})
test('actual HMAC receipt is account/session/track/transcript bound; append-only, not a model grant',()=>{
 let ledger=startCoachProfileDirectorV3({sessionId:'33333333-3333-4333-8333-333333333333',courseSessionId:'introductory',locale:'ru'},time)
 const pending=ledger.pending
 ledger=confirmCoachProfilePromptV3(ledger,{expectedRevision:0,questionTurnId:pending.questionTurnId,content:pending.question.text},time)
 ledger=answerCoachProfileDirectorV3(ledger,{expectedRevision:0,questionId:pending.question.id,content:'0'},time)
 const value=issueCoachProfileArchiveProof(config,actor,ledger)
 const protocol={id:ledger.sessionId,courseSessionId:ledger.courseSessionId,locale:ledger.locale,
  turns:ledger.transcript.map(({role,content})=>({role,content})),lifeBalanceCheckin:value}
 assert.equal(verifyCoachProfileArchiveProof(config,actor,protocol,value),true)
 assert.equal(assertCoachProfileArchiveProof(config,actor,protocol),protocol)
 assert.equal(verifyCoachProfileArchiveProof(config,other,protocol,value),false)
 assert.equal(verifyCoachProfileArchiveProof({encryptionKey:Buffer.alloc(32,18)},actor,protocol,value),false)
 const altered=structuredClone(value);altered.block.snapshot.ratings[0].current.value=9
 assert.equal(verifyCoachProfileArchiveProof(config,actor,protocol,altered),false)
 assert.throws(()=>assertCoachProfileArchiveProof(config,actor,{...protocol,lifeBalanceCheckin:altered}),/COACH_PROFILE_ARCHIVE_INVALID/)
 for(const invalid of [{...protocol,id:'44444444-4444-4444-8444-444444444444'},{...protocol,locale:'es'},
  {...protocol,courseSessionId:'meaning_axes_inner_growth'},
  {...protocol,turns:[protocol.turns[0],{role:'user',content:'8'}]}])
   assert.equal(verifyCoachProfileArchiveProof(config,actor,invalid,value),false)
 assert.equal(verifyCoachProfileArchiveProof(config,actor,{...protocol,turns:[...protocol.turns,{role:'assistant',content:'Continue'}]},value),true)
})


test('signed profile proof offsets the prior acknowledged transcript without certifying old prompts',()=>{
 let ledger=startCoachProfileDirectorV3({sessionId:'33333333-3333-4333-8333-333333333333',courseSessionId:'introductory',locale:'ru'},time)
 const pending=ledger.pending
 ledger=confirmCoachProfilePromptV3(ledger,{expectedRevision:0,questionTurnId:pending.questionTurnId,content:pending.question.text},time)
 ledger=answerCoachProfileDirectorV3(ledger,{expectedRevision:0,questionId:pending.question.id,content:'0'},time)
 const prefix=[{role:'assistant',content:'Предыдущее знакомство'},{role:'user',content:'Я согласен'}]
 const value=issueCoachProfileArchiveProof(config,actor,{...ledger,acknowledgedPrefix:prefix})
 const protocol={id:ledger.sessionId,courseSessionId:ledger.courseSessionId,locale:ledger.locale,
  turns:[...prefix,...ledger.transcript]}
 assert.equal(value.block.bindings[0].questionTurnIndex,2)
 assert.equal(value.block.bindings[0].turnIndex,3)
 assert.equal(verifyCoachProfileArchiveProof(config,actor,protocol,value),true)
 assert.equal(verifyCoachProfileArchiveProof(config,actor,{...protocol,turns:[{role:'assistant',content:'Changed'},...protocol.turns.slice(1)]},value),false)
})
