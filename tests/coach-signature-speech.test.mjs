import {EXPECTED_PUBLIC_COACH_IDS} from './fixtures/coach-roster-contract.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_SIGNATURE_SPEECH,COACH_SIGNATURE_CONTEXTS,getCoachSignatureSpeech,coachSignatureContext,selectCoachSignatureReply,coachSignatureReplyGuidance,hasCoachSignatureSpeech,coachSessionSignatureReply} from '../lib/coaching/coach-signature-speech.mjs'
import {coachPersonalityProfile,coachPersonalityTurn,coachPersonalityTurnGuidance,coachPersonalityBaseInstruction} from '../lib/coaching/coach-personality-dialogue.mjs'
import {getCoachStylePassport} from '../lib/coaching/coach-style-passports.mjs'
import {coachLivePersonalityGuidance,withCoachLivePersonality} from '../lib/coaching/coach-personality-live.mjs'

const ids=EXPECTED_PUBLIC_COACH_IDS
const locales=['en','ru','es']
const mood=emotion=>({emotion,evidence:'explicit_current_self_report',certainty:'explicit'})
test('Twenty original statements and mini-parables per coach, three localized variants each, shared immutable passports',()=>{
 assert.deepEqual(Object.keys(COACH_SIGNATURE_SPEECH).sort(),[...ids].sort())
 for(const locale of locales){
  const seen=new Set()
  for(const id of ids){
   const profile=getCoachSignatureSpeech(id)
   assert.equal(coachPersonalityProfile(id).signatureSpeech,profile)
   assert.equal(getCoachStylePassport(id).signatureSpeech,profile)
   assert.ok(Object.isFrozen(profile))
   assert.match(coachPersonalityBaseInstruction(id),/SIGNATURE SPEECH/)
   for(const kind of COACH_SIGNATURE_CONTEXTS){
    assert.equal(profile[kind].length,2)
    for(const row of profile[kind]){
     assert.ok(Object.isFrozen(row))
     assert.ok(row[locale].length>=12&&row[locale].length<=180)
     assert.doesNotMatch(row[locale],/[?¿]/)
     assert.ok(!seen.has(row[locale]))
     seen.add(row[locale])
    }
   }
  }
  assert.equal(seen.size,ids.length*COACH_SIGNATURE_CONTEXTS.length*2)
 }
 for(const id of ['__proto__','lea','noah','iris','ray','unknown'])assert.equal(getCoachSignatureSpeech(id),null)
})
test('recent heard assistant phrases rotate, suppress exhausted variants, never use client text as cues',()=>{
 for(const personaId of ids)for(const locale of locales)for(const kind of COACH_SIGNATURE_CONTEXTS){
  const a=selectCoachSignatureReply(personaId,kind,locale)
  const b=selectCoachSignatureReply(personaId,kind,locale,[{role:'assistant',content:a.text.toUpperCase()}])
  assert.ok(a&&b&&a.id!==b.id)
  assert.equal(selectCoachSignatureReply(personaId,kind,locale,[{role:'assistant',content:a.text},{role:'assistant',content:b.text}]),null)
  assert.equal(selectCoachSignatureReply(personaId,kind,locale,[{role:'user',content:a.text}]).id,a.id)
  assert.equal(coachSignatureReplyGuidance({...a,text:'PRIVATE_SENTINEL'},personaId,locale),'')
  assert.ok(coachSignatureReplyGuidance(a,personaId,locale).includes(a.text))
 }
})
test('Director mode governs supportive versus inspirational voice; no unsolicited technique or praise',()=>{
 for(const personaId of ids)for(const locale of locales){
  const p={personaId,locale,stage:'goal'}
  const samples=[
   [{...p,empathy:mood('fear')},'support'],
   [{...p,interventionId:'reduce_scope'},'uncertainty'],
   [{...p,noAdvice:true},'listen'],
   [{...p},'inspire'],
   [{...p,empathy:mood('joy')},'recognize'],
   [{...p,stage:'action'},'action'],
   [{...p,stage:'review'},'review'],
   [{...p,interventionId:'allow_close'},'close'],
   [{...p,interventionId:'answer_first',empathy:mood('fear')},null],
   [{...p,interventionId:'repair_misunderstanding'},null],
   [{...p,interventionId:'respond_socially'},null],
   [{...p,interventionId:'reflect_without_question'},null],
   [{...p,stage:'reality',empathy:{emotion:'joy',evidence:'guess',certainty:'low'}},null],
  ]
  for(const [input,expected] of samples){
   const turn=coachPersonalityTurn(input)
   assert.equal(turn.signatureKind,expected)
   assert.equal(Boolean(turn.signatureReply),Boolean(expected))
   const text=coachPersonalityTurnGuidance(turn)
   assert.match(text,/authorized move, evidence target, question limit/)
   if(expected){
    assert.ok(text.includes(turn.signatureReply.text))
    assert.match(text,/optional style-only example, not client data/)
    assert.doesNotMatch(text,/Fictional style-only example/)
   }
   const mandatory='Director: keep mandatory consent, current method, evidence and stage.'
   const voice=coachLivePersonalityGuidance(mandatory,turn)
   assert.ok(voice.startsWith(mandatory)&&voice.length<=620)
   if(expected)assert.ok(voice.includes(turn.signatureReply.text))
   for(const n of [500,590,619,620]){
    const required='X'.repeat(n)
    const g=coachLivePersonalityGuidance(required,turn)
    assert.ok(g.startsWith(required)&&g.length<=620)
   }
   const open=withCoachLivePersonality({guidance:mandatory,openingProgress:{completed:false}},turn)
   assert.doesNotMatch(open.guidance,/Optional voice cue/)
  }
  const a=coachPersonalityTurn(p),b=coachPersonalityTurn({...p,recentTurns:[{role:'assistant',content:a.signatureReply.text}]})
  const exhausted=coachPersonalityTurn({...p,recentTurns:[{role:'assistant',content:a.signatureReply.text},{role:'assistant',content:b.signatureReply.text}]})
  assert.equal(exhausted.signatureReply,null)
  assert.doesNotMatch(coachPersonalityTurnGuidance(exhausted),/Fictional style-only example|SIGNATURE SPEECH \(optional/)
 }
})


test('once-per-session signature opportunity is localized, history-aware and never overrides distress, refusal or opening',()=>{
 for(const personaId of ids)for(const locale of locales){
  const p={personaId,locale,stage:'reality',sessionSignature:true};
  const t=coachPersonalityTurn(p)
  assert.equal(t.signatureDue,true);assert.equal(t.signatureKind,'aphorism');assert.ok(coachPersonalityTurnGuidance(t).includes(t.signatureReply.text))
  const heard=[{role:'assistant',content:t.signatureReply.text}]
  assert.equal(hasCoachSignatureSpeech(personaId,heard),true)
  assert.equal(hasCoachSignatureSpeech(personaId,[{role:'user',content:t.signatureReply.text}]),false)
  assert.equal(coachPersonalityTurn({...p,recentTurns:heard}).signatureDue,false)
  assert.equal(coachPersonalityTurn({...p,storyWelcome:true}).signatureKind,'parable')
  assert.equal(coachPersonalityTurn({...p,empathy:mood('fear')}).signatureDue,false)
  for(const interventionId of ['answer_first','respect_no','repair_misunderstanding','allow_close','respond_socially','reflect_without_question'])assert.equal(coachPersonalityTurn({...p,interventionId}).signatureDue,false)
  assert.equal(coachPersonalityTurn({...p,noAdvice:true}).signatureDue,false)
  const mandatory='Director: keep consent, method and stage.'
  const spoken=coachLivePersonalityGuidance(mandatory,t)
  assert.ok(spoken.startsWith(mandatory)&&spoken.includes(t.signatureReply.text)&&spoken.length<=620)
  assert.doesNotMatch(withCoachLivePersonality({guidance:mandatory,openingProgress:{completed:false}},t).guidance,/Due once/)
  assert.doesNotMatch(withCoachLivePersonality({guidance:mandatory,openingProgress:{completed:true},profileProgress:{}},t).guidance,/Due once/)
  assert.equal(coachLivePersonalityGuidance('X'.repeat(620),t),'X'.repeat(620))
  assert.ok(coachPersonalityBaseInstruction(personaId,locale).includes(getCoachSignatureSpeech(personaId).aphorism[0][locale]))
 }
 const samir=coachPersonalityTurn({personaId:'genie',stage:'goal',settings:{warmth:1,directness:5,depth:'deep'}})
 assert.ok(samir.style.warmth>=4&&samir.style.directness<=3&&samir.style.depth==='balanced')
})

test('bounded Live sideband keeps the current reaction and restrictions ahead of optional signatures',()=>{
 const style={warmth:4,directness:4,pace:'balanced',depth:'deep'}
 for(const [mode,cue] of [['answer','Answer briefly.'],['repair','Clarify gently.'],['listen','Listen.'],['support','Support gently.']]){
  const required='X'.repeat(590)
  const out=coachLivePersonalityGuidance(required,{mode,style})
  assert.ok(out.startsWith(required)&&out.length<=620)
  assert.ok(out.includes(cue),mode)
 }
 const required='X'.repeat(601)
 const restricted=coachLivePersonalityGuidance(required,{mode:'support',style,humorAllowed:false,metaphorAllowed:false})
 assert.ok(restricted.startsWith(required)&&restricted.length<=620)
 assert.match(restricted,/No jokes\./)
 for(const personaId of ids)for(const locale of locales){
  const turn=coachPersonalityTurn({personaId,locale,stage:'reality',sessionSignature:true})
  assert.ok(turn.signatureDue&&turn.signatureReply)
  const signature=' Due once if still welcome: '+JSON.stringify(turn.signatureReply.text)+'.'
  const prefix='X'.repeat(619-signature.length)
  const limited=coachLivePersonalityGuidance(prefix,turn)
  assert.ok(limited.startsWith(prefix)&&limited.length<=620)
  assert.ok(!limited.includes(signature),personaId+' '+locale)
  assert.ok(limited.length>prefix.length)
  const roomy='Required consent and current stage.'
  assert.ok(coachLivePersonalityGuidance(roomy,turn).includes(signature))
 }
})

import {coachAdaptiveReaction} from '../lib/coaching/coach-adaptive-reaction.mjs'
test('adaptive reactions carry concrete behavior on existing Director paths without changing authority',()=>{
 const modes=['repair','answer','close','listen','contact','support','action','review','explore'];
 assert.equal(new Set(modes.map(m=>coachAdaptiveReaction(m))).size,9)
 for(const mode of modes){
  const style={warmth:4,directness:2,pace:'slow',depth:'light'};
  const mandatory='AUTHORIZED consent, evidence and stage. ';
  const turn={mode,style,humorAllowed:false,metaphorAllowed:false};
  const roomy=coachLivePersonalityGuidance(mandatory,turn);
  assert.ok(roomy.includes(coachAdaptiveReaction(mode)),mode)
  for(let n=0;n<=620;n++){
   const prefix='X'.repeat(n),out=coachLivePersonalityGuidance(prefix,turn);
   assert.ok(out.startsWith(prefix)&&out.length<=620,mode+' '+n)
  }
 }
 for(const x of [null,undefined,'__proto__','constructor','PRIVATE_SENTINEL'])assert.equal(coachAdaptiveReaction(x),'')
 for(const personaId of ids)for(const locale of locales){
  const distressed=coachPersonalityTurn({personaId,locale,stage:'action',empathy:mood('fear')});
  assert.equal(distressed.mode,'support')
  assert.equal(distressed.style.pace,'slow')
  assert.ok(coachPersonalityTurnGuidance(distressed).includes(coachAdaptiveReaction('support')))
  assert.ok(coachLivePersonalityGuidance('Required current stage.',distressed).includes(coachAdaptiveReaction('support')))
 }
})
const judgment=' Answer first: your character’s view + reason when invited; facts first.'
test('invited judgment never displaces the answer action and its no-humor/no-metaphor restrictions',()=>{
 for(const personaId of EXPECTED_PUBLIC_COACH_IDS)for(const locale of ['en','ru','es']){
  const turn=coachPersonalityTurn({personaId,locale,stage:'reality',interventionId:'answer_first'})
  assert.equal(turn.judgmentLiveGuidance,judgment)
  assert.equal(turn.humorAllowed,false)
  assert.equal(turn.metaphorAllowed,false)
  for(let n=0;n<=620;n++){
   const prefix='X'.repeat(n)
   const without=coachLivePersonalityGuidance(prefix,{...turn,judgmentLiveGuidance:''})
   const actual=coachLivePersonalityGuidance(prefix,turn)
   assert.ok(actual.startsWith(prefix)&&actual.length<=620)
   for(const cue of [' No jokes.',' No metaphors.'])if(without.includes(cue))assert.ok(actual.includes(cue),personaId+' '+locale+' '+n+' '+cue)
   if(actual.includes(judgment))assert.match(actual,/Answer briefly\.|Delivery: answer|Voice delivery: answer/)
  }
 }
})
test('roomy direct answer retains invited judgment; opening, profile, refusal and distress do not get it',()=>{
 const t=coachPersonalityTurn({personaId:'max',stage:'reality',interventionId:'answer_first'})
 const prefix='Consent and course.'
 assert.ok(coachLivePersonalityGuidance(prefix,t).includes(judgment))
 for(const extra of [{openingProgress:{completed:false}},{profileProgress:{}}])assert.ok(!withCoachLivePersonality({guidance:prefix,...extra},t).guidance.includes(judgment))
 for(const special of [{noAdvice:true},{interventionId:'respect_no'},{interventionId:'allow_close'},{empathy:{emotion:'fear',evidence:'explicit_current_self_report',certainty:'explicit'}}]){
  const q=coachPersonalityTurn({personaId:'max',stage:'reality',interventionId:'answer_first',...special})
  assert.ok(!coachLivePersonalityGuidance(prefix,q).includes(judgment))
 }
})
