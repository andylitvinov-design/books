import test from 'node:test'
import assert from 'node:assert/strict'
import {paidEntryVoiceDescriptor,paidEntryVoiceReceiptMatches,createPaidEntryVoiceGate,paidEntryVoiceAfterRestart,paidEntryVoiceControlMessage} from '../lib/coaching/scenario-modules/paid-course-entry-voice.mjs'
import {paidEntryVoicePrompt} from '../lib/coaching/scenario-modules/paid-course-entry-voice-prompt.mjs'
import {compileCoachLivePrompt,COACH_LIVE_PROMPT_SECTIONS} from '../lib/coaching/coach-live-prompt.mjs'
const scope={accountId:'PRIVATE_ACCOUNT',attemptId:'attempt',programId:'program',variant:'standard',coachId:'sophia',locale:'ru',releaseId:'PRIVATE_RELEASE',runId:'PRIVATE_RUN'}
const descriptor=(stage='presentation',history='new')=>paidEntryVoiceDescriptor({scope,stage,history,courseTitle:'Курс',description:'Описание.',coachName:'София',approach:'Мой подход.'})
const invitation=(gate,d)=>gate.observe({outputTranscription:{text:d.opening},turnComplete:true},['pcm'],{now:1})
test('entry voice admits only one verified spoken invitation and final explicit human choice',()=>{
 const d=descriptor(),g=createPaidEntryVoiceGate(d)
 assert.equal(paidEntryVoiceReceiptMatches(d,d),true)
 assert.equal(paidEntryVoiceReceiptMatches(d,{...d,attemptId:'other'}),false)
 assert.equal(paidEntryVoiceReceiptMatches({...d,stage:'ready'},{...d,stage:'ready'}),false)
 assert.equal(JSON.stringify(d).includes('PRIVATE_'),false)
 assert.deepEqual(invitation(g,d).audio,['pcm'])
 assert.equal(g.phase(),'invite-playback')
 assert.equal(g.observe({inputTranscription:{text:'Да',finished:true},turnComplete:true},[],{humanSpeech:true,now:2}).action,null)
 g.invitationDrained()
 assert.equal(g.observe({inputTranscription:{text:'Да',finished:false},turnComplete:true},[],{humanSpeech:true,now:3}).action,null)
 assert.equal(g.observe({inputTranscription:{text:'Да',finished:true},turnComplete:true},[],{humanSpeech:false,now:4}).action,null)
 assert.equal(g.observe({inputTranscription:{text:'Да?',finished:true},turnComplete:true},[],{humanSpeech:true,now:5}).action,null)
 assert.equal(g.observe({inputTranscription:{text:'Да, но нет',finished:true},turnComplete:true},[],{humanSpeech:true,now:6}).action,null)
 const accepted=g.observe({inputTranscription:{text:'Да, продолжим',finished:true},outputTranscription:{text:d.acknowledgements.accept},turnComplete:true},['ack'],{humanSpeech:true,now:7})
 assert.equal(accepted.action,'accept');assert.deepEqual(accepted.audio,['ack'])
 assert.equal(g.phase(),'decision')
 assert.equal(g.observe({inputTranscription:{text:'Да',finished:true},turnComplete:true},[],{humanSpeech:true,now:8}).action,null)
})
test('wrong, interrupted or missing invitation cannot authorize a voice choice',()=>{
 for(const [content,audio] of [[{outputTranscription:{text:'Ложное приглашение'},turnComplete:true},['pcm']],[{interrupted:true},['pcm']],[{outputTranscription:{text:descriptor().opening},turnComplete:true},[]]]){
  const g=createPaidEntryVoiceGate(descriptor())
  assert.equal(g.observe(content,audio,{now:1}).failed,true)
  g.invitationDrained();assert.equal(g.phase(),'failed')
  assert.equal(g.observe({inputTranscription:{text:'Да',finished:true},turnComplete:true},[],{humanSpeech:true,now:2}).action,null)
 }
})
test('restart opens the next module on the same receipt and access notice cannot open the microphone',()=>{
 const d=descriptor('history-choice','active'),g=createPaidEntryVoiceGate(d)
 invitation(g,d);g.invitationDrained()
 assert.equal(g.observe({inputTranscription:{text:'Да',finished:true},turnComplete:true},[],{humanSpeech:true,now:2}).action,null)
 const restart=g.observe({inputTranscription:{text:'Начать заново',finished:true},turnComplete:true},[],{humanSpeech:true,now:3})
 assert.equal(restart.action,'restart')
 const next=paidEntryVoiceAfterRestart(d)
 assert.equal(next.attemptId,d.attemptId);assert.equal(next.stage,'presentation')
 assert.equal(next.opening,d.presentationOpening)
 assert.equal(paidEntryVoiceReceiptMatches(next,next),true)
 const notice=createPaidEntryVoiceGate(next,{noticeOnly:true})
 assert.deepEqual(notice.observe({outputTranscription:{text:next.accessUnavailable},turnComplete:true},['pcm'],{now:4}).audio,['pcm'])
 notice.invitationDrained();assert.equal(notice.phase(),'closed')
 assert.equal(notice.observe({inputTranscription:{text:'Да',finished:true},turnComplete:true},[],{humanSpeech:true,now:5}).action,null)
 const funding=createPaidEntryVoiceGate(next,{noticeOnly:'payment'})
 assert.deepEqual(funding.observe({outputTranscription:{text:next.paymentInvitation},turnComplete:true},['pcm'],{now:6}).audio,['pcm'])
 funding.invitationDrained();assert.equal(funding.phase(),'closed')
 for(const kind of ['start','restart','blocked','payment'])assert.equal(JSON.stringify(paidEntryVoiceControlMessage(kind)).includes('NOT HUMAN SPEECH OR CONSENT'),true)
})
test('locked voice prompt preserves identity, behavior, voice and privacy while replacing unrelated scenario',()=>{
 const original=compileCoachLivePrompt(Object.fromEntries(COACH_LIVE_PROMPT_SECTIONS.map(s=>[s.key,['ORIGINAL_'+s.key]])))
 const prompt=paidEntryVoicePrompt(original,descriptor('history-choice','active'))
 for(const key of ['personality','behavior','speech','guardrails'])assert.ok(prompt.includes('ORIGINAL_'+key))
 for(const key of ['scenario','protocol','tools','startFinish','dialogue'])assert.ok(!prompt.includes('ORIGINAL_'+key))
 assert.ok(prompt.includes('Never claim a balance, payment, admission'))
 assert.ok(!prompt.includes('PRIVATE_'))
})


test('natural start reply after actual audible presentation opens only the choice gate',()=>{
 const d=descriptor(),g=createPaidEntryVoiceGate(d)
 assert.ok(d.opening.endsWith('Хотели бы вы начать сессию?'))
 assert.equal(g.observe({inputTranscription:{text:'Да, хочу начать',finished:true},turnComplete:true},[],{humanSpeech:true,now:0}).action,null)
 invitation(g,d);g.invitationDrained()
 assert.equal(g.observe({inputTranscription:{text:'Да, хочу начать',finished:true},turnComplete:true},[],{humanSpeech:true,now:2}).action,'accept')
})
