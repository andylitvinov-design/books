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
import {ACQUAINTANCE_QUESTIONS,ACQUAINTANCE_FIELDS,acquaintanceClock,acquaintanceStageAt,createAcquaintanceSessionProtocol,advanceAcquaintanceProtocolStage,issueAcquaintanceProtocolQuestion,checkAcquaintanceProtocolAnswer,markAcquaintanceProtocolReview,recordAcquaintanceProtocolReaction,acquaintanceStageQuestions,applyReviewedAcquaintance,projectAcquaintanceProfile} from '../coaching/coach-acquaintance.mjs'
import {planAcquaintanceReaction} from '../coaching/coach-acquaintance-reaction.mjs'

const langs=['en','ru','es'], schema='hh-acquaintance-store-v1'
const acquaintancePolicy=Object.freeze({version:'hh-acquaintance-groq-disclosure-v1',notices:Object.freeze({"en":"Your messages and recent conversation are sent to Groq’s free AI service to generate coach replies. This route uses the owner-confirmed Groq Zero Data Retention setting; avoid highly sensitive details. When you speak, audio is sent to Groq Whisper for transcription and is not saved in your account. Your profile is stored encrypted in your private account only after you review and approve each item. Google Gemini Free voice playback is optional and requires separate consent; Google may use Free-tier content to improve its products. You can use text only and revoke future sharing in account settings.","ru":"Ваши сообщения и недавний контекст разговора передаются бесплатному AI-сервису Groq для формирования ответов коуча. Для этого маршрута используется подтверждённая владельцем настройка Groq Zero Data Retention; не сообщайте крайне чувствительные сведения. При голосовом общении аудио отправляется в Groq Whisper для распознавания и не сохраняется в вашем аккаунте. Профиль хранится в зашифрованном виде в вашем личном аккаунте только после проверки и подтверждения каждого пункта. Голосовое озвучивание через Google Gemini Free необязательно и требует отдельного согласия; Google может использовать данные бесплатного тарифа для улучшения продуктов. Можно общаться только текстом; разрешение на будущую передачу можно отозвать в настройках аккаунта.","es":"Tus mensajes y el contexto reciente se envían al servicio gratuito de IA de Groq para generar las respuestas del coach. Esta ruta usa la configuración Groq Zero Data Retention confirmada por el propietario; evita compartir datos muy sensibles. Al hablar, el audio se envía a Groq Whisper para su transcripción y no se guarda en tu cuenta. El perfil se almacena cifrado en tu cuenta privada solo después de revisar y aprobar cada elemento. La voz de Google Gemini Free es opcional y requiere un consentimiento separado; Google puede usar contenido del nivel gratuito para mejorar sus productos. Puedes usar solo texto y revocar futuras transferencias en la configuración de tu cuenta."}})})
const empty=()=>({schema,profile:null,encounter:null,sessions:[],skipped:[]})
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
  sessions:(s.sessions||[]).slice(0,2).map(x=>({id:x.id,personaId:x.personaId,locale:x.locale,startedAt:x.startedAt,endedAt:x.endedAt,reviewed:x.reviewed,protocol:x.protocol,turns:x.turns})),
  encounter:e?{id:e.id,personaId:e.personaId,locale:e.locale,reviewed:e.reviewed===true,deadlineAt:e.startedAt+180000,
   phase:e.closed?'ended':acquaintanceClock(e.startedAt,Math.max(now,e.startedAt)).phase,
   turns:e.turns,candidates:e.candidates,pending:Boolean(e.pending),revision:e.revision,
   protocol:protocol?{version:protocol.version,revision:protocol.revision,activeStageId:protocol.activeStageId,
    stages:protocol.stages.map(({id,index,status,openedAt,closedAt,questionIds,answerIds})=>({id,index,status,openedAt,closedAt,questionIds,answerIds})),
    currentQuestion:protocol.currentQuestion?{questionId:protocol.currentQuestion.questionId,field:protocol.currentQuestion.field,stageId:protocol.currentQuestion.stageId,status:protocol.currentQuestion.status,attempt:protocol.currentQuestion.attempt||0}:null,
    answers:protocol.answers.map(({id,questionId,field,stageId,status,checkStatus,checkedAt,evidenceQuote,normalizedValue,clarificationQuestion,attempt})=>({id,questionId,field,stageId,status,checkStatus,checkedAt,evidenceQuote,normalizedValue,clarificationQuestion,attempt})),
    reactions:protocol.reactions||[]}:null}:null}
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
  if(previous){
   const archived={id:previous.id,personaId:previous.personaId,locale:previous.locale,startedAt:previous.startedAt,endedAt:Date.now(),reviewed:previous.reviewed===true,protocol:previous.protocol,turns:(previous.turns||[]).slice(-8)}
   s.sessions=[archived,...(s.sessions||[]).filter(x=>x.id!==previous.id)].slice(0,2)
  }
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

const clarificationText=locale=>pick(locale,
 'I want to make sure I understood you correctly. Could you tell me a little more about what you mean?',
 'Хочу убедиться, что правильно вас понял. Можете немного уточнить, что именно вы имеете в виду?',
 'Quiero asegurarme de haberte entendido. ¿Puedes aclarar un poco qué quieres decir?')
function parseReply(raw,plan,nextQuestion,currentQuestion,locale,clientMessage){
 let obj
 try{obj=JSON.parse(coachReviewableStreamReply(raw))}catch{throw invalid(503)}
 let message=typeof obj?.message==='string'?obj.message.trim():''
 if(!message||message.length>700||/[\u0000-\u001f\u007f]/u.test(message)||coachLooksLikeProtocolText(message)||unsolicitedCoachExitOffer(message))throw invalid(503)
 const allowed=new Set(['matched','partial','mismatch','ambiguous','skip','off_topic','correction'])
 let check=obj.answerCheck&&typeof obj.answerCheck==='object'&&!Array.isArray(obj.answerCheck)?obj.answerCheck:null
 if(currentQuestion){
  if(!check||check.questionId!==currentQuestion.questionId||check.field!==currentQuestion.field||!allowed.has(check.status))
   check={questionId:currentQuestion.questionId,field:currentQuestion.field,status:'ambiguous',confidence:'low',evidenceQuote:'',normalizedValue:'',clarificationQuestion:clarificationText(locale)}
  if(['matched','correction'].includes(check.status)){
   const quote=typeof check.evidenceQuote==='string'?check.evidenceQuote.trim():''
   const value=typeof check.normalizedValue==='string'?check.normalizedValue.trim():''
   const strong=check.confidence==='high'&&quote&&clientMessage.includes(quote)&&value&&
    (currentQuestion.field==='preferred_name'?quote.includes(value):value===quote)&&!coachProtocolEvidenceVeto(quote)
   if(!strong)check={questionId:currentQuestion.questionId,field:currentQuestion.field,status:'ambiguous',confidence:'low',evidenceQuote:'',normalizedValue:'',clarificationQuestion:clarificationText(locale)}
  }
  if(['partial','mismatch','ambiguous'].includes(check.status)){
   const questions=(message.match(/[?？]/gu)||[]).length
   if(plan.mode==='review'){
    if(questions)throw invalid(503)
    check={...check,clarificationQuestion:null}
   }else{
    const clarification=typeof check.clarificationQuestion==='string'&&check.clarificationQuestion.trim().length<=240&&/[?？]$/u.test(check.clarificationQuestion.trim())?check.clarificationQuestion.trim():clarificationText(locale)
    if(questions&&(!message.endsWith(clarification)||questions!==1))throw invalid(503)
    if(!questions)message+=' '+clarification
    check={...check,clarificationQuestion:clarification}
   }
  }else if(['skip','off_topic'].includes(check.status)){
   const questions=(message.match(/[?？]/gu)||[]).length
   if(questions>1)throw invalid(503)
   if(questions&&nextQuestion&&!message.endsWith(nextQuestion.question))throw invalid(503)
   if(!questions&&nextQuestion&&plan.mayAsk&&check.status==='skip')message+=' '+nextQuestion.question
  }else{
   const questions=(message.match(/[?？]/gu)||[]).length
   if(questions>1||(!plan.mayAsk&&questions))throw invalid(503)
   if(questions&&(!nextQuestion||!message.endsWith(nextQuestion.question)))throw invalid(503)
   if(!questions&&nextQuestion&&plan.mayAsk)message+=' '+nextQuestion.question
  }
 }else{
  check=null
  const questions=(message.match(/[?？]/gu)||[]).length
  if(questions>1||(!plan.mayAsk&&questions))throw invalid(503)
  if(questions&&(!nextQuestion||!message.endsWith(nextQuestion.question)))throw invalid(503)
  if(!questions&&nextQuestion&&plan.mayAsk)message+=' '+nextQuestion.question
 }
 const askedNext=Boolean(nextQuestion&&plan.mayAsk&&message.endsWith(nextQuestion.question))
 return {content:message,questionId:check&&['partial','mismatch','ambiguous'].includes(check.status)?currentQuestion.questionId:askedNext?nextQuestion.id:null,answerCheck:check}
}
function isExplicitSkip(value){
 return /^(?:skip|pass|prefer not to say|не хочу отвечать|пропустить|давайте пропустим|paso|prefiero no responder)$/iu.test(value.trim().replace(/[.!?]+$/u,''))
}
export async function turnMyCoachAcquaintance(config,actor,input,{env=process.env,signal,reserveModelCall,fetcher=globalThis.fetch}={}){
 onlyKeys(input,['action','encounterId','operationId','message','revision'])
 requireUUID(input.encounterId);requireUUID(input.operationId)
 if(typeof input.message!=='string'||!input.message.trim()||input.message.length>cap||!Number.isSafeInteger(input.revision))throw invalid()
 const p=provider(env)
 const reserved=await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=current(raw,input.encounterId);approved(p,consent,e)
  if(e.lastOperation===input.operationId){
   if(e.turns.find(t=>t.id===input.operationId)?.content!==input.message.trim())throw invalid(409)
   return {record:s,value:{already:true,...view(s),reply:priorReply(e,input.operationId),mode:'ai',locale:e.locale}}
  }
  if(e.pending||e.revision!==input.revision||e.closed)throw new AppError('MY_COACH_ACQUAINTANCE_CONFLICT',409)
  const now=Date.now(),clock=acquaintanceClock(e.startedAt,now)
  if(!clock.mayTransport||e.turns.length>=maxTurns*2){
   e.closed=true
   const message=pick(e.locale,'Our three-minute introduction has ended. You can review what you would like to keep.','Три минуты знакомства завершены. Проверьте, что вы хотите сохранить.','Han terminado los tres minutos de presentación. Revisa qué deseas guardar.')
   e.turns.push({id:randomUUID(),role:'assistant',content:message})
   return {record:s,value:{already:true,...view(s,now),reply:message,mode:'ai',locale:e.locale}}
  }
  let brain
  try{brain=normalizeCoachingBrainInput({sessionId:e.id,locale:e.locale,consent:true,message:input.message,turns:e.turns.slice(-10).map(t=>({role:t.role,content:t.content}))})}catch{throw invalid()}
  const safety=coachingBrainSafety(brain),boundary=coachingBrainBoundary(brain,classifyCoachingResistance(brain))
  const message=brain.message,user={id:input.operationId,role:'user',content:message}
  e.turns.push(user);e.revision++;e.lastOperation=input.operationId
  e.protocol=advanceAcquaintanceProtocolStage(e.protocol,now)
  const currentCheckpoint=e.protocol.currentQuestion
  const currentQuestion=currentCheckpoint?qById(currentCheckpoint.questionId):null
  if(safety||boundary?.boundary==='stop'){
   if(currentQuestion){
    try{e.protocol=checkAcquaintanceProtocolAnswer(e.protocol,{turnId:user.id,questionId:currentQuestion.id,field:currentQuestion.field,answer:message,check:{questionId:currentQuestion.id,field:currentQuestion.field,status:'skip',confidence:'high'},at:now})}catch{}
    e.skipped=[...new Set([...(e.skipped||[]),currentQuestion.field])]
   }
   e.closed=true
   const closing=[safety?.reflection||boundary?.reflection,safety?.question||''].filter(Boolean).join(' ')
   e.turns.push({id:randomUUID(),role:'assistant',content:closing})
   return {record:s,value:{already:true,...view(s,now),reply:closing,mode:safety?'safety':'boundary',locale:e.locale}}
  }
  const understood=understandCoachingTurn(brain),dialogue=coachDialoguePolicy(brain)
  if(currentQuestion&&isExplicitSkip(message)){
   e.protocol=checkAcquaintanceProtocolAnswer(e.protocol,{turnId:user.id,questionId:currentQuestion.id,field:currentQuestion.field,answer:message,check:{questionId:currentQuestion.id,field:currentQuestion.field,status:'skip',confidence:'high'},at:now})
   e.skipped=[...new Set([...(e.skipped||[]),currentQuestion.field])]
   const next=nextQuestion(e.reuseProfile?s.profile:null,e,now,{ignorePending:true})
   const assistantTurnId=randomUUID()
   if(next){e.asked.push(next.field);e.protocol=issueAcquaintanceProtocolQuestion(e.protocol,{questionId:next.id,assistantTurnId,issuedAt:now})}
   const reply=pick(e.locale,'Of course, we can leave that question aside. ','Конечно, можем пропустить этот вопрос. ','Claro, podemos dejar esa pregunta. ')+(next?.question||'')
   e.turns.push({id:assistantTurnId,role:'assistant',content:reply,questionId:next?.id||null})
   e.revision++
   return {record:s,value:{already:true,...view(s,now),reply,mode:'ai',locale:e.locale}}
  }
  const next=nextQuestion(e.reuseProfile?s.profile:null,e,now,{ignorePending:true})
  const act=({substantive_reply:'substantive',emotion_shared:'emotion',question_to_coach:'direct_question',correction:'correction',topic_shift:'substantive',greeting:'administrative',gratitude:'administrative'})[understood.act]||'unclear'
  const plan=planAcquaintanceReaction({personaId:e.personaId,locale:e.locale,turn:{...user,finalized:true},act,anchor:message,field:currentQuestion?.field,startedAt:e.startedAt,now,
   safety:'clear',sessionAccepted:true,providerApproved:true,noAdvice:dialogue.noAdvice===true,questionAllowed:clock.mayAsk,nextQuestion:next,firstSubstantive:e.turns.length<=4})
  if(!plan.guidance)throw invalid(503)
  e.pending={operationId:input.operationId,startedAt:now,questionId:currentQuestion?.id||null,field:currentQuestion?.field||null}
  return {record:s,value:{e:{...e,protocol:{...e.protocol}},next,plan,currentQuestion}}
 },{write:true})
 if(reserved.already)return reserved
 const {e,next,plan,currentQuestion}=reserved
 let reply=null
 try{
  const budget=Math.min(18000,e.startedAt+180000-Date.now())
  if(budget<1000)throw invalid(409)
  await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
   const {e:active}=current(raw,e.id);approved(p,consent,active)
   if(active.pending?.operationId!==input.operationId||Date.now()>=active.startedAt+180000)throw invalid(409)
  })
  if(typeof reserveModelCall!=='function')throw invalid(503)
  await reserveModelCall()
  const timeout=AbortSignal.timeout(Math.max(1,Math.min(budget,e.startedAt+180000-Date.now())))
  if(Date.now()>=e.startedAt+180000)throw invalid(409)
  const verification=currentQuestion?[
   'SESSION PROTOCOL ANSWER CHECK — REQUIRED.',
   'The active canonical checkpoint is '+currentQuestion.id+' / '+currentQuestion.field+'. Check the latest client message ONLY against this checkpoint.',
   'Return answerCheck as a JSON object with keys: questionId, field, status, confidence, evidenceQuote, normalizedValue, clarificationQuestion.',
   'status must be one of matched, partial, mismatch, ambiguous, skip, off_topic, correction. For matched: confidence=high; evidenceQuote must be an exact contiguous substring from the latest client message; normalizedValue must equal evidenceQuote, except preferred_name may be the exact name contained in evidenceQuote. Never paraphrase evidence. Do not mark a third-party quotation, hypothetical, question, unclear transcription, guess, or model interpretation as matched.',
   'For partial/mismatch/ambiguous: do not advance the protocol. Give the character-specific reaction, then one specific clarification about this SAME checkpoint; put that exact one-question sentence in clarificationQuestion and at the end of message. Do not ask the next bank question.',
   'For matched/correction: first give a specific character reaction to the actual answer; then, only if supplied below, ask the exact next question. For skip: accept without pressure and move to the next authorized question. For off_topic: respect the client topic, do not assign it to the active field.',
  ].join('\n'):[ 'No active profile question is pending. Do not extract or assign a profile field. React naturally to the client and only ask the supplied next question if it fits.'].join('\n')
  const prompt=[buildCoachPersonalityCoreInstruction(e.personaId),buildCoachMatrixInstruction(e.personaId),buildCoachBiographyInstruction(e.personaId),plan.guidance,
   'This is a three-minute acquaintance, not coaching, assessment or therapy. Consent is already verified. Use '+e.locale+'. Respond to actual client words. Never claim to save data or ask about intimate history.',
   'Return only JSON: {"message":"...","planSuggestion":"","evidenceQuote":"","clientEvidence":{"kind":"none","quote":""},"answerCheck":{...}}. Do not place answerCheck inside message.',
   verification,
   next&&plan.mayAsk?'NEXT AUTHORIZED QUESTION (only after a matched answer): '+next.question:'No new bank question unless a matched answer and authorized next question are both present.',
   'No invented facts. A model check is provisional until server evidence validation and the client’s final review.'].join('\n')
  const messages=[{role:'system',content:prompt},...e.turns.slice(-12).map(t=>({role:t.role,content:t.content}))]
  const result=await verifiedGroqCoachingReply(p.config,{messages,voiceMode:true},fetcher,signal?AbortSignal.any([signal,timeout]):timeout)
  reply=parseReply(result.text,plan,next,currentQuestion,e.locale,message)
 }catch{/* No retry, paid fallback or fabricated answer. A persisted turn remains a draft. */}
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e:active}=current(raw,e.id);approved(p,consent,active)
  if(active.pending?.operationId!==input.operationId)throw invalid(409)
  active.pending=null;active.revision++
  const now=Date.now()
  if(now>=active.startedAt+180000){active.closed=true;reply=null}
  if(reply){
   const assistantTurnId=randomUUID()
   let responseQuestionId=reply.questionId||null
   if(reply.answerCheck&&currentQuestion){
    const status=reply.answerCheck.status
    active.protocol=checkAcquaintanceProtocolAnswer(active.protocol,{turnId:input.operationId,questionId:currentQuestion.id,field:currentQuestion.field,answer:message,check:reply.answerCheck,at:now})
    const answer=active.protocol.answers.at(-1)
    if(answer.status==='needs_review'){
     active.candidates=active.candidates.filter(x=>x.field!==answer.field)
     active.candidates.push({field:answer.field,turnId:input.operationId,value:answer.normalizedValue,evidenceQuote:answer.evidenceQuote,questionId:answer.questionId,stageId:answer.stageId,checkStatus:answer.checkStatus})
    }
    if(status==='skip')active.skipped=[...new Set([...(active.skipped||[]),currentQuestion.field])]
    if(['matched','correction','skip'].includes(status)&&reply.questionId&&next){
     active.protocol=issueAcquaintanceProtocolQuestion(active.protocol,{questionId:next.id,assistantTurnId,issuedAt:now})
     active.asked.push(next.field)
     responseQuestionId=next.id
    }else if(['partial','mismatch','ambiguous'].includes(status)){
     responseQuestionId=currentQuestion.id
    }else{
     responseQuestionId=null
    }
    active.protocol=recordAcquaintanceProtocolReaction(active.protocol,{assistantTurnId,clientTurnId:input.operationId,personaId:active.personaId,mode:plan.mode,field:currentQuestion.field,at:now})
   }else{
    if(reply.questionId&&next){
     active.protocol=issueAcquaintanceProtocolQuestion(active.protocol,{questionId:next.id,assistantTurnId,issuedAt:now})
     active.asked.push(next.field)
     responseQuestionId=next.id
    }
    active.protocol=recordAcquaintanceProtocolReaction(active.protocol,{assistantTurnId,clientTurnId:input.operationId,personaId:active.personaId,mode:plan.mode,field:null,at:now})
   }
   active.turns.push({id:assistantTurnId,role:'assistant',content:reply.content,questionId:responseQuestionId,reactionMode:plan.mode,respondsToTurnId:input.operationId})
  }
  if(now>=active.startedAt+145000)active.closed=true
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
   const candidate=e.candidates.find(x=>x.field===field&&x.checkStatus==='matched'||x.field===field&&x.checkStatus==='correction')
   const turn=e.turns.find(t=>t.id===candidate?.turnId&&t.role==='user')
   const quote=candidate?.evidenceQuote
   if(!candidate||!turn||typeof quote!=='string'||!quote||!turn.content.includes(quote)||coachProtocolEvidenceVeto(quote))throw invalid()
   if(consent?.sensitive_enabled!==true)throw new AppError('SENSITIVE_CONSENT_REQUIRED',403)
   const value=field==='preferred_name'?(coachOpeningNameCandidate(quote)||candidate.value):candidate.value
   if(!value||field==='preferred_name'&&!quote.includes(value)||field!=='preferred_name'&&value!==quote)throw invalid()
   return {field,status:'confirmed',value,quote,turnId:turn.id}
  })
  if(changes.length)s.profile=applyReviewedAcquaintance(s.profile,{expectedRevision:input.profileRevision,protocolId:e.id,recordedAt:new Date().toISOString(),changes,shareApproved:true})
  if(input.shareApproved)s.skipped=[...new Set([...(s.skipped||[]),...(e.skipped||[])])].filter(field=>!changes.some(c=>c.field===field))
  const selectedIds=changes.map(x=>x.turnId)
  const notSharedIds=e.candidates.filter(x=>!selectedIds.includes(x.turnId)).map(x=>x.turnId)
  e.protocol=markAcquaintanceProtocolReview(e.protocol,{confirmedTurnIds:selectedIds,notSharedTurnIds:notSharedIds})
  e.closed=true;e.reviewed=true;e.revision++;e.pending=null;e.candidates=[]
  return {record:s,value:{...view(s),saved:changes.length>0,reviewed:true},...(changes.find(c=>c.field==='preferred_name')?{preferredName:changes.find(c=>c.field==='preferred_name').value}:{})}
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
