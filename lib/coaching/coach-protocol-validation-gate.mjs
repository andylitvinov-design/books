// Protocol Validation Gate — deterministic server-side reducer; no model calls.
// A trusted transport/storage adapter must establish delivery, final input and
// durable ACK. This module alone is not a persistence or provider integration.
import {parseProtocolRating} from './protocol-rating.mjs'
import {isDialogueRepairControl,isDialogueRepairUncertain,protocolFieldNeedsDetail,protocolFieldRepairReason} from './coach-dialogue-clarification.mjs'
import {coachProtocolEvidenceVeto} from './coach-protocol-relevance.mjs'
import {TAROT_REQUEST_FIELD_ID} from './coach-tarot-session-id.mjs'
import {clarityScenarioEvidenceAllowed,clarityScenarioEvidenceSource} from './clarity-course-scenarios.mjs'
export function protocolAnswerClass(value){
 if(typeof value!=='string'||!value.trim()||value.length>1200)return 'invalid'
 const s=value.trim().normalize('NFKC').replace(/\s+/gu,' ').replace(/[.!¡]+$/gu,'').trim()
 if(/^(?:skip(?: this question)?|i (?:prefer not to|don't want to) answer|пропустим(?: этот вопрос)?|пропустить(?: вопрос)?|не хочу отвечать|не буду отвечать|omitir(?: la pregunta)?|prefiero no responder|no quiero responder)$/iu.test(s))return 'skip'
 if(/^(?:yes|yes,? (?:correct|exactly|that's right)|correct|exactly|that's right|да|да,? (?:верно|правильно|точно|всё верно)|верно|правильно|точно|sí|sí,? (?:correcto|exacto|así es)|correcto|exacto|así es)$/iu.test(s))return 'affirm'
 if(/^(?:no|no,? (?:that's wrong|incorrect)|нет|нет,? (?:неверно|не так|неправильно)|неверно|не так|no,? (?:incorrecto|no es así))$/iu.test(s))return 'deny'
 if(/[?¿？]/u.test(s)||/^(?:repeat|say (?:it |that )?again|i (?:didn't|can't) hear|пожалуйста повторите|повтори(?:те)?|не расслышал[аи]?|не слышно|ещ[её] раз|otra vez|rep(?:ite|ita)|no (?:oí|escuché))(?:$|[\s,:])/iu.test(s))return 'control'
 if(/^(?:maybe|i (?:do not|don't) know|not sure|perhaps|okay|ok|sure|возможно|может быть|не знаю|не уверен[а]?|наверное|хорошо|ага|ну да|quizás|tal vez|no sé|no estoy segur[oa]|vale)(?:$|[\s,:])/iu.test(s)||/^(?:yes|да|sí|no|нет)\s*[,—-]?\s+(?:but|но|pero)\b/iu.test(s)||/^(?:да|нет)\s*[,—-]?\s+но(?:\s|$)/iu.test(s))return 'ambiguous'
 if(/^[“«"„]/u.test(s)||/^(?:he|she|they|my \w+)\s+(?:said|says|told me)|^(?:он|она|они|моя мама|мой друг)\s+(?:сказал[аи]?|говорит)|^(?:él|ella|ellos|mi \w+)\s+(?:dijo|dice)/iu.test(s))return 'ambiguous'
 if(/(?:sk-or-v1-|github_pat_|-----BEGIN .+ PRIVATE KEY-----|Bearer\s+[A-Za-z0-9._-]{24,})/iu.test(s))return 'invalid'
 if(isDialogueRepairControl(value)||coachProtocolEvidenceVeto(value))return 'control'
 if(isDialogueRepairUncertain(value))return 'ambiguous'
 return 'candidate'
}

// The subject of a Tarot reading can itself be a question. Classify its
// wording without the boundary punctuation, retaining the literal source for
// the echo and explicit confirmation. This never grants generic fact status.
export function isTarotRequestQuestion(fieldId,text){
 if(fieldId!==TAROT_REQUEST_FIELD_ID||typeof text!=='string'||text.length>1200)return false
 const body=text.trim().match(/^¿?([^¿?？\r\n]+)[?？]$/u)?.[1].trim()
 if(!body||body.split(/\s+/u).filter(word=>/\p{L}/u.test(word)).length<2)return false
 if(/^(?:(?:can|could|would) you (?:please )?(?:repeat|clarify)|puedes? (?:repetir|aclarar)|мож(?:ете|ешь) (?:повторить|уточнить))(?:\s|$)/iu.test(body))return false
 return protocolAnswerClass(body)==='candidate'
}

// A method permission is a separate, question-bound decision. An open-ended
// coaching answer still cannot be verified by a bare yes/no.
export function coachMethodConsentDecision(value){
 const kind=protocolAnswerClass(value);
 if(kind==='affirm')return 'accepted';
 if(kind==='deny')return 'declined';
 if(kind==='skip')return 'deferred';
 const text=typeof value==='string'?value.trim().normalize('NFKC').replace(/[.!]+$/gu,'').trim():'';
 if(/^(?:i agree|yes,? i agree|yes,? let'?s (?:do it|try)|let'?s (?:do it|try)|да,? соглас(?:ен|на)|соглас(?:ен|на)|да,? давайте попробуем|sí,? acepto|acepto|sí,? probemos)$/iu.test(text))return 'accepted';
 if(/^(?:not now|later|maybe later|не сейчас|позже|может быть позже|ahora no|más tarde|quizás más tarde)$/iu.test(text))return 'deferred';
 return null;
}

// One deterministic result for field validation. A valid format is not
// proof of delivery, factual truth, consent to another field, or durable save.
// Retain the established v1 acceptance rules for historical event replay.
export function validateCoachProtocolFieldAnswer(field,text,{recognitionUncertain=false,relevance='unknown',explicitFieldEntry=false,confirmation=false,formatMismatch=false}={}){
 const question=!confirmation&&!explicitFieldEntry&&field?.kind==='text'&&isTarotRequestQuestion(field.id,text)
 const kind=question?'candidate':protocolAnswerClass(text),mismatch=relevance==='mismatch'
 const invalid=options=>({status:'repair',reason:protocolFieldRepairReason({text,mismatch,...options})})
 if(recognitionUncertain)return invalid({rejected:true})
 if(!field||typeof field.id!=='string'||!['text','rating','choice','consent','review'].includes(field.kind))return {status:'repair',reason:'format'}
 const quote=typeof text==='string'?text.trim():''
 if(confirmation||field.kind==='review'){
  if(kind==='affirm'&&!mismatch)return {status:'confirmed',method:confirmation?'explicit_verbal_confirmation':'explicit_review_acceptance',value:'accepted',quote}
  if(kind==='skip')return {status:'skipped',method:'explicit_skip',value:null,quote}
  if(kind==='deny'&&confirmation)return {status:'repair',reason:'correction'}
  return invalid({})
 }
 if(field.kind==='consent'){
  const decision=mismatch?null:coachMethodConsentDecision(text)
  return decision?{status:'confirmed',method:'explicit_method_consent',value:decision,quote}:invalid({formatMismatch:true})
 }
 if(kind==='skip')return {status:'skipped',method:'explicit_skip',value:null,quote}
 if(kind!=='candidate'||mismatch||field.kind==='text'&&!explicitFieldEntry&&protocolFieldNeedsDetail(field.id,text))
  return invalid({incomplete:true,formatMismatch})
 if(field.kind==='rating'){
  const rating=parseProtocolRating(quote,{min:field.min,max:field.max})
  return rating===null?invalid({formatMismatch:true}):{status:'confirmed',method:'automatic_format',value:rating,quote}
 }
 if(field.kind==='choice'){
  const value=Array.isArray(field.options)?field.options.find(v=>v===quote):undefined
  return value===undefined?invalid({formatMismatch:true}):{status:'confirmed',method:'automatic_format',value,quote}
 }
 if(explicitFieldEntry)return {status:'confirmed',method:'explicit_field_entry',value:quote,quote}
 return {status:'candidate',quote,value:quote}
}

// A trusted, replayed pending field owns the repair. No rejected answer,
// candidate quote, account identifier, or consent is present in the request.
export function coachProtocolPendingRepair(state){
 const p=state?.pending
 if(p?.phase!=='clarify'||!p.fieldId)return null
 const field=state.fields?.find(f=>f.id===p.fieldId)
 if(!field)return null
 const reason=p.repairReason||'recognition',history=Array.isArray(state.history)?state.history:[]
 const reset=history.findLastIndex(e=>e.fieldId===p.fieldId&&['reopen','save_ack'].includes(e.type))
 const issues=history.slice(reset+1).filter(e=>e.fieldId===p.fieldId&&e.type==='issue').length
 return {fieldId:field.id,reason,action:reason==='stop'?'stop':issues>=2?'leave_open':'clarify',attempt:Math.max(0,issues-1)}
}

function validGateId(value){return typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/u.test(value)}

function gateError(){throw Error('COACH_PROTOCOL_GATE_INVALID')}

export function createCoachProtocolGate({sessionId,courseSessionId,fields}){
 if(!validGateId(sessionId)||!validGateId(courseSessionId)||!Array.isArray(fields)||!fields.length||fields.length>64)gateError()
 const definitions=fields.map(f=>{
  if(!f||!validGateId(f.id)||!['text','rating','choice','consent','review'].includes(f.kind))gateError()
  if(f.kind==='rating'&&(!Number.isInteger(f.min)||!Number.isInteger(f.max)||f.min>f.max||f.min<0||f.max>100))gateError()
  if(f.kind==='choice'&&(!Array.isArray(f.options)||!f.options.length||f.options.length>20||f.options.some(v=>typeof v!=='string'||!v.trim()||v.length>100)||new Set(f.options).size!==f.options.length))gateError()
  if(f.requiresConsent!==undefined&&!validGateId(f.requiresConsent))gateError()
  if(f.requiresConfirmed!==undefined&&(!Array.isArray(f.requiresConfirmed)||!f.requiresConfirmed.length||f.requiresConfirmed.length>64||f.requiresConfirmed.some(id=>!validGateId(id))||new Set(f.requiresConfirmed).size!==f.requiresConfirmed.length))gateError()
  if(f.kind==='review'&&(!Array.isArray(f.reviewOf)||!f.reviewOf.length||f.reviewOf.length>64||f.reviewOf.some(id=>!validGateId(id))||new Set(f.reviewOf).size!==f.reviewOf.length))gateError()
  if(f.kind!=='review'&&f.reviewOf!==undefined)gateError()
  return {id:f.id,kind:f.kind,...(f.kind==='review'?{reviewOf:[...f.reviewOf]}:{}),...(f.kind==='rating'?{min:f.min,max:f.max}:f.kind==='choice'?{options:[...f.options]}:{}),...(f.requiresConsent!==undefined?{requiresConsent:f.requiresConsent}:{}),...(f.requiresConfirmed!==undefined?{requiresConfirmed:[...f.requiresConfirmed]}:{})}
 })
 if(new Set(definitions.map(f=>f.id)).size!==definitions.length||definitions.some((f,i)=>(f.requiresConsent&&!definitions.slice(0,i).some(p=>p.id===f.requiresConsent&&p.kind==='consent'))||(f.kind==='review'&&f.reviewOf.some(id=>!definitions.slice(0,i).some(p=>p.id===id&&p.kind!=='review')))||(f.requiresConfirmed?.some(id=>!definitions.slice(0,i).some(p=>p.id===id)))))gateError()
 return {version:'hh-coach-protocol-gate-v1',sessionId,courseSessionId,fields:definitions,revision:0,pending:null,accepted:{},history:[],lastEvent:null}
}

const fieldAllowed=(state,field)=>(!field.requiresConsent||(state.accepted[field.requiresConsent]?.status==='confirmed'&&state.accepted[field.requiresConsent]?.method==='explicit_method_consent'&&state.accepted[field.requiresConsent]?.value==='accepted'))&&
 (!field.requiresConfirmed||field.requiresConfirmed.every(id=>state.accepted[id]?.status==='confirmed'))&&
 (field.kind!=='review'||field.reviewOf.some(id=>state.accepted[id]?.status==='confirmed'))&&
 clarityScenarioEvidenceAllowed(state.courseSessionId,field.id,id=>state.accepted[id]);

export function coachProtocolGateNext(state){
 if(state.pending)return {fieldId:state.pending.fieldId,phase:state.pending.phase}
 const field=state.fields.find(f=>!Object.hasOwn(state.accepted,f.id)&&fieldAllowed(state,f))
 return field?{fieldId:field.id,phase:'issue'}:null
}

export function transitionCoachProtocolGate(state,event){
 // INTERNAL SERVER ADAPTER CONTRACT ONLY: never pass untrusted browser/model
 // event objects, history, delivery claims, or ACKs straight into this reducer.
 if(!state||state.version!=='hh-coach-protocol-gate-v1'||!event||event.sessionId!==state.sessionId||event.courseSessionId!==state.courseSessionId||!validGateId(event.id)||!validGateId(event.coachId))gateError()
 const serialized=JSON.stringify(event)
 if(state.lastEvent?.id===event.id){if(state.lastEvent.serialized!==serialized)gateError();return state}
 if(event.expectedRevision!==state.revision||state.history.some(e=>e.id===event.id)||state.history.length>=2048)gateError()
 const next=JSON.parse(JSON.stringify(state)),p=next.pending
 const field=next.fields.find(f=>f.id===event.fieldId)
 if(!field)gateError()
 const requirePending=(phase)=>{if(!p||p.fieldId!==field.id||p.questionId!==event.questionId||p.phase!==phase||!fieldAllowed(next,field))gateError()}
 const toSave=(status,method,quote,value,sourceId,confirmationId=null)=>{next.pending={...p,phase:'awaiting_save',candidate:{status,method,quote,value,sourceId,confirmationId,coachId:event.coachId,receipt:event.id}}}
 const clarify=reason=>{next.pending={...p,phase:'clarify',candidate:null,repairReason:reason}}
 switch(event.type){
  case 'issue':{
   const target=coachProtocolGateNext(next)
   if(!target||target.fieldId!==field.id||!['issue','clarify'].includes(target.phase)||!validGateId(event.questionId)||next.history.some(e=>e.type==='issue'&&e.questionId===event.questionId))gateError()
   next.pending={fieldId:field.id,questionId:event.questionId,phase:'awaiting_delivery',coachId:event.coachId}
   break
  }
  case 'delivery':{
   requirePending('awaiting_delivery')
   if(event.final!==true||event.interrupted===true){clarify('recognition');break}
   if(!validGateId(event.deliveryId))gateError()
   next.pending={...p,phase:'awaiting_answer',deliveryId:event.deliveryId};break
  }
  case 'answer':{
   requirePending('awaiting_answer')
   if(event.deliveryId!==p.deliveryId||event.final!==true||!validGateId(event.turnId)||next.history.some(e=>e.turnId===event.turnId))gateError()
   const result=validateCoachProtocolFieldAnswer(field,event.text,event)
   if(result.status==='repair'){clarify(result.reason);break}
   if(result.status==='skipped'){toSave('skipped_by_client',result.method,result.quote,null,event.turnId);break}
   if(result.status==='confirmed'){toSave('confirmed',result.method,result.quote,result.value,event.turnId);break}
   next.pending={...p,phase:'awaiting_echo',candidate:{quote:result.quote,sourceId:event.turnId,coachId:event.coachId}};break
  }
  case 'echo_delivery':{
   requirePending('awaiting_echo')
   if(event.final!==true||event.interrupted===true||event.quote!==p.candidate.quote){next.pending={...p,phase:'awaiting_echo'};break}
   if(!validGateId(event.deliveryId)||event.deliveryId===p.deliveryId)gateError()
   next.pending={...p,phase:'awaiting_confirmation',echoDeliveryId:event.deliveryId};break
  }
  case 'confirmation':{
   requirePending('awaiting_confirmation')
   if(event.deliveryId!==p.echoDeliveryId||event.final!==true||!validGateId(event.turnId)||next.history.some(e=>e.turnId===event.turnId))gateError()
   const result=validateCoachProtocolFieldAnswer(field,event.text,{...event,confirmation:true})
   if(result.status==='confirmed'){toSave('confirmed','explicit_verbal_confirmation',p.candidate.quote,p.candidate.quote,p.candidate.sourceId,event.turnId);break}
   if(result.status==='skipped'){toSave('skipped_by_client','explicit_skip',result.quote,null,event.turnId);break}
   clarify(result.reason);break
  }
  case 'owner_batch':{
   requirePending('awaiting_delivery')
   if(!Array.isArray(event.facts)||event.facts.length<2||event.facts.length>3||
      new Set(event.facts.map(f=>f.fieldId)).size!==event.facts.length||
      !validGateId(event.sourceId)||!validGateId(event.confirmationId)||!Number.isSafeInteger(event.durableRevision)||event.durableRevision<1||
      next.history.some(e=>e.durableRevision>=event.durableRevision))gateError()
   for(const {fieldId,quote,decision='confirm',value} of event.facts){
    const definition=next.fields.find(f=>f.id===fieldId)
    if(!definition||definition.kind!=='text'||definition.requiresConsent||!fieldAllowed(next,definition)||
      Object.hasOwn(next.accepted,fieldId)||protocolAnswerClass(quote)!=='candidate'||
      !['confirm','correct','skip'].includes(decision)||decision==='correct'&&protocolAnswerClass(value)!=='candidate')gateError()
    next.accepted[fieldId]={fieldId,status:decision==='skip'?'skipped_by_client':'confirmed',method:'owner_batch',
     decision,sourceQuote:quote,quote:decision==='skip'?'':value??quote,value:decision==='skip'?null:value??quote,sourceId:event.sourceId,
     confirmationId:event.confirmationId,coachId:event.coachId,questionId:p.questionId,ackId:event.id,durableRevision:event.durableRevision}
   }
   next.pending=null;break
  }
  case 'save_ack':{
   requirePending('awaiting_save')
   if(event.receipt!==p.candidate.receipt||!Number.isInteger(event.durableRevision)||event.durableRevision<1)gateError()
   const last=next.history.filter(e=>e.type==='save_ack'||e.type==='owner_batch').at(-1)
   if(last&&event.durableRevision<=last.durableRevision)gateError()
   next.accepted[field.id]={...p.candidate,fieldId:field.id,questionId:p.questionId,durableRevision:event.durableRevision,ackId:event.id}
   next.pending=null;break
  }
  case 'continue_pending':{
   // A new coach/device must not inherit an unverified echo as a fresh answer.
   // Keep the prior transcript and accepted fields; reissue only the pending field.
   if(event.explicitContinuation!==true||!p||p.fieldId!==field.id||p.phase==='awaiting_save'||!fieldAllowed(next,field))gateError()
   next.pending={fieldId:field.id,questionId:null,phase:'clarify',coachId:event.coachId};break
  }
  case 'reopen':{
   // An explicitly client-requested correction revokes the active projection
   // immediately; prior accepted evidence remains in append-only history.
   if(!fieldAllowed(next,field)||!Object.hasOwn(next.accepted,field.id)||!validGateId(event.turnId)||event.explicitCorrection!==true||p?.phase==='awaiting_save'||next.history.some(e=>e.turnId===event.turnId))gateError()
   delete next.accepted[field.id]
   // Reopening a wheel decision invalidates its dependent measurements;
   // reopening a source invalidates reviews of that source. Keep history.
   // Invalidate dependent consent and confirmed-value chains (e.g. paired ratings).
   // Historical evidence remains in the append-only history.
   const revoked=new Set([field.id]);let added=true
   while(added){added=false;for(const f of next.fields){if((f.requiresConsent&&revoked.has(f.requiresConsent)||f.requiresConfirmed?.some(id=>revoked.has(id)))&&!revoked.has(f.id)){revoked.add(f.id);added=true}}}
   for(const id of revoked)delete next.accepted[id]
   for(const f of next.fields)if(clarityScenarioEvidenceSource(next.courseSessionId,f.id)===field.id)delete next.accepted[f.id]
   for(const review of next.fields)if(review.kind==='review'&&
      (review.reviewOf.some(id=>revoked.has(id))||review.requiresConsent===field.id||field.kind==='consent'))delete next.accepted[review.id]
   next.pending={fieldId:field.id,questionId:null,phase:'clarify',coachId:event.coachId};break
  }
  default:gateError()
 }
 next.revision++
 next.history.push({...event,serialized:undefined})
 next.lastEvent={id:event.id,serialized}
 return next
}

export function courseAnswerVerificationAdvisory(kind){
 if(kind==='skip')return ' Client explicitly requests a skip; respect it. No invented answer; keep status open until the application acknowledges the skip.'
 if(kind==='candidate')return ' Check the current field against the actual client words; reflect only the possible answer and ask one specific confirmation if uncertain. Do not jump to the next checkpoint or claim a save. If the answer is incomplete, contradictory or mismatched, narrow the question rather than extracting a guess. Preserve the exact scale for any rating.'
 return ' The current field is unresolved. Acknowledge kindly and clarify only this same field once, with one concrete question; listen. For ratings ask for one value on the exact scale without suggesting a score. Do not infer, save or advance as confirmed. Respect refusal, safety and voluntary skip; if still unclear, leave it open.'
}
