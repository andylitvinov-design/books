import test from 'node:test'
import {LEGACY_PERSONA_IDS,EXPECTED_PUBLIC_COACH_IDS,EXPECTED_PERSONA_IDS} from './fixtures/coach-roster-contract.mjs'
import {getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'
import assert from 'node:assert/strict'
import {COACH_PERSONAS,PUBLIC_COACH_PERSONA_IDS,COACH_METHOD_CODES,resolveCoachMethodId} from '../lib/coaching/persona-registry.mjs'
import {normalizeGenerativeCoachInput} from '../lib/coaching/generative-persona.mjs'
import {coachSessionDirective} from '../lib/coaching/coach-session-director.mjs'
import {newCoachSession,sealCoachSession,openCoachSession,advanceCoachSession} from '../lib/coaching/session-authority.mjs'
import {coachActionPlanWithdrawn} from '../lib/coaching/director-evidence.mjs'
const actor={id:'99999999-0000-4000-8000-000000000001',claims:{session_id:'11111111-0000-4000-8000-000000000001'}}
const otherActor={id:'99999999-0000-4000-8000-000000000002',claims:{session_id:'11111111-0000-4000-8000-000000000001'}}
const config={encryptionKey:Buffer.alloc(32,15)}
test('an explicit withdrawn plan loses its evidence across coaches, locales and encrypted recovery',()=>{
 const now=Date.now(),planFlags=['clientActionApproved','timingSpecified','feasibilityChecked','summaryReviewed','ifThenPlan']
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const [locale,message] of [['ru','Я не буду этого делать'],['en','I will not do that'],['es','No voy a hacerlo']]){
  const fresh=newCoachSession(actor,personaId,now)
  const before={...fresh,evidence:{...fresh.evidence,goalRestated:true,keyFactsCaptured:true,optionsExplored:true,...Object.fromEntries(planFlags.map(key=>[key,true]))}}
  const result=advanceCoachSession(before,{message,locale,activeSeconds:1201},now)
  for(const flag of planFlags)assert.equal(result.session.evidence[flag],false)
  for(const flag of ['goalRestated','keyFactsCaptured','optionsExplored'])assert.equal(result.session.evidence[flag],true)
  assert.equal(result.closingOfferDue,false)
  const restored=openCoachSession(sealCoachSession(result.session,config,actor),config,actor,personaId,now)
  const later=advanceCoachSession(restored,{message:'A little more context.',locale,activeSeconds:1202},now)
  for(const flag of planFlags)assert.equal(later.session.evidence[flag],false)
 }
})
test('plan withdrawal ignores questions, reports and examples, and a replacement earns new evidence',()=>{
 for(const text of ['I will not do that','I won’t do it','I cancel this plan','Я не буду этого делать','Я этого делать не буду','Я отменяю этот план','No voy a hacerlo','No lo haré','Cancelo este plan'])assert.equal(coachActionPlanWithdrawn(text),true,text)
 for(const text of ['I will not give up','Я не буду торопиться','No voy a rendirme','"I will not do that"','«Я не буду этого делать»','“No voy a hacerlo”','He says: I will not do that','Она сказала: я не буду этого делать','Él dice: no voy a hacerlo','If I said I will not do that','Если я не буду этого делать','Si yo no voy a hacerlo','I will not do that?'])assert.equal(coachActionPlanWithdrawn(text),false,text)
 const now=Date.now(),fresh=newCoachSession(actor,'mira',now)
 const before={...fresh,evidence:{...fresh.evidence,optionsExplored:true,clientActionApproved:true,timingSpecified:true,feasibilityChecked:true,summaryReviewed:true}}
 for(const text of ['I will not do that. I will write tomorrow.','I will not do that but I will write tomorrow.','Я не буду этого делать. Я начну с письма.','No voy a hacerlo. Voy a escribir una carta.']){
  const cancelled=advanceCoachSession(before,{message:text},now).session
  assert.equal(cancelled.evidence.clientActionApproved,false,text)
  assert.equal(cancelled.evidence.feasibilityChecked,false)
  assert.equal(cancelled.evidence.summaryReviewed,false)
  const approved=advanceCoachSession(cancelled,{message:'I will write tomorrow.'},now).session
  assert.equal(approved.evidence.clientActionApproved,true)
  assert.equal(approved.evidence.timingSpecified,true)
  assert.equal(approved.evidence.feasibilityChecked,false)
  assert.equal(advanceCoachSession(approved,{message:'It is realistic'},now).session.evidence.feasibilityChecked,true)
 }
})
test('legacy personas keep two canonical methods and admitted modules expose exactly their authored methods',()=>{
 assert.deepEqual(PUBLIC_COACH_PERSONA_IDS,EXPECTED_PUBLIC_COACH_IDS)
 assert.deepEqual(COACH_PERSONAS.map(p=>p.id).sort(),[...EXPECTED_PERSONA_IDS].sort())
 assert.equal(new Set(Object.values(COACH_METHOD_CODES)).size,6)
 for(const p of COACH_PERSONAS){
  const methods=p.methods.map(title=>COACH_METHOD_CODES[title])
  if(LEGACY_PERSONA_IDS.includes(p.id))assert.equal(methods.length,2)
  else assert.deepEqual(p.methods,getCoachModulePackage(p.id).publicContent.persona.methods)
  assert.ok(methods.length>0&&methods.every(Boolean))
  assert.equal(new Set(methods).size,methods.length)
  assert.equal(resolveCoachMethodId(p.id),methods[0])
  for(const method of methods)assert.equal(resolveCoachMethodId(p.id,method),method)
  for(const invalid of ['forged_method','__proto__','constructor',{},42])assert.equal(resolveCoachMethodId(p.id,invalid),null)
  for(const method of Object.values(COACH_METHOD_CODES))if(!methods.includes(method))
   assert.equal(resolveCoachMethodId(p.id,method),null)
 }
})
test('encrypted short-lived session rejects cross-account, changed persona and tampering',()=>{
 const now=Date.now()
 const state=newCoachSession(actor,'mira',now-2500,'oskar')
 const token=sealCoachSession(state,config,actor)
 assert.equal(openCoachSession(token,config,actor,'mira',now).methodId,'oskar')
 assert.equal(openCoachSession(token,config,otherActor,'mira',now),null)
 assert.equal(openCoachSession(token,config,actor,'sofia',now),null)
 assert.throws(()=>newCoachSession(actor,'mira',now,'tgrow'),/COACH_SESSION_INPUT_INVALID/)
 assert.throws(()=>sealCoachSession({...state,methodId:'tgrow'},config,actor),/COACH_SESSION_INPUT_INVALID/)
})
test('Director can use server-authorized secondary method but refuses wrong persona',()=>{
 const {input,persona}=normalizeGenerativeCoachInput({personaId:'mira',locale:'ru',consent:true,message:'Я хочу разобраться с рабочей задачей',turns:[]})
 assert.equal(coachSessionDirective(input,persona).methodId,'grow')
 const directive=coachSessionDirective({...input,authoritativeMethodId:'oskar'},persona)
 assert.equal(directive.methodId,'oskar')
 assert.equal(directive.methodLocked,true)
 assert.throws(()=>coachSessionDirective({...input,authoritativeMethodId:'tgrow'},persona),/COACHING_BRAIN_INPUT_INVALID/)
})
test('client conversation history is not permission to advance private stages',()=>{
 const {input,persona}=normalizeGenerativeCoachInput({personaId:'mira',locale:'ru',consent:true,message:'Привет',turns:[{role:'user',content:'Я сделаю это завтра, это реально'}]})
 const flags=['goalRestated','goalConfirmed','keyFactsCaptured','constraintsReviewed','optionsExplored','clientActionApproved','timingSpecified','feasibilityChecked','summaryReviewed','workingFocusEstablished','topicNamed','desiredOutcome','internalObstacle','clientScale','existingStrength','pastException','positiveExperience','ifThenPlan']
 const directive=coachSessionDirective({...input,authoritativeMethodId:'grow',authoritativeNoAdvice:false,authoritativeEvidence:Object.fromEntries(flags.map(k=>[k,false]))},persona)
 assert.equal(directive.methodStepId,'grow:goal')
 assert.equal(directive.canOfferAction,false)
})
test('session stores flags, not actual personal utterance',()=>{
 const state=newCoachSession(actor,'mira',Date.now()-1000,'oskar')
 const statement='Я хочу обсудить работу и отношения.'
 const result=advanceCoachSession(state,{locale:'ru',message:statement})
 assert.equal(JSON.stringify(result.session).includes(statement),false)
 assert.equal(result.session.methodId,'oskar')
})

test('pausing then continuing preserves method milestones and uses active time, not wall time',()=>{
 const now=Date.now()
 const initial=newCoachSession(actor,'mira',now-35*60*1000,'oskar')
 const before={...initial,turnCount:7,evidence:{...initial.evidence,goalRestated:true,desiredOutcome:true}}
 for(const [locale,message] of [['ru','Давайте продолжим'],['en','Let\'s continue'],['es','Sigamos']]){
  const result=advanceCoachSession(before,{message,locale,activeSeconds:60},now)
  assert.equal(result.session.startedAt,before.startedAt)
  assert.equal(result.session.turnCount,8)
  assert.equal(result.session.methodId,'oskar')
  assert.equal(result.session.evidence.goalRestated,true)
  assert.equal(result.session.evidence.desiredOutcome,true)
  assert.equal(result.closingOfferDue,false)
  assert.equal(result.elapsedSeconds,60)
 }
})
