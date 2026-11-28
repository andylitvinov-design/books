import 'server-only'
import {randomUUID} from 'node:crypto'
import {AppError,onlyKeys,requireUUID} from '../assessments/contracts.js'
import {withMyCoachAcquaintance} from './personal-coaching.js'
import {coachingGroqConfig,verifiedGroqCoachingReply} from '../coaching/groq-coach-provider.mjs'
import {geminiCoachTtsConfig} from '../coaching/gemini-coach-tts.mjs'
import {coachContextPolicy} from '../coaching/context-cloud-policy.mjs'
import {getCoachPersona,localCoachText} from '../coaching/persona-registry.mjs'
import {coachDialoguePolicy,unsolicitedCoachExitOffer} from '../coaching/unified-coach-policy.mjs'
import {normalizeCoachingBrainInput,coachingBrainSafety,classifyCoachingResistance,coachingBrainBoundary} from '../personal-coaching/coaching-brain.mjs'
import {understandCoachingTurn} from '../personal-coaching/coaching-turn-understanding.mjs'
import {coachOpeningNameCandidate} from '../coaching/coach-opening-protocol.mjs'
import {coachProtocolEvidenceVeto} from '../coaching/coach-protocol-relevance.mjs'
import {buildCoachPersonalityCoreInstruction} from '../coaching/coach-personality-core.mjs'
import {buildCoachBiographyInstruction} from '../coaching/coach-biographies.mjs'
import {buildCoachMatrixInstruction} from '../coaching/coach-personality-matrix.mjs'
import {coachLooksLikeProtocolText,coachReviewableStreamReply} from '../coaching/coach-stream-format.mjs'
import {ACQUAINTANCE_QUESTIONS,ACQUAINTANCE_FIELDS,ACQUAINTANCE_STAGE_QUESTION_IDS,acquaintanceClock,acquaintanceStageAt,createAcquaintanceSessionProtocol,advanceAcquaintanceProtocolStage,issueAcquaintanceProtocolQuestion,checkAcquaintanceProtocolAnswer,markAcquaintanceProtocolReview,acquaintanceStageQuestions,applyReviewedAcquaintance,projectAcquaintanceProfile} from '../coaching/coach-acquaintance.mjs'
import {planAcquaintanceReaction} from '../coaching/coach-acquaintance-reaction.mjs'

const langs=['en','ru','es'], schema='hh-acquaintance-store-v1'
const acquaintancePolicy=Object.freeze({version:'hh-acquaintance-groq-disclosure-v1',notices:Object.freeze({"en":"Your messages and recent conversation are sent to Groq’s free AI service to generate coach replies. This route uses the owner-confirmed Groq Zero Data Retention setting; avoid highly sensitive details. When you speak, audio is sent to Groq Whisper for transcription and is not saved in your account. Your profile is stored encrypted in your private account only after you review and approve each item. Google Gemini Free voice playback is optional and requires separate consent; Google may use Free-tier content to improve its products. You can use text only and revoke future sharing in account settings.","ru":"Ваши сообщения и недавний контекст разговора передаются бесплатному AI-сервису Groq для формирования ответов коуча. Для этого маршрута используется подтверждённая владельцем настройка Groq Zero Data Retention; не сообщайте крайне чувствительные сведения. При голосовом общении аудио отправляется в Groq Whisper для распознавания и не сохраняется в вашем аккаунте. Профиль хранится в зашифрованном виде в вашем личном аккаунте только после проверки и подтверждения каждого пункта. Голосовое озвучивание через Google Gemini Free необязательно и требует отдельного согласия; Google может использовать данные бесплатного тарифа для улучшения продуктов. Можно общаться только текстом; разрешение на будущую передачу можно отозвать в настройках аккаунта.","es":"Tus mensajes y el contexto reciente se envían al servicio gratuito de IA de Groq para generar las respuestas del coach. Esta ruta usa la configuración Groq Zero Data Retention confirmada por el propietario; evita compartir datos muy sensibles. Al hablar, el audio se envía a Groq Whisper para su transcripción y no se guarda en tu cuenta. El perfil se almacena cifrado en tu cuenta privada solo después de revisar y aprobar cada elemento. La voz de Google Gemini Free es opcional y requiere un consentimiento separado; Google puede usar contenido del nivel gratuito para mejorar sus productos. Puedes usar solo texto y revocar futuras transferencias en la configuración de tu cuenta."}})})
const empty=()=>({schema,profile:null,encounter:null,skipped:[]})
const invalid=(status=400)=>new AppError('MY_COACH_ACQUAINTANCE_INVALID',status)
const stateOf=raw=>{if(raw===null)return empty();if(raw?.schema!==schema)throw invalid(503);return raw}
const pick=(l,en,ru,es)=>({en,ru,es})[l]
const cap=600, maxTurns=10
const qById=id=>ACQUAINTANCE_QUESTIONS.find(q=>q.id===id)
const priorReply=(e,turnId)=>{const index=e.turns.findIndex(t=>t.id===turnId&&t.role==='user');const next=index>=0?e.turns[index+1]:null;return next?.role==='assistant'?next.content:''}
function provider(env){
 if(env.HH_COACH_ACQUAINTANCE_ENABLED!=='true')return null
 const config=coachingGroqConfig(env)
 return config?{config,policy:acquaintancePolicy}:null
}
function approved(config,consent,e){
 if(!config||consent?.memory_enabled!==true||consent?.third_party_inference_enabled!==true||consent?.sensitive_enabled!==true||
    (e&&(e.policyVersion!==config.policy.version||Number(consent.revision)!==e.consentRevision)))
   throw new AppError('MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',403)
}
function current(raw,id){
 const s=stateOf(raw),e=s.encounter
 if(!e||e.id!==id)throw new AppError('MY_COACH_ACQUAINTANCE_ENCOUNTER_CHANGED',409)
 return {s,e}
}
function coverage(profile,e,skipped=[]){
 const result={}
 for(const field of ACQUAINTANCE_FIELDS){
  const row=profile?.fields?.[field]
  result[field]=row?.status||(skipped.includes(field)?'skipped':'unknown')
  if(e?.asked?.includes(field)&&result[field]==='unknown')result[field]='candidate'
 }
 return result
}
function nextQuestion(profile,e,now=Date.now(),{ignorePending=false}={}){
 const stage=acquaintanceStageAt(e.startedAt,now)
 if(!stage.mayAsk||stage.id==='review'||(!ignorePending&&(e.protocol?.currentQuestion?.status==='awaiting_answer'||e.protocol?.currentQuestion?.status==='needs_clarification')))return null
 const alreadyAsked=new Set(e.protocol?.stages?.flatMap(x=>x.questionIds)||[])
 const saved=new Set(ACQUAINTANCE_FIELDS.filter(field=>profile?.fields?.[field]?.status==='confirmed'))
 const checked=new Set((e.protocol?.answers||[]).filter(a=>['needs_review','confirmed_by_client','skipped_by_client','unresolved','not_explored'].includes(a.status)).map(a=>a.field))
 const skipped=new Set([...(e.skipped||[]),...(profile?.skipped||[])])
 const bank=acquaintanceStageQuestions(stage.id)
 const candidate=bank.find(q=>!alreadyAsked.has(q.id)&&!saved.has(q.field)&&!checked.has(q.field)&&!skipped.has(q.field))
 return candidate?{id:candidate.id,field:candidate.field,question:candidate.question[e.locale]}:null
}
function view(s,now=Date.now()){
 const e=s.encounter
 const protocol=e?.protocol
 return {profileRevision:s.profile?.revision||0,profile:projectAcquaintanceProfile(s.profile,{shareApproved:true,allowedFields:ACQUAINTANCE_FIELDS}),
  encounter:e?{id:e.id,personaId:e.personaId,locale:e.locale,deadlineAt:e.startedAt+180000,
   phase:e.closed?'ended':acquaintanceClock(e.startedAt,Math.max(now,e.startedAt)).phase,
   turns:e.turns,candidates:e.candidates,pending:Boolean(e.pending),revision:e.revision,
   protocol:protocol?{version:protocol.version,revision:protocol.revision,activeStageId:protocol.activeStageId,
    stages:protocol.stages.map(({id,index,status,openedAt,closedAt,questionIds,answerIds})=>({id,index,status,openedAt,closedAt,questionIds,answerIds})),
    currentQuestion:protocol.currentQuestion?{questionId:protocol.currentQuestion.questionId,field:protocol.currentQuestion.field,stageId:protocol.currentQuestion.stageId,status:protocol.currentQuestion.status,attempt:protocol.currentQuestion.attempt||0}:null,
    answers:protocol.answers.map(({id,questionId,field,stageId,status,checkStatus,checkedAt,evidenceQuote,normalizedValue,clarificationQuestion,attempt})=>({id,questionId,field,stageId,status,checkStatus,checkedAt,evidenceQuote,normalizedValue,clarificationQuestion,attempt}))}:null}:null}
}
export function myCoachAcquaintanceAvailability(env=process.env){
 const p=provider(env);return {available:Boolean(p),policy:p?.policy||null,ttsAvailable:Boolean(geminiCoachTtsConfig(env,'gemini_tts_free')),
  speechAvailable:env.HH_AUDIO_STT_FREE_CONFIRMED==='true'&&env.HH_FIRST_VIDEO_GROQ_FREE_CONFIRMED==='true'&&Boolean(env.HH_FIRST_VIDEO_GROQ_API_KEY)}
}
export async function readMyCoachAcquaintance(config,actor,env=process.env){
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>({...myCoachAcquaintanceAvailability(env),
  ...(consent?.memory_enabled===true?view(stateOf(raw)):{profileRevision:0,profile:[],encounter:null}),
  memoryEnabled:consent?.memory_enabled===true,
  memoryConsent:{memory_enabled:consent?.memory_enabled===true,sensitive_enabled:consent?.sensitive_enabled===true,third_party_inference_enabled:consent?.third_party_inference_enabled===true,revision:Number(consent?.revision||0)},
  inferenceAllowed:consent?.memory_enabled===true&&consent?.third_party_inference_enabled===true&&consent?.sensitive_enabled===true}),{allowReadWithoutConsent:true})
}
export async function startMyCoachAcquaintance(config,actor,input,env=process.env){
 onlyKeys(input,['action','personaId','locale','accepted','privateSave','reuseProfile','policyVersion','operationId'])
 requireUUID(input.operationId)
 const p=provider(env)
 if(!p||input.policyVersion!==p.policy.version||input.accepted!==true||input.privateSave!==true||typeof input.reuseProfile!=='boolean')
  throw new AppError('MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',403)
 const persona=getCoachPersona(input.personaId)
 if(!persona||persona.id!==input.personaId||!langs.includes(input.locale))throw invalid()
 return withMyCoachAcquaintance(config,actor,(raw,{consent,displayName})=>{
  approved(p,consent);const s=stateOf(raw),previous=s.encounter,now=Date.now()
  if(previous?.id===input.operationId)return {record:s,value:view(s,now)}
  if(previous&&!previous.closed&&now<previous.startedAt+180000)throw new AppError('MY_COACH_ACQUAINTANCE_ACTIVE',409)
  if(previous?.candidates?.length&&!previous.reviewed)throw new AppError('MY_COACH_ACQUAINTANCE_REVIEW_REQUIRED',409)
  const e={id:input.operationId,personaId:input.personaId,locale:input.locale,startedAt:now,closed:false,reviewed:false,revision:0,
   consentRevision:Number(consent.revision),policyVersion:p.policy.version,reuseProfile:input.reuseProfile,turns:[],asked:[],candidates:[],pending:null,
   protocol:createAcquaintanceSessionProtocol({protocolId:input.operationId,startedAt:now,locale:input.locale})}
  const l=e.locale,known=input.reuseProfile?s.profile:null
  const name=known?.fields?.preferred_name?.status==='confirmed'?known.fields.preferred_name.value:''
  if(name)e.asked.push('preferred_name')
  const q=nextQuestion(known,e,now)
  // The first greeting is entirely first-party, not a model call.
  const greeting=pick(l,'Hello! I am '+localCoachText(persona.name,l)+', an AI coach.','Здравствуйте! Я '+localCoachText(persona.name,l)+', AI-коуч.','¡Hola! Soy '+localCoachText(persona.name,l)+', un coach de IA.')
  const intro=name?pick(l,' Nice to meet you, '+name+'.',' Приятно познакомиться, '+name+'.',' Un gusto, '+name+'.'):''
  const knownFields=input.reuseProfile?projectAcquaintanceProfile(known,{shareApproved:true,allowedFields:['life_context','priorities','support_preferences']}):[]
  const recap=knownFields.length?pick(l,' You previously shared: ',' Вы ранее рассказали: ',' Antes compartiste: ')+knownFields.slice(0,1).map(x=>x.value).join(' ')+' .':''
  const first=q
  const question=first?.question?.[l]||first?.question||pick(l,'What would you like to tell me today?','Что вам хотелось бы рассказать сегодня?','¿Qué te gustaría contarme hoy?')
  const assistantTurnId=randomUUID()
  if(first){e.asked.push(first.field);e.protocol=issueAcquaintanceProtocolQuestion(e.protocol,{questionId:first.id,assistantTurnId,issuedAt:now})}
  e.turns.push({id:assistantTurnId,role:'assistant',content:greeting+intro+recap+' '+question,questionId:first?.id||null})
  s.encounter=e;return {record:s,value:view(s,now)}
 },{write:true})
}
function parseReply(raw,plan,q,locale){
 let obj
 try{obj=JSON.parse(coachReviewableStreamReply(raw))}catch{throw invalid(503)}
 const message=typeof obj?.message==='string'?obj.message.trim():''
 if(!message||message.length>700||/[\u0000-\u001f\u007f]/u.test(message)||coachLooksLikeProtocolText(message)||unsolicitedCoachExitOffer(message))
  throw invalid(503)
 const questions=(message.match(/[?？]/gu)||[]).length
 // Question capture must be bound to a single actually issued canonical
 // question; a free-form model question never turns into profile evidence.
 if(questions>1||(!plan.mayAsk&&questions))throw invalid(503)
 const exact=q?.question?.trim()
 if(questions&&(!exact||!message.endsWith(exact)))throw invalid(503)
 if(questions&&message===exact)throw invalid(503)
 return {content:message,questionId:questions?q.id:null}
}
export async function turnMyCoachAcquaintance(config,actor,input,{env=process.env,signal,reserveModelCall,fetcher=globalThis.fetch}={}){
 onlyKeys(input,['action','encounterId','operationId','message','revision'])
 requireUUID(input.encounterId);requireUUID(input.operationId)
 if(typeof input.message!=='string'||!input.message.trim()||input.message.length>cap||!Number.isSafeInteger(input.revision))throw invalid()
 const p=provider(env)
 const reserved=await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=current(raw,input.encounterId);approved(p,consent,e)
  if(e.lastOperation===input.operationId){if(e.turns.find(t=>t.id===input.operationId)?.content!==input.message.trim())throw invalid(409);return {record:s,value:{already:true,...view(s),reply:priorReply(e,input.operationId),mode:'ai',locale:e.locale}}}
  if(e.pending||e.revision!==input.revision||e.closed)throw new AppError('MY_COACH_ACQUAINTANCE_CONFLICT',409)
  const now=Date.now(),clock=acquaintanceClock(e.startedAt,now)
  if(!clock.mayTransport||e.turns.length>=maxTurns*2){e.closed=true;const message=pick(e.locale,'Our three-minute introduction has ended. You can review what you would like to keep.','Три минуты знакомства завершены. Проверьте, что вы хотите сохранить.','Han terminado los tres minutos de presentación. Revisa qué deseas guardar.');e.turns.push({id:randomUUID(),role:'assistant',content:message});return {record:s,value:{already:true,...view(s,now),reply:message,mode:'ai',locale:e.locale}}}
  let brain
  try{brain=normalizeCoachingBrainInput({sessionId:e.id,locale:e.locale,consent:true,message:input.message,turns:e.turns.slice(-10).map(t=>({role:t.role,content:t.content}))})}catch{throw invalid()}
  const safety=coachingBrainSafety(brain),boundary=coachingBrainBoundary(brain,classifyCoachingResistance(brain))
  const message=brain.message,prior=qById(e.turns.at(-1)?.questionId)
  const user={id:input.operationId,role:'user',content:message}
  e.turns.push(user);e.revision++;e.lastOperation=input.operationId
  if(safety||boundary?.boundary==='stop'){
   e.closed=true;e.turns.push({id:randomUUID(),role:'assistant',content:[safety?.reflection||boundary?.reflection,safety?.question||''].filter(Boolean).join(' ')})
   return {record:s,value:{already:true,...view(s,now),reply:e.turns.at(-1)?.content||'',mode:safety?'safety':'boundary',locale:e.locale}}
  }
  const understood=understandCoachingTurn(brain),dialogue=coachDialoguePolicy(brain)
  // A candidate is NOT a fact: only an actual answer to the immediately
  // issued question is offered in the separate client review. No AI inference.
  if(prior&&clock.mayAsk&&!boundary&&!coachProtocolEvidenceVeto(message)&&['substantive_reply','emotion_shared'].includes(understood.act)&&message.length<=400&&(prior.field!=='preferred_name'||Boolean(coachOpeningNameCandidate(message)))){
   e.candidates=e.candidates.filter(x=>x.field!==prior.field)
   e.candidates.push({field:prior.field,turnId:user.id,value:message})
  }
  if(boundary){if(prior){e.skipped=[...new Set([...(e.skipped||[]),prior.field])]}e.turns.push({id:randomUUID(),role:'assistant',content:boundary.reflection});return {record:s,value:{already:true,...view(s,now),reply:e.turns.at(-1)?.content||'',mode:'boundary',locale:e.locale}}}
  if(!clock.mayAsk){
   e.closed=true;e.turns.push({id:randomUUID(),role:'assistant',content:pick(e.locale,'Thank you for sharing. You can review what you want to keep.','Спасибо, что поделились. Проверьте, что вы хотите сохранить.','Gracias por compartir. Puedes revisar qué deseas guardar.')})
   return {record:s,value:{already:true,...view(s,now),reply:e.turns.at(-1)?.content||'',mode:'ai',locale:e.locale}}
  }
  const act=({substantive_reply:'substantive',emotion_shared:'emotion',question_to_coach:'direct_question',correction:'correction',topic_shift:'substantive',greeting:'administrative',gratitude:'administrative'})[understood.act]||'unclear'
  const q=nextQuestion(e.reuseProfile?s.profile:null,e,e.reuseProfile?s.skipped||[]:[])
  const preferredName=coachOpeningNameCandidate(message)
  if(prior?.field==='preferred_name'&&preferredName){
   const question=q?.question||''
   const reply=pick(e.locale,'Nice to meet you, '+preferredName+'.','Приятно познакомиться, '+preferredName+'.','Un gusto, '+preferredName+'.')
   if(q)e.asked.push(q.field)
   e.turns.push({id:randomUUID(),role:'assistant',content:reply+(question?' '+question:''),questionId:q?.id||null})
   return {record:s,value:{already:true,...view(s,now),reply:e.turns.at(-1)?.content||'',mode:'ai',locale:e.locale}}
  }
  const plan=planAcquaintanceReaction({personaId:e.personaId,locale:e.locale,turn:{...user,finalized:true},act,anchor:message,field:prior?.field,startedAt:e.startedAt,now,
   safety:'clear',sessionAccepted:true,providerApproved:true,noAdvice:dialogue.noAdvice===true,questionAllowed:true,nextQuestion:q,firstSubstantive:e.turns.length<=4})
  if(!plan.guidance)throw invalid(503)
  e.pending={operationId:input.operationId,startedAt:now,questionId:q?.id||null}
  return {record:s,value:{e:{...e},q,plan}}
 },{write:true})
 if(reserved.already)return reserved
 const {e,q,plan}=reserved
 let reply=null
 try{
  const budget=Math.min(18000,e.startedAt+145000-Date.now())
  if(budget<1000)throw invalid(409)
  // Current consent is rechecked immediately before any inference, not
  // inherited by another provider or accepted from a browser flag.
  await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{const {e:active}=current(raw,e.id);approved(p,consent,active);if(active.pending?.operationId!==input.operationId||Date.now()>=active.startedAt+145000)throw invalid(409)})
  if(typeof reserveModelCall!=='function')throw invalid(503)
  await reserveModelCall()
  const timeout=AbortSignal.timeout(Math.max(1,Math.min(budget,e.startedAt+145000-Date.now())))
  if(Date.now()>=e.startedAt+145000)throw invalid(409)
  const messages=[{role:'system',content:[buildCoachPersonalityCoreInstruction(e.personaId),buildCoachMatrixInstruction(e.personaId),buildCoachBiographyInstruction(e.personaId),plan.guidance,
   'This is a three-minute acquaintance, not coaching, assessment or therapy. Consent is already verified. Use '+e.locale+'. Respond to actual client words. Never claim to save data or ask about intimate history. Return only the existing JSON schema; planSuggestion, evidenceQuote empty and clientEvidence kind none.',
   plan.mayAsk&&q?'If a question follows naturally, use exactly this single question at the END: '+q.question:'No question this turn.'].join('\n')},
   ...e.turns.slice(-12).map(t=>({role:t.role,content:t.content}))]
  const result=await verifiedGroqCoachingReply(p.config,{messages,voiceMode:true},fetcher,signal?AbortSignal.any([signal,timeout]):timeout)
  reply=parseReply(result.text,plan,q,e.locale)
 }catch{/* Fail closed; no retry, paid fallback or fabricated AI response. */}
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e:active}=current(raw,e.id);approved(p,consent,active)
  if(active.pending?.operationId!==input.operationId)throw invalid(409)
  active.pending=null;active.revision++
  if(Date.now()>=active.startedAt+145000){active.closed=true;reply=null}
  if(reply){if(reply.questionId){const question=qById(reply.questionId);if(question)active.asked.push(question.field)}
   active.turns.push({id:randomUUID(),role:'assistant',...reply})}
  return {record:s,value:{...view(s),providerAnswered:Boolean(reply),reply:reply?.content||'',mode:'ai',locale:active.locale,...(!reply?{replyUnavailable:true}:{})}}
 },{write:true})
}
export async function reviewMyCoachAcquaintance(config,actor,input){
 onlyKeys(input,['action','encounterId','revision','profileRevision','approvedFields','shareApproved'])
 requireUUID(input.encounterId)
 if(typeof input.shareApproved!=='boolean'||(!input.shareApproved&&input.approvedFields?.length!==0)||!Array.isArray(input.approvedFields)||input.approvedFields.length>20||new Set(input.approvedFields).size!==input.approvedFields.length)throw invalid()
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=current(raw,input.encounterId)
  if((e.pending&&Date.now()<e.pending.startedAt+22000)||e.reviewed||e.revision!==input.revision||(s.profile?.revision||0)!==input.profileRevision)throw invalid(409)
  const changes=input.approvedFields.map(field=>{
   const candidate=e.candidates.find(x=>x.field===field)
   const turn=e.turns.find(t=>t.id===candidate?.turnId&&t.role==='user')
   if(!candidate||!turn||turn.content!==candidate.value||coachProtocolEvidenceVeto(turn.content))throw invalid()
   // Sensitive fields require existing explicit memory consent; this
   // conservative path does not attempt to infer privacy class.
   if(consent?.sensitive_enabled!==true)throw new AppError('SENSITIVE_CONSENT_REQUIRED',403)
   const value=field==='preferred_name'?coachOpeningNameCandidate(turn.content):turn.content
   if(!value)throw invalid()
   return {field,status:'confirmed',value,quote:turn.content,turnId:turn.id}
  })
  if(changes.length)s.profile=applyReviewedAcquaintance(s.profile,{expectedRevision:input.profileRevision,protocolId:e.id,recordedAt:new Date().toISOString(),changes,shareApproved:true})
  if(input.shareApproved)s.skipped=[...new Set([...(s.skipped||[]),...(e.skipped||[])])].filter(field=>!changes.some(c=>c.field===field))
  e.closed=true;e.reviewed=true;e.revision++;e.pending=null;e.candidates=[];e.turns=[]
  return {record:s,value:{...view(s),saved:true},...(changes.find(c=>c.field==='preferred_name')?{preferredName:changes.find(c=>c.field==='preferred_name').value}:{})}
 },{write:true})
}
export async function deleteMyCoachAcquaintance(config,actor,input){
 onlyKeys(input,['action','confirmed'])
 if(input.confirmed!==true)throw invalid()
 return withMyCoachAcquaintance(config,actor,()=>({record:null,value:{deleted:true}}),{write:true,allowDelete:true})
}

// Only the existing signed staged-memory caller may request this projection.
// No raw transcript, source quotes, or profile access on an unapproved provider.
export async function readAcquaintanceCoachProjection(config,actor,env=process.env){
 if(env.HH_COACH_ACQUAINTANCE_ENABLED!=='true'||!coachingGroqConfig(env)||!coachContextPolicy('groq',env))return []
 try{return await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  if(consent?.memory_enabled!==true||consent?.sensitive_enabled!==true||consent?.third_party_inference_enabled!==true)return []
  return projectAcquaintanceProfile(stateOf(raw).profile,{shareApproved:true,allowedFields:['support_preferences','conversation_style','boundaries','expectations','priorities','values','life_context']})
   .slice(0,2).map(row=>({kind:'prior_session',sourceKind:'reviewed_coaching_protocol',text:['Client-confirmed acquaintance profile',row.id,row.recordedAt.slice(0,10),row.value.slice(0,120)].join(' · ').slice(0,240)}))
 })}catch{return []}
}
