import {readCoachCatalogPreferences,normalizeCoachCatalogWrite,nextCoachCatalogPreferences} from '../personal-coaching/coach-catalog-preferences.mjs'
import {PUBLIC_COACH_OFFER_IDS} from '../coaching/public-coach-offers.mjs'
import {nextCoachChatReceipt} from './coach-chat-inbox.mjs'
import {readCoachPreferenceEnvelope,nextCoachPreferenceEnvelope} from '../personal-coaching/coach-preference-envelope.mjs'
import {normalizeCoachSkillWrite} from '../personal-coaching/coach-skill-preferences.mjs'
import {coachDraftLogicalTime} from '../coaching/coach-draft-clock.mjs'
import 'server-only'
import {getScenarioModule} from '../coaching/scenario-module-catalog.mjs'
import {validateScenarioModuleFinalReview} from '../coaching/scenario-module-review.mjs'
import {packAcquaintanceRecord,unpackAcquaintanceRecord} from './my-coach-acquaintance-codec.mjs'
import { randomUUID, createHash } from 'node:crypto'
import { transaction } from './database.js'
import {clientMemoryEnabled,readClientMemoryConsent} from './client-memory-store.js'
import { seal, openSealed } from './crypto.js'
import {archiveDraftSnapshot,bindArchivedDraft,readArchivedDraft,verifyArchivedDraft} from './coach-archived-draft.mjs'
import { AppError, onlyKeys, requireUUID } from '../assessments/contracts.js'
import { PERSONAL_COACH_VERSION, PERSONAL_COACH_TEMPLATE, personalCoachQuestion } from '../personal-coaching/questions.js'
import { TRADITION_COURSES, traditionCourse, traditionEndcaps } from '../personal-coaching/traditions.js'
import { loadSchemeQuestions } from './personal-coaching-catalog.js'
import { authoredFollowupFor } from '../personal-coaching/offline-intelligence.js'
import { isCoachingSafetyConcern } from '../personal-coaching/model-matcher.js'
import { normalizeClientCoachingContext } from '../personal-coaching/client-context.mjs'
import {isGrowClarityQuestion,normalizeGrowPlanExtras} from '../personal-coaching/grow-20.mjs'
import { coachOpeningNameCandidate } from '../coaching/coach-opening-protocol.mjs'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {ANTI_STRESS_MINI_SESSION_ID, ANTI_STRESS_MINI_VERSION} from '../coaching/anti-stress-course.mjs'
import {applyMiniOwnerReview,applyAntiStressMiniSessionEvent,readAntiStressMiniSession,startAntiStressMiniSession} from '../coaching/anti-stress-mini-session.mjs'
import { normalizeMyCoachProtocol } from '../personal-coaching/session-protocol.mjs'
import {carryAcknowledgedCoachReview} from '../personal-coaching/protocol-draft.mjs'
import {assertCoachProfileArchiveProof} from './my-coach-profile-proof.js'
import {coachMemorySelectionEnabled,writeReviewedProtocolMemory} from './my-coach-memory-selection.js'
import {validMemorySelectionRevision} from '../coaching/coach-memory-selection.mjs'
import {readClarityResumeBindings} from './clarity-course-runs.js'
import {readOwnerCoachTemplate,lockedCoachDraftValue,assertCoachDraftReview,finalizeCoachDraft,lockCoachDraft,latestCoachGreetingDraft,latestCoachRecallDraft,readLockedCoachDraftPage} from './my-coach-protocol-drafts.js'
import {clarityRunReviewPatch} from '../coaching/clarity-course-runs.mjs'
import {clarityCourseDay} from '../coaching/clarity-course.mjs'
import {clarityClockTimedEnd} from '../coaching/clarity-course-clock.mjs'
import {readClarityCourseClockInTransaction} from './clarity-course-clock-store.js'
import {assertBusinessProtocolBinding} from '../commerce/business-course-binding.mjs'
import {MY_COACH_PROTOCOL_PAGE_SIZE, isMyCoachProtocolId,
  normalizeMyCoachProtocolCursor, unpackLegacyMyCoachProtocol,
  sameMyCoachProtocol, selectCoachArchiveFoundation} from '../personal-coaching/protocol-archive.mjs'
import {preparePersonalCoachRecovery,confirmPersonalCoachRecovery,issuePersonalCoachRecovery,requirePersonalCoachRecovery} from '../coaching/coach-session-recovery.mjs'
import {readProtocolMemoryBarriers,protocolMemoryBlocked,selectProtocolMemoryArchive} from '../personal-coaching/protocol-memory-barrier.mjs'
import { normalizeMyCoachRating } from '../personal-coaching/session-rating.mjs'
import {readCoachCommunicationStyle,nextCoachCommunicationStyle,normalizeCoachCommunicationWrite} from '../personal-coaching/coach-communication-style.mjs'
import {readChatAccountPreferences,nextChatAccountPreferences,normalizeChatAccountPreferenceWrite} from '../coaching/coach-chat-personalization.mjs'
import {normalizeCoachingBrainInput,coachingBrainSafety} from '../personal-coaching/coaching-brain.mjs'

const sealContext=actor=>({accountId:actor.id,recordId:actor.id,field:'personal.coaching'})
const clock=()=>new Date().toISOString()
const MAX_HISTORY=8
// The combined ciphertext shares GROW's 120 KB account row; bound both ancient tracks.
const MAX_TRADITION_HISTORY=2
const COACHING_TOPIC_KEYS=new Set(['love','relationships','money','business','career','wellbeing','sexuality','growth','other'])
function validatedCoachingTopic(value){
  if(value===undefined)return null // Existing encrypted sessions are backward compatible.
  if(typeof value!=='string'||!COACHING_TOPIC_KEYS.has(value))
    throw new AppError('PERSONAL_COACH_INVALID_TOPIC',400)
  return value
}
function revisionNumber(value){
  if(!Number.isSafeInteger(value)||value<0)throw new AppError('PERSONAL_COACH_REVISION_REQUIRED',400)
  return value
}
async function assertAccount(db,actor){
  const row=(await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active'",[actor.id])).rows[0]
  if(!row)throw new AppError('ACCOUNT_REQUIRED',401)
}
async function readRow(db,actor,lock=false){
  return (await db.query('select payload_ciphertext,revision,updated_at from app_private.personal_coaching_sessions where account_id=$1'+(lock?' for update':''),[actor.id])).rows[0]||null
}
function decode(row,actor,config){
  if(!row)return null
  const value=openSealed(row.payload_ciphertext,sealContext(actor),config)
  if(!value||value.version!==PERSONAL_COACH_VERSION||value.template!==PERSONAL_COACH_TEMPLATE||
     !value.current||typeof value.current!=='object'||Array.isArray(value.current)||
     !Array.isArray(value.history)||value.history.length>MAX_HISTORY)
    throw new AppError('PERSONAL_COACH_VERSION_UNAVAILABLE',503)
  const current=value.current
  if(current.dialogueProtocol!==undefined){
    const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
    const pending=current.pendingFollowup
    if(current.dialogueProtocol!==1||current.schemeKey!=='grow_overload_20_v1'||
      !['active','paused','completed','safety_hold'].includes(current.status)||
      !object(current.answers)||!object(current.reflections)||
      (pending!==undefined&&(!object(pending)||Object.keys(pending).length!==2||
        typeof pending.questionId!=='string'||!pending.questionId||pending.questionId.length>160||
        typeof pending.key!=='string'||!pending.key||pending.key.length>160||
        !Object.prototype.hasOwnProperty.call(current.answers,pending.questionId)||
        !['active','paused'].includes(current.status))))
      throw new AppError('PERSONAL_COACH_VERSION_UNAVAILABLE',503)
  }else if(current.pendingFollowup!==undefined)throw new AppError('PERSONAL_COACH_VERSION_UNAVAILABLE',503)
  return value
}
function cleanText(value,max,errorCode,required=true){
  if(typeof value!=='string'||value.length>max*2||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))
    throw new AppError(errorCode,400)
  const clean=value.trim()
  if(clean.length>max||(required&&clean.length<1))throw new AppError(errorCode,400)
  return clean
}
function newSession(selection=null,topic=null,clientContext=null){
  const now=clock()
  const clientTopic=selection?.clientTopic||topic
  return {id:randomUUID(),status:selection&&isCoachingSafetyConcern(selection.clientQuestion)?'safety_hold':'active',startedAt:now,updatedAt:now,answers:{},reflections:{},
    ...(selection?.schemeKey==='grow_overload_20_v1'?{dialogueProtocol:1}:{}),
    ...(clientTopic?{clientTopic}:{}),
    ...((clientContext||selection?.clientContext)?{clientContext:clientContext||selection.clientContext}:{}),
    ...(selection?{schemeKey:selection.schemeKey,modelKey:selection.modelKey,
      clientQuestion:selection.clientQuestion,selectionVersion:'hh-coaching-selection-v1'}:{})}
}
async function requestedSelection(db,input){
  if(input.schemeKey===undefined && input.clientQuestion===undefined)return null // legacy clients
  const scheme=await loadSchemeQuestions(db,input.schemeKey,{publishedOnly:true})
  if(!scheme)throw new AppError('PERSONAL_COACH_SCHEME_UNAVAILABLE',400)
  const clientTopic=validatedCoachingTopic(input.clientTopic)
  // Adult intimacy or a sexuality-focused request requires explicit opt-in; no birthdate stored.
  if((scheme.modelKey==='tantric_intimacy_v1'||scheme.topicTags?.includes('sexuality')||clientTopic==='sexuality')&&input.adultConfirmed!==true)
    throw new AppError('PERSONAL_COACH_ADULT_CONFIRMATION_REQUIRED',400)
  const clientQuestion=cleanText(input.clientQuestion,600,'PERSONAL_COACH_INVALID_QUESTION')
  if(clientQuestion.length<8)throw new AppError('PERSONAL_COACH_INVALID_QUESTION',400)
  let clientContext=null
  if(input.clientContext!==undefined){
    try {
      if(input.clientContext?.reviewStatus!=='client_confirmed')throw new Error('COACHING_CONTEXT_CONFIRMATION_REQUIRED')
      clientContext=normalizeClientCoachingContext(input.clientContext,{clientConfirmed:true})
    } catch(error) {
      throw new AppError(error?.message?.startsWith('COACHING_CONTEXT_')?error.message:'PERSONAL_COACH_CONTEXT_INVALID',400)
    }
  }
  return {schemeKey:scheme.schemeKey,modelKey:scheme.modelKey,clientQuestion,clientTopic,clientContext}
}
async function sessionQuestions(db,session){
  if(!session.schemeKey)return null // pre-selection seven-question GROW sessions continue intact
  const scheme=await loadSchemeQuestions(db,session.schemeKey)
  if(!scheme||scheme.modelKey!==session.modelKey||!scheme.questions.length)
    throw new AppError('PERSONAL_COACH_SCHEME_UNAVAILABLE',503)
  return scheme
}
function validateAnswer(question,input){
  if(input.answer!==null && (typeof input.answer!=='string'||input.answer.length>1000||
       /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(input.answer)))
    throw new AppError('PERSONAL_COACH_INVALID_ANSWER',400)
  if(input.answer===null && question.required)throw new AppError('PERSONAL_COACH_ANSWER_REQUIRED',400)
  const answer=input.answer===null?null:input.answer.trim()
  if(answer!==null&&answer.length>800)throw new AppError('PERSONAL_COACH_INVALID_ANSWER',400)
  if(question.required && (!answer || answer.length<(question.type?1:3)))
    throw new AppError('PERSONAL_COACH_ANSWER_REQUIRED',400)
  if(answer?.startsWith('choice:')&&question.type){
    const optionId=answer.slice(7)
    const valid=question.type==='scale_0_10'
      ? /^(?:10|[0-9])$/.test(optionId)
      : Array.isArray(question.choices)&&question.choices.some(option=>option.id===optionId)
    if(!valid)throw new AppError('PERSONAL_COACH_INVALID_CHOICE',400)
  }
  if(answer?.startsWith('choice:')&&!question.type)
    throw new AppError('PERSONAL_COACH_INVALID_CHOICE',400)
  if(isGrowClarityQuestion(question.id)&&answer!==null&&!/^(?:10|[0-9]|choice:(?:10|[0-9]))$/.test(answer))
    throw new AppError('PERSONAL_COACH_INVALID_CHOICE',400)
  return answer
}
export async function readPersonalCoachingInTransaction(db,config,actor){
  await assertAccount(db,actor)
  const row=await readRow(db,actor)
  const course=decode(row,actor,config)
  return {course:course?.current?.status==='not_started'?null:course,revision:row?.revision||0,updatedAt:row?.updated_at||null}
}
export async function readPersonalCoaching(config,actor){
  return transaction(config,actor,db=>readPersonalCoachingInTransaction(db,config,actor))
}
export function personalCoachingRecoveryPreview(config,actor,result){
  return preparePersonalCoachRecovery({current:result.course?.current,revision:result.revision},
    {key:config.encryptionKey,actor})
}

function personalRecoveryGrant(result,context){
  if(result.course?.current?.status!=='active')return result
  return {...result,recoveryProof:issuePersonalCoachRecovery(result.course.current,context)}
}

async function persistStartedSession(db,actor,config,row,existing,selected,turnId,turnDigest){
  const course={...existing,history:[...(existing.current.status!=='not_started'?[existing.current]:[]),...(existing.history||[])].slice(0,MAX_HISTORY),
    current:newSession(selected)}
  if(turnDigest)course.current.answerTurns=[{id:turnId,digest:turnDigest}]
  const saved=(await db.query(
    'update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision,updated_at',
    [actor.id,seal(course,sealContext(actor),config),row.revision])).rows[0]
  if(!saved)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
  return {course,revision:saved.revision,updatedAt:saved.updated_at,saved:true}
}

function restartPersonalTraversal(course,challenge){
  const {previousTraversals=[],...prior}=course.current
  delete prior.restartChallengeDigest
  const traversalRevision=prior.traversalRevision??1
  const now=clock()
  const current={
    id:prior.id,startedAt:prior.startedAt,updatedAt:now,status:'active',
    traversalRevision:traversalRevision+1,traversalStartedAt:now,
    recoveryEpoch:randomUUID(),answers:{},reflections:{},
    restartChallengeDigest:createHash('sha256').update(challenge).digest('hex'),
    previousTraversals:[{...prior,traversalRevision,endedAt:now},...previousTraversals],
  }
  // Only the originally selected protocol and topic carry over into the opening.
  for(const field of ['schemeKey','modelKey','selectionVersion','dialogueProtocol','clientQuestion','clientTopic']){
    if(prior[field]!==undefined)current[field]=prior[field]
  }
  return {...course,current}
}

export async function savePersonalCoaching(config,actor,input,{requestRecovery}={}){
  if(!input||typeof input!=='object'||Array.isArray(input))throw new AppError('PERSONAL_COACH_INVALID_INPUT',400)
  const revision=revisionNumber(input.revision)
  if(typeof input.action!=='string')throw new AppError('PERSONAL_COACH_INVALID_ACTION',400)
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    const row=await readRow(db,actor,true)
    const recoveryContext={key:config.encryptionKey,actor}
    if(requestRecovery){
      const course=decode(row,actor,config)
      const current=course?.current
      const savedRevision=row?.revision||0
      if(['continue','restart'].includes(input.action)){
        onlyKeys(input,['action','revision'])
        if(savedRevision!==revision){
          const challenge=requestRecovery.challenge
          const previous=current?.previousTraversals?.[0]
          if(input.action!=='restart'||savedRevision!==revision+1||!previous||
            typeof challenge!=='string'||!current.restartChallengeDigest||
            createHash('sha256').update(challenge).digest('hex')!==current.restartChallengeDigest)
            throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
          try{confirmPersonalCoachRecovery({current:previous,revision},'restart',challenge,recoveryContext)}
          catch{throw new AppError('COACH_RECOVERY_REQUIRED',409)}
          return personalRecoveryGrant({course,revision:savedRevision,updatedAt:row.updated_at,saved:true},recoveryContext)
        }
        try{
          confirmPersonalCoachRecovery({current:current?.status==='not_started'?null:current,revision},
            input.action,requestRecovery.challenge,recoveryContext)
        }catch{throw new AppError('COACH_RECOVERY_REQUIRED',409)}
      }else if(!['start','delete'].includes(input.action)&&!(input.action==='answer'&&isCoachingSafetyConcern(input.answer))){
        try{requirePersonalCoachRecovery(current,requestRecovery.proof,recoveryContext)}
        catch{throw new AppError('COACH_RECOVERY_REQUIRED',409)}
      }
      if(input.action==='continue'||input.action==='restart'){
        if(input.action==='continue'&&current.status==='active')
          return personalRecoveryGrant({course,revision,updatedAt:row.updated_at},recoveryContext)
        if(input.action==='restart')await sessionQuestions(db,current)
        const resumed=input.action==='restart'?restartPersonalTraversal(course,requestRecovery.challenge)
          :{...course,current:{...current,status:'active',updatedAt:clock(),recoveryEpoch:randomUUID()}}
        const ciphertext=seal(resumed,sealContext(actor),config)
        if(ciphertext.length>120000)throw new AppError('PERSONAL_COACH_STORAGE_LIMIT',409)
        const saved=(await db.query(
          'update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision,updated_at',
          [actor.id,ciphertext,revision])).rows[0]
        if(!saved)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
        return personalRecoveryGrant({course:resumed,revision:saved.revision,updatedAt:saved.updated_at},recoveryContext)
      }
    }
    let turnDigest=null
    if(['start','answer','reflection','skip_followup','complete','finish_without_plan','pause','resume','plan'].includes(input.action) && input.turnId!==undefined){
      const allowed=input.action==='start'?['action','revision','schemeKey','clientQuestion','clientTopic','adultConfirmed','clientContext','turnId']:
        input.action==='plan'?['action','revision','goal','obstacle','actionText','when','confidence','feasibilityReview','fallback','nextActions','turnId']:
        input.action==='answer'?['action','revision','questionId','answer','edit','turnId']:
        input.action==='reflection'?['action','revision','questionId','followupKey','note','turnId']:
        input.action==='skip_followup'?['action','revision','questionId','followupKey','turnId']:
        ['action','revision','turnId']
      onlyKeys(input,allowed)
      if(typeof input.turnId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.turnId))
        throw new AppError('PERSONAL_COACH_INVALID_TURN_ID',400)
      if((input.action==='answer'&&(typeof input.questionId!=='string'||(input.answer!==null&&typeof input.answer!=='string')))||
         (input.action==='reflection'&&[input.questionId,input.followupKey,input.note].some(value=>typeof value!=='string'))||
         (input.action==='skip_followup'&&[input.questionId,input.followupKey].some(value=>typeof value!=='string')))
        throw new AppError('PERSONAL_COACH_INVALID_INPUT',400)
      const payload=input.action==='start'?[input.action,revision,...['schemeKey','clientQuestion','clientTopic','adultConfirmed','clientContext'].map(key=>[key,Object.prototype.hasOwnProperty.call(input,key),input[key]])]:
        input.action==='plan'?[input.action,revision,...['goal','obstacle','actionText','when','confidence',...['feasibilityReview','fallback','nextActions'].filter(key=>Object.prototype.hasOwnProperty.call(input,key))].map(key=>[key,Object.prototype.hasOwnProperty.call(input,key),input[key]])]:
        input.action==='answer'?[revision,input.questionId,input.answer,...(Object.prototype.hasOwnProperty.call(input,'edit')?[['edit',input.edit]]:[])]:
        input.action==='reflection'?[input.action,revision,input.questionId,input.followupKey,input.note]:[input.action,revision]
      if(input.action==='skip_followup')payload.push(input.questionId,input.followupKey)
      turnDigest=createHash('sha256').update(JSON.stringify(payload)).digest('hex')
      const prior=row&&decode(row,actor,config)?.current?.answerTurns?.find(turn=>turn.id===input.turnId)
      if(prior){
        if(prior.digest!==turnDigest)throw new AppError('PERSONAL_COACH_TURN_ID_REUSED',409)
        return {course:decode(row,actor,config),revision:row.revision,updatedAt:row.updated_at,saved:true}
      }
    }
    if((row?.revision||0)!==revision)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
    let selected=null
    if(input.action==='start'){
      const current=decode(row,actor,config)?.current
      if(requestRecovery){
        try{
          confirmPersonalCoachRecovery({current:current?.status==='not_started'?null:current,revision},
            'start',requestRecovery.challenge,recoveryContext)
        }catch{throw new AppError('COACH_RECOVERY_REQUIRED',409)}
      }
      onlyKeys(input,['action','revision','schemeKey','clientQuestion','clientTopic','adultConfirmed','clientContext','turnId'])
      if(!row){
        selected=await requestedSelection(db,input)
        const course={version:PERSONAL_COACH_VERSION,template:PERSONAL_COACH_TEMPLATE,current:newSession(selected),history:[]}
        if(turnDigest)course.current.answerTurns=[{id:input.turnId,digest:turnDigest}]
        const saved=(await db.query(
          'insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision,updated_at',
          [actor.id,seal(course,sealContext(actor),config)])).rows[0]
        if(!saved)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
        const result={course,revision:saved.revision,updatedAt:saved.updated_at,saved:true}
        return requestRecovery?personalRecoveryGrant(result,recoveryContext):result
      }
      const existing=decode(row,actor,config)
      if(existing.current.status==='safety_hold')throw new AppError('PERSONAL_COACH_SAFETY_HOLD',409)
      if(['active','paused'].includes(existing.current.status))
        return {course:existing,revision:row.revision,updatedAt:row.updated_at,saved:true}
      selected=await requestedSelection(db,input)
      const result=await persistStartedSession(db,actor,config,row,existing,selected,input.turnId,turnDigest)
      return requestRecovery?personalRecoveryGrant(result,recoveryContext):result
    }
    if(!row)throw new AppError('PERSONAL_COACH_NOT_STARTED',404)
    if(input.action==='delete'){
      onlyKeys(input,['action','revision','confirmed'])
      if(input.confirmed!==true)throw new AppError('PERSONAL_COACH_CONFIRMATION_REQUIRED',400)
      const preserved=decode(row,actor,config)
      // GROW owns only current and history. Even a new account can already
      // have independent presets, Mini sessions or a legacy protocol waiting
      // for verified archive migration. Never discard those with GROW notes.
      if(preserved.myCoachAcquaintanceCiphertext||Object.keys(preserved.traditionTracks||{}).length||
         Object.keys(preserved).some(key=>key.startsWith('myCoach'))){
        preserved.current={status:'not_started',answers:{}}
        preserved.history=[]
        const updated=(await db.query(
          'update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision,updated_at',
          [actor.id,seal(preserved,sealContext(actor),config),revision])).rows[0]
        if(!updated)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
        return {course:null,revision:updated.revision,updatedAt:updated.updated_at,deleted:true}
      }
      const deleted=(await db.query(
        'delete from app_private.personal_coaching_sessions where account_id=$1 and revision=$2 returning account_id',
        [actor.id,revision])).rows[0]
      if(!deleted)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
      return {course:null,revision:0,updatedAt:null,deleted:true}
    }
    const course=decode(row,actor,config)
    if(course.current.status==='safety_hold')throw new AppError('PERSONAL_COACH_SAFETY_HOLD',409)
    if(input.action==='start'){
      if(course.current.status!=='not_started')course.history=[course.current,...course.history].slice(0,MAX_HISTORY)
      course.current=newSession(selected)
    }else if(input.action==='pause'||input.action==='resume'){
      onlyKeys(input,['action','revision','turnId'])
      if(course.current.schemeKey!=='grow_overload_20_v1'||!turnDigest||
        course.current.status!==(input.action==='pause'?'active':'paused'))
        throw new AppError('PERSONAL_COACH_TRANSITION_UNAVAILABLE',409)
      course.current.status=input.action==='pause'?'paused':'active'
    }else if(input.action==='answer'){
      onlyKeys(input,['action','revision','questionId','answer','edit','turnId'])
      if(input.edit!==undefined&&input.edit!==true)throw new AppError('PERSONAL_COACH_INVALID_INPUT',400)
      if(course.current.status!=='active')throw new AppError('PERSONAL_COACH_QUESTION_UNAVAILABLE',409)
      const scheme=await sessionQuestions(db,course.current)
      const question=scheme
        ? scheme.questions.find(item=>item.id===input.questionId)
        : personalCoachQuestion(input.questionId)
      if(!question)throw new AppError('PERSONAL_COACH_QUESTION_UNAVAILABLE',409)
      const answer=validateAnswer(question,input)
      if(course.current.schemeKey==='grow_overload_20_v1'&&!turnDigest&&!isCoachingSafetyConcern(answer))
        throw new AppError('PERSONAL_COACH_INVALID_TURN_ID',400)
      if(course.current.schemeKey==='grow_overload_20_v1' && !isCoachingSafetyConcern(answer)){
        if(course.current.dialogueProtocol===1&&course.current.pendingFollowup&&
          !(input.edit===true&&input.questionId===course.current.pendingFollowup.questionId))
          throw new AppError('PERSONAL_COACH_FOLLOWUP_PENDING',409)
        const firstPending=scheme.questions.findIndex(item=>!Object.prototype.hasOwnProperty.call(course.current.answers,item.id))
        const requestedIndex=scheme.questions.findIndex(item=>item.id===question.id)
        if(firstPending!==-1 && requestedIndex>firstPending)
          throw new AppError('PERSONAL_COACH_QUESTION_OUT_OF_ORDER',409)
        const previouslyAnswered=Object.prototype.hasOwnProperty.call(course.current.answers,question.id)
        if(previouslyAnswered&&input.edit!==true)throw new AppError('PERSONAL_COACH_EXPLICIT_EDIT_REQUIRED',409)
        if(!previouslyAnswered&&input.edit===true)throw new AppError('PERSONAL_COACH_EDIT_UNAVAILABLE',409)
      }
      // No analytics, CRM, messenger or URL ever receives this answer.
      // A changed answer invalidates only its own optional follow-up, not other steps.
      if(course.current.answers[question.id]!==answer&&course.current.reflections?.[question.id]){
        delete course.current.reflections[question.id]
      }
      course.current.answers={...course.current.answers,[question.id]:answer}
      if(course.current.dialogueProtocol===1){
        delete course.current.pendingFollowup
        const at=scheme.questions.findIndex(item=>item.id===question.id)
        const followup=at<scheme.questions.length-1?authoredFollowupFor(question,answer,course.current.reflections):null
        if(followup)course.current.pendingFollowup={questionId:question.id,key:followup.key}
      }
      if(turnDigest)course.current.answerTurns=[...(course.current.answerTurns||[]),{id:input.turnId,digest:turnDigest}].slice(-32)
      if(answer&&isCoachingSafetyConcern(answer)){course.current.status='safety_hold';delete course.current.pendingFollowup}
    }else if(input.action==='reflection'){
      onlyKeys(input,['action','revision','questionId','followupKey','note','turnId'])
      if(course.current.status!=='active')throw new AppError('PERSONAL_COACH_QUESTION_UNAVAILABLE',409)
      const scheme=await sessionQuestions(db,course.current)
      const question=scheme
        ? scheme.questions.find(item=>item.id===input.questionId)
        : personalCoachQuestion(input.questionId)
      if(!question)throw new AppError('PERSONAL_COACH_QUESTION_UNAVAILABLE',409)
      const original=course.current.answers[question.id]
      const permitted=authoredFollowupFor(question,original,course.current.reflections)
      if(!permitted||input.followupKey!==permitted.key)
        throw new AppError('PERSONAL_COACH_REFLECTION_UNAVAILABLE',409)
      if(course.current.dialogueProtocol===1&&
        (course.current.pendingFollowup?.questionId!==input.questionId||course.current.pendingFollowup?.key!==input.followupKey))
        throw new AppError('PERSONAL_COACH_REFLECTION_UNAVAILABLE',409)
      const note=cleanText(input.note,500,'PERSONAL_COACH_REFLECTION_INVALID')
      if(note.length<3)throw new AppError('PERSONAL_COACH_REFLECTION_INVALID',400)
      // User-authored only; no AI processing and no separate public table.
      course.current.reflections={...course.current.reflections,
        [question.id]:{key:permitted.key,stage:permitted.stage,text:note}}
      delete course.current.pendingFollowup
      if(isCoachingSafetyConcern(note))course.current.status='safety_hold'
    }else if(input.action==='skip_followup'){
      onlyKeys(input,['action','revision','questionId','followupKey','turnId'])
      if(course.current.status!=='active'||course.current.dialogueProtocol!==1||!turnDigest||
        course.current.pendingFollowup?.questionId!==input.questionId||course.current.pendingFollowup?.key!==input.followupKey)
        throw new AppError('PERSONAL_COACH_REFLECTION_UNAVAILABLE',409)
      delete course.current.pendingFollowup
    }else if(input.action==='finish_without_plan'){
      onlyKeys(input,['action','revision','turnId'])
      if(course.current.status!=='active'||course.current.schemeKey!=='grow_overload_20_v1')
        throw new AppError('PERSONAL_COACH_INCOMPLETE',409)
      course.current.status='completed'
      delete course.current.pendingFollowup
      course.current.outcome='reflection_only'
      course.current.completedAt=clock()
    }else if(input.action==='brain-decision'){
      onlyKeys(input,['action','revision','sessionId','actionText'])
      if(course.current.status!=='active'||course.current.id!==input.sessionId)
        throw new AppError('PERSONAL_COACH_INCOMPLETE',409)
      const actionText=cleanText(input.actionText,300,'PERSONAL_COACH_PLAN_INVALID')
      if(actionText.length<3||actionText.startsWith('choice:'))
        throw new AppError('PERSONAL_COACH_PLAN_INVALID',400)
      // Explicit client confirmation, not a model-generated commitment.
      // Retain only the chosen step inside the existing encrypted session.
      course.current.brainDecision={actionText,confirmedAt:clock()}
    }else if(input.action==='plan'){
      onlyKeys(input,['action','revision','goal','obstacle','actionText','when','confidence','feasibilityReview','fallback','nextActions','turnId'])
      if(course.current.status!=='completed')throw new AppError('PERSONAL_COACH_INCOMPLETE',409)
      const growPilot=course.current.schemeKey==='grow_overload_20_v1'
      if(!growPilot&&(input.fallback!==undefined||input.nextActions!==undefined))
        throw new AppError('PERSONAL_COACH_PLAN_INVALID',400)
      const extras=growPilot?normalizeGrowPlanExtras(input):null
      if(growPilot&&!extras)throw new AppError('PERSONAL_COACH_PLAN_INVALID',400)
      if(input.confidence!==null&&
        (!Number.isInteger(input.confidence)||input.confidence<0||input.confidence>10))
        throw new AppError('PERSONAL_COACH_PLAN_INVALID',400)
      const actionText=cleanText(input.actionText,300,'PERSONAL_COACH_PLAN_INVALID',false)
      const plan={
        goal:cleanText(input.goal,300,'PERSONAL_COACH_PLAN_INVALID',false),
        obstacle:cleanText(input.obstacle,300,'PERSONAL_COACH_PLAN_INVALID',false),
        actionText,
        when:cleanText(input.when,120,'PERSONAL_COACH_PLAN_INVALID',false),
        confidence:input.confidence,approvedAt:clock(),
        ...(extras||{}),
      }
      if([plan.goal,plan.obstacle,plan.actionText,plan.when,plan.fallback,
        ...(plan.nextActions||[]).flatMap(item=>[item.text,item.when])].some(isCoachingSafetyConcern))
        course.current.status='safety_hold'
      else{
        if(actionText.length<3||actionText.startsWith('choice:'))throw new AppError('PERSONAL_COACH_PLAN_INVALID',400)
        const needsReview=course.current.schemeKey==='grow_overload_20_v1'&&Number.isInteger(input.confidence)&&input.confidence<7
        if(input.feasibilityReview!==undefined&&(!needsReview||!['considered','keep'].includes(input.feasibilityReview)))
          throw new AppError('PERSONAL_COACH_PLAN_INVALID',400)
        if(needsReview&&turnDigest&&!input.feasibilityReview)throw new AppError('PERSONAL_COACH_FEASIBILITY_REVIEW_REQUIRED',409)
        if(input.feasibilityReview)plan.feasibilityReview=input.feasibilityReview
        course.current.actionPlan=plan
      }
    }else if(input.action==='complete'){
      onlyKeys(input,['action','revision','turnId'])
      if(course.current.status!=='active')throw new AppError('PERSONAL_COACH_INCOMPLETE',409)
      if(course.current.dialogueProtocol===1&&course.current.pendingFollowup)throw new AppError('PERSONAL_COACH_FOLLOWUP_PENDING',409)
      const scheme=await sessionQuestions(db,course.current)
      const needed=scheme
        ? scheme.questions.filter(q=>q.required).map(q=>q.id)
        : ['topic','first_step']
      if(!needed.every(id=>typeof course.current.answers[id]==='string'&&
        course.current.answers[id].length>=(scheme?1:3)))
        throw new AppError('PERSONAL_COACH_INCOMPLETE',409)
      if(scheme?.requiredCustomPlan){
        const planQuestion=scheme.schemeKey==='grow_overload_20_v1'
          ?scheme.questions.find(q=>q.stepKey==='will'):scheme.questions.at(-1)
        const written=planQuestion&&course.current.answers[planQuestion.id]
        if(typeof written!=='string'||written.startsWith('choice:')||written.length<10)
          throw new AppError('PERSONAL_COACH_WOOP_PLAN_REQUIRED',409)
      }
      course.current.status='completed'
      course.current.completedAt=clock()
    }else throw new AppError('PERSONAL_COACH_INVALID_ACTION',400)
    course.current.updatedAt=clock()
    if(turnDigest&&input.action!=='answer')course.current.answerTurns=[...(course.current.answerTurns||[]),{id:input.turnId,digest:turnDigest}].slice(-32)
    const saved=(await db.query(
      'update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision,updated_at',
      [actor.id,seal(course,sealContext(actor),config),revision])).rows[0]
    if(!saved)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
    return {course,revision:saved.revision,updatedAt:saved.updated_at,saved:true}
  })
}

const COACHING_COURSE_KEY_ERROR='COACHING_COURSE_NOT_FOUND'
function getTradition(template){
  const item=traditionCourse(template)
  if(!item)throw new AppError(COACHING_COURSE_KEY_ERROR,404)
  return item
}
function startEnvelope(){
  return {version:PERSONAL_COACH_VERSION,template:PERSONAL_COACH_TEMPLATE,
    current:{status:'not_started',answers:{}},history:[],traditionTracks:{}}
}
function cleanTraditionAnswer(input,question){
  if(input===null){
    if(question.required)throw new AppError('COACHING_ANSWER_REQUIRED',400)
    return null
  }
  if(!input||typeof input!=='object'||Array.isArray(input))throw new AppError('COACHING_ANSWER_INVALID',400)
  onlyKeys(input,['choiceId','note'])
  const choices=Array.isArray(question.choices)?question.choices:[]
  if(typeof input.choiceId!=='string'||
    (input.choiceId!==''&&!choices.some(item=>item.id===input.choiceId)))
    throw new AppError('COACHING_CHOICE_INVALID',400)
  const note=typeof input.note==='string'?input.note.trim():''
  if((input.note!==undefined&&typeof input.note!=='string')||note.length>500||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(note))
    throw new AppError('COACHING_ANSWER_INVALID',400)
  // Only the opening topic requires a predefined category. Every later question
  // accepts at least three characters of personal writing. Legacy choices stay valid.
  if(!input.choiceId&&(question.id==='goal'||note.length<3))
    throw new AppError('COACHING_CHOICE_INVALID',400)
  return {choiceId:input.choiceId,note}
}
async function readTraditionQuestions(db,course){
  const rows=(await db.query(`
    select st.step_key, st.title_i18n, st.emphasis_i18n,
      q.question_key, q.prompt_i18n, a.choices
    from app_private.coaching_schemes s
    join lateral unnest(s.step_keys) with ordinality as ordered(step_key,ordinal) on true
    join app_private.coaching_steps st
      on st.model_key=s.model_key and st.step_key=ordered.step_key
    join app_private.coaching_questions q
      on q.model_key=st.model_key and q.step_key=st.step_key
    join app_private.coaching_answer_sets a on a.answer_set_key=q.answer_set_key
    where s.scheme_key=$1 and s.model_key=$2 and q.core=true
    order by ordered.ordinal, q.position
  `,[course.schemeKey,course.modelKey])).rows
  if(rows.length!==course.totalScreens-2 || rows.some(row=>
      !Array.isArray(row.choices)||row.choices.length<2 ||
      !['en','ru','es'].every(l=>row.prompt_i18n?.[l]&&row.title_i18n?.[l])))
    throw new AppError('COACHING_COURSE_CONTENT_UNAVAILABLE',503)
  const endcaps=traditionEndcaps(course)
  return [endcaps[0],...rows.map(row=>({
    id:row.question_key,stage:row.step_key,title:row.title_i18n,
    hint:row.emphasis_i18n,question:row.prompt_i18n,choices:row.choices,
    required:false
  })),endcaps[1]]
}
function visibleTradition(envelope,template){
  return envelope?.traditionTracks?.[template]||null
}
export async function readTraditionCoaching(config,actor,template){
  const def=getTradition(template)
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    const questions=await readTraditionQuestions(db,def)
    const row=await readRow(db,actor)
    return {course:visibleTradition(decode(row,actor,config),template),
      questions,definition:def,revision:row?.revision||0,updatedAt:row?.updated_at||null}
  })
}
export async function saveTraditionCoaching(config,actor,template,input){
  const def=getTradition(template)
  if(!input||typeof input!=='object'||Array.isArray(input))throw new AppError('COACHING_ANSWER_INVALID',400)
  const revision=revisionNumber(input.revision)
  if(!['start','answer','complete','delete'].includes(input.action))
    throw new AppError('COACHING_ACTION_INVALID',400)
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    const questions=await readTraditionQuestions(db,def)
    const row=await readRow(db,actor,true)
    if((row?.revision||0)!==revision)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
    const course=decode(row,actor,config)||startEnvelope()
    if(!course.traditionTracks)course.traditionTracks={}
    const current=visibleTradition(course,template)
    if(input.action==='start'){
      onlyKeys(input,['action','revision','clientTopic','adultConfirmed'])
      if(current?.current?.status==='active')
        return {course:current,questions,definition:def,revision:row.revision,updatedAt:row.updated_at,saved:true}
      const history=current?.current?[
        current.current,...(current.history||[])
      ].slice(0,MAX_TRADITION_HISTORY):[]
      const clientTopic=validatedCoachingTopic(input.clientTopic)
      if(clientTopic==='sexuality'&&input.adultConfirmed!==true)
        throw new AppError('PERSONAL_COACH_ADULT_CONFIRMATION_REQUIRED',400)
      course.traditionTracks[template]={version:1,template,current:newSession(null,clientTopic),history}
    } else if(input.action==='delete'){
      onlyKeys(input,['action','revision','confirmed'])
      if(input.confirmed!==true)throw new AppError('COACHING_CONFIRMATION_REQUIRED',400)
      if(!current) return {course:null,questions,definition:def,revision,updatedAt:row?.updated_at||null,deleted:true}
      delete course.traditionTracks[template]
    } else {
      if(!current||current.current.status!=='active')throw new AppError('COACHING_SESSION_NOT_ACTIVE',409)
      if(input.action==='answer'){
        onlyKeys(input,['action','revision','questionId','answer'])
        const question=questions.find(item=>item.id===input.questionId)
        if(!question)throw new AppError('COACHING_QUESTION_INVALID',400)
        current.current.answers={...current.current.answers,
          [question.id]:cleanTraditionAnswer(input.answer,question)}
      }else{
        onlyKeys(input,['action','revision'])
        const required=questions.filter(item=>item.required)
        if(!required.every(item=>{
          const answer=current.current.answers?.[item.id]
          return Boolean(answer?.choiceId)||(item.id==='action_24h'&&
            typeof answer?.note==='string'&&answer.note.trim().length>=3)
        }))throw new AppError('COACHING_SESSION_INCOMPLETE',409)
        current.current.status='completed'
        current.current.completedAt=clock()
      }
      current.current.updatedAt=clock()
    }
    let saved
    if(!row){
      saved=(await db.query(
        'insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision,updated_at',
        [actor.id,seal(course,sealContext(actor),config)])).rows[0]
    }else{
      saved=(await db.query(
        'update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision,updated_at',
        [actor.id,seal(course,sealContext(actor),config),revision])).rows[0]
    }
    if(!saved)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
    return {course:visibleTradition(course,template),questions,definition:def,
      revision:saved.revision,updatedAt:saved.updated_at,saved:true,
      ...(input.action==='delete'?{deleted:true}:{})}
  })
}

/**
 * Owner-only minimal progress for My Courses. Read the same encrypted account
 * record once; do not send notes, transcripts or even choice IDs to dashboard.
 */
export async function readTraditionCoachingSummaries(config,actor){
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    const row=await readRow(db,actor)
    const envelope=decode(row,actor,config)
    return {courses:TRADITION_COURSES.map(def=>{
      const current=envelope?.traditionTracks?.[def.template]?.current
      const saved=current?.answers&&typeof current.answers==='object'
        ? Object.keys(current.answers).length : 0
      const status=current?.status==='completed'?'completed':current?.status==='active'?'active':'not_started'
      return {template:def.template,status,completed:status==='completed'
        ? def.totalScreens : Math.min(saved,def.totalScreens),total:def.totalScreens}
    })}
  })
}


// Older sessions could only keep four protocols in the combined GROW envelope.
// Move them into the standalone encrypted table lazily before any owner read,
// write or delete. Once copied, the old array is removed atomically; no session
// or rating data in this envelope is otherwise changed.
const MY_COACH_LEGACY_MAX_ARCHIVE = 4
const MY_COACH_ENVELOPE_MAX_BYTES = 78000
const recordContext = (actor, id) => ({
  accountId: actor.id, recordId: id.toLowerCase(), field: 'my_coach.protocol',
})
function coachingArchive(envelope) {
  const rows = envelope?.myCoachProtocols
  if (rows === undefined) return []
  if (!Array.isArray(rows) || rows.length > MY_COACH_LEGACY_MAX_ARCHIVE)
    throw new AppError('MY_COACH_PROTOCOL_UNAVAILABLE', 503)
  return rows
}
function unpackSavedProtocol(row, actor, config) {
  const id = String(row.protocol_id || '').toLowerCase()
  if (row.schema_version !== 1 || !isMyCoachProtocolId(id))
    throw new AppError('MY_COACH_PROTOCOL_UNAVAILABLE', 503)
  const protocol = openSealed(row.protocol_ciphertext, recordContext(actor, id), config)
  if (!protocol || String(protocol.id || '').toLowerCase() !== id ||
    protocol.provenance !== 'client_reviewed_dialogue')
    throw new AppError('MY_COACH_PROTOCOL_UNAVAILABLE', 503)
  const savedAt = new Date(row.saved_at).toISOString()
  return {...protocol, savedAt}
}
async function reviewedProtocolWithTemplate(db,actor,config,protocol) {
  if(!protocol)return null
  const {template}=await readOwnerCoachTemplate(db,actor,config,protocol,{stored:protocol,archiveRead:true})
  return template?{...protocol,template}:protocol
}
async function readSavedProtocolRow(db,actor,id) {
  const {rows} = await db.query(
    'select protocol_id, protocol_ciphertext, saved_at, schema_version from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',
    [actor.id, id],
  )
  return rows[0]
}
export async function readSavedProtocolInTransaction(db, actor, config, id, {withTemplate=true}={}) {
  const row=await readSavedProtocolRow(db,actor,id)
  const protocol=row?unpackSavedProtocol(row,actor,config):null
  return withTemplate?reviewedProtocolWithTemplate(db,actor,config,protocol):protocol
}
// Exact owner-scoped read: do not scan or return the rest of the archive.
export async function readMyCoachProtocol(config, actor, id) {
  if(!isMyCoachProtocolId(id))throw new AppError('MY_COACH_PROTOCOL_NOT_FOUND',404)
  return transaction(config,actor,async db=>{
    const protocol=await readSavedProtocolInTransaction(db,actor,config,id.toLowerCase())
    if(!protocol)throw new AppError('MY_COACH_PROTOCOL_NOT_FOUND',404)
    return protocol
  })
}
// Resolve the exact owner and protocol under the same lock as draft promotion/deletion.
export async function readMyCoachProtocolPage(config,actor,id){
 if(!isMyCoachProtocolId(id))throw new AppError('MY_COACH_PROTOCOL_NOT_FOUND',404)
 return transaction(config,actor,async db=>{
  await assertAccount(db,actor)
  const key=id.toLowerCase(),row=await lockCoachDraft(db,actor,key)
  const saved=await readSavedProtocolRow(db,actor,key)
  if(saved){
   const protocol=await reviewedProtocolWithTemplate(db,actor,config,unpackSavedProtocol(saved,actor,config))
   const sourceDraft=readArchivedDraft(saved.protocol_ciphertext,protocol,actor,config)
   return {kind:'saved',protocol,...(sourceDraft?{sourceDraft}:{})}
  }
  const draft=await readLockedCoachDraftPage(db,actor,config,row)
  if(draft)return {kind:'draft',draft}
  throw new AppError('MY_COACH_PROTOCOL_NOT_FOUND',404)
 })
}
function sameSavedProtocol(saved, requested) {
  if (!saved) return false
  const {savedAt: ignored, ...payload} = saved
  return sameMyCoachProtocol(payload, requested)
}
async function addSavedProtocol(db, actor, config, protocol, savedAt = clock(), draft = null) {
  const id = protocol.id.toLowerCase()
  const snapshot=archiveDraftSnapshot(draft)
  const ciphertext=bindArchivedDraft(seal(protocol,recordContext(actor,id),config),protocol,snapshot,actor,config)
  const {rows} = await db.query(
    'insert into app_private.my_coach_protocol_records '
      + '(account_id, protocol_id, protocol_ciphertext, saved_at) '
      + 'values ($1, $2, $3, $4::timestamptz) '
      + 'on conflict(account_id, protocol_id) do nothing returning protocol_id,protocol_ciphertext',
    [actor.id, id, ciphertext, savedAt],
  )
  // Verify the exact encrypted owner-scoped payload before draft finalization.
  // A returning ID alone is not proof that the archive can be read.
  const existing = await readSavedProtocolInTransaction(db, actor, config, id,{withTemplate:false})
  if (!sameSavedProtocol(existing, protocol))
    throw new AppError(rows.length?'MY_COACH_PROTOCOL_UNAVAILABLE':'MY_COACH_PROTOCOL_CONFLICT', rows.length?503:409)
  if(snapshot)verifyArchivedDraft(rows[0]?.protocol_ciphertext,existing,snapshot,actor,config)
  return {saved:true,id:protocol.id,alreadySaved:!rows.length}
}
async function migrateLegacyMyCoachProtocols(db, actor, config) {
  const peek = await readRow(db, actor)
  if (!peek || !coachingArchive(decode(peek, actor, config)).length) return
  const row = await readRow(db, actor, true)
  const envelope = decode(row, actor, config)
  const legacy = coachingArchive(envelope)
  if (!legacy.length) return // Another caller completed the migration.
  for (const value of legacy) {
    let legacyRecord
    try { legacyRecord = unpackLegacyMyCoachProtocol(value) }
    catch { throw new AppError('MY_COACH_PROTOCOL_UNAVAILABLE', 503) }
    await addSavedProtocol(db, actor, config, legacyRecord.protocol, legacyRecord.savedAt)
  }
  delete envelope.myCoachProtocols
  const {rows} = await db.query(
    'update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',
    [actor.id, seal(envelope, sealContext(actor), config), row.revision],
  )
  if (!rows.length) throw new AppError('PERSONAL_COACH_REVISION_CONFLICT', 409)
}

// Explicit first-party recall, never a grant for third-party model disclosure.
import {projectCoachEntryContext,projectPrivateCoachRecall} from '../coaching/coach-private-recall.mjs'
import {smartStartArchiveHistory} from '../coaching/scenario-modules/smart-start.mjs'
export async function readMyCoachPreviousContext(config,actor,excludeId){
 if(excludeId&&!isMyCoachProtocolId(excludeId))throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID',400)
 return transaction(config,actor,async db=>{
  await assertAccount(db,actor)
  await migrateLegacyMyCoachProtocols(db,actor,config)
  const values=excludeId?[actor.id,excludeId]:[actor.id]
  const record=(await db.query('select protocol_id,protocol_ciphertext,saved_at,schema_version from app_private.my_coach_protocol_records where account_id=$1'+(excludeId?' and protocol_id<>$2::uuid':'')+' order by saved_at desc,protocol_id desc limit 1',values)).rows[0]
  const reviewed=record?unpackSavedProtocol(record,actor,config):null
  const draft=await latestCoachRecallDraft(db,actor,config,excludeId)
  const result=projectPrivateCoachRecall(reviewed,draft)
  if(result.kind==='reviewed'&&protocolMemoryBlocked(await readProtocolMemoryBarriers(db,actor,[reviewed.id]),reviewed.id))return {kind:'correction_pending'}
  return result
 })
}
// First-party greeting identity and optional bounded archive anchor.
export async function readMyCoachGreetingIdentity(config,actor,{includeContext=false,env=process.env}={}){
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    return greetingIdentityForAccount(db,config,actor,includeContext,env)
  })
}

async function greetingIdentityForAccount(db,config,actor,includeContext,env){
    const entryConsent=includeContext&&clientMemoryEnabled(env)?await readClientMemoryConsent(db,actor.id,{lockOwner:true}):null
    let archiveAllowed=!includeContext||entryConsent?.memory_enabled===true
    if(archiveAllowed)await migrateLegacyMyCoachProtocols(db,actor,config)
    const account=(await db.query('select display_name from app.accounts where id=$1',[actor.id])).rows[0]
    let record=archiveAllowed?(await db.query('select protocol_id,protocol_ciphertext,saved_at,schema_version from app_private.my_coach_protocol_records where account_id=$1 order by saved_at desc,protocol_id desc limit 1',[actor.id])).rows[0]:null
    let draft=archiveAllowed?await latestCoachGreetingDraft(db,actor,config):null
    if(record||draft){
      if(entryConsent&&(await readClientMemoryConsent(db,actor.id)).revision!==entryConsent.revision){archiveAllowed=false;record=null;draft=null}
    }
    const protocol=record?unpackSavedProtocol(record,actor,config):null
    const hasNewerDraft=Boolean(draft&&(!protocol||Date.parse(draft.updatedAt)>Date.parse(protocol.savedAt)))
    const blocked=protocol&&!hasNewerDraft&&protocolMemoryBlocked(await readProtocolMemoryBarriers(db,actor,[protocol.id]),protocol.id)
    const recent=hasNewerDraft?draft:blocked?null:protocol
    const savedName=recent?.opening?.checkmarks?.name===true?coachOpeningNameCandidate(recent.opening.name):''
    const envelope=decode(await readRow(db,actor),actor,config)
    const preference=envelope?.myCoachPreferredName
    const corrected=coachOpeningNameCandidate(preference?.name)
    const profileName=coachOpeningNameCandidate(account?.display_name)
    return {hasPreviousProtocol:Boolean(record||draft),returning:Boolean(record||draft||profileName||corrected),preferredName:corrected||savedName||profileName||'',source:corrected?'confirmed_preference':savedName?'protocol':profileName?'profile':'none',preferenceVersion:corrected?preference.version:null,
      ...(includeContext?{entryContext:blocked?{kind:'correction_pending'}:projectCoachEntryContext(protocol,hasNewerDraft),entryMemoryEnabled:archiveAllowed,smartStartHistory:smartStartArchiveHistory({allowed:archiveAllowed,blocked,reviewed:protocol,draft,newerDraft:hasNewerDraft}),consentRevision:entryConsent?.revision??null}:{})}
}

// Store only an explicitly confirmed correction, with a version guard against
// stale conversations overwriting a newer preference.
export async function saveMyCoachGreetingName(config,actor,input){
  onlyKeys(input,['action','name','confirmed','expectedPreferenceVersion'])
  const name=coachOpeningNameCandidate(input.name)
  if(input.confirmed!==true||typeof input.name!=='string'||name!==input.name.trim()||!name||
     (input.expectedPreferenceVersion!==null&&!isMyCoachProtocolId(input.expectedPreferenceVersion)))
    throw new AppError('MY_COACH_NAME_INVALID',400)
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    const account=(await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active' for update",[actor.id])).rows[0]
    if(!account)throw new AppError('ACCOUNT_REQUIRED',401)
    const row=await readRow(db,actor,true)
    const envelope=decode(row,actor,config)||startEnvelope()
    if((envelope.myCoachPreferredName?.version||null)!==input.expectedPreferenceVersion)
      throw new AppError('MY_COACH_NAME_CONFLICT',409)
    const preferenceVersion=randomUUID()
    envelope.myCoachPreferredName={name,version:preferenceVersion,updatedAt:clock()}
    if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)
      throw new AppError('MY_COACH_NAME_UNAVAILABLE',503)
    const ciphertext=seal(envelope,sealContext(actor),config)
    const result=row?await db.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',[actor.id,ciphertext,row.revision]):
      await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',[actor.id,ciphertext])
    if(!result.rows.length)throw new AppError('MY_COACH_NAME_CONFLICT',409)
    const profile=await db.query('update app.accounts set display_name=$2,updated_at=now() where id=$1 returning id',[actor.id,name])
    if(!profile.rows.length)throw new AppError('MY_COACH_NAME_UNAVAILABLE',503)
    return {saved:true,preferredName:name,preferenceVersion}
  })
}

export async function listMyCoachProtocols(config, actor, options = {}) {
  let cursor
  try { cursor = normalizeMyCoachProtocolCursor(options) }
  catch { throw new AppError('MY_COACH_PROTOCOL_CURSOR_INVALID', 400) }
  return transaction(config, actor, async db => {
    await assertAccount(db, actor)
    await migrateLegacyMyCoachProtocols(db, actor, config)
    const values = cursor
      ? [actor.id, cursor.before, cursor.beforeId, MY_COACH_PROTOCOL_PAGE_SIZE + 1]
      : [actor.id, MY_COACH_PROTOCOL_PAGE_SIZE + 1]
    const predicate = cursor
      ? ' and (saved_at,protocol_id)<($2::timestamptz,$3::uuid)' : ''
    const limitPosition = cursor ? 4 : 2
    // The timestamp travels through a stable UTC microsecond string. Never
    // round page boundaries through JS Date's millisecond representation.
    const sql = 'select protocol_id,protocol_ciphertext,saved_at,schema_version, '
      + "to_char(saved_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') as saved_at_cursor "
      + 'from app_private.my_coach_protocol_records where account_id=$1'
      + predicate + ' order by saved_at desc,protocol_id desc limit $' + limitPosition
    const {rows} = await db.query(sql, values)
    const hasMore = rows.length > MY_COACH_PROTOCOL_PAGE_SIZE
    const page = rows.slice(0, MY_COACH_PROTOCOL_PAGE_SIZE)
    const last = page.at(-1)
    // Only separately consented memory requests perform this oldest-first
    // owner-scoped scan. Prefer an actual introductory course marker.
    const selection=options.includeFoundation===true
      ?await selectCoachArchiveFoundation(async after=>{
        const args=after?[actor.id,after.before,after.beforeId,MY_COACH_PROTOCOL_PAGE_SIZE+1]:
          [actor.id,MY_COACH_PROTOCOL_PAGE_SIZE+1]
        const where=after?' and (saved_at,protocol_id)>($2::timestamptz,$3::uuid)':''
        const {rows:earlier}=await db.query(
          'select protocol_id,protocol_ciphertext,saved_at,schema_version, '+
          "to_char(saved_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') as saved_at_cursor "+
          'from app_private.my_coach_protocol_records where account_id=$1'+where+
          ' order by saved_at asc,protocol_id asc limit $'+(after?4:2),args)
        const batch=earlier.slice(0,MY_COACH_PROTOCOL_PAGE_SIZE),end=batch.at(-1)
        const more=earlier.length>MY_COACH_PROTOCOL_PAGE_SIZE
        return {protocols:batch.map(row=>unpackSavedProtocol(row,actor,config)),hasMore:more,
          nextCursor:more&&end?{before:end.saved_at_cursor,beforeId:end.protocol_id}:null}
      }):null
    const foundation=selection?.record?{...selection.record,foundationSelection:selection.kind,
      foundationSearchComplete:selection.searchComplete}:null
    const protocols=await Promise.all(page.map(row=>reviewedProtocolWithTemplate(db,actor,config,unpackSavedProtocol(row,actor,config))))
    const memory=options.includeFoundation===true?selectProtocolMemoryArchive(protocols,foundation,await readProtocolMemoryBarriers(db,actor,[...protocols,...(foundation?[foundation]:[])].map(item=>item.id))):null
    return {
      ...(memory?{foundation:memory.foundation}:{}),
      protocols:memory?memory.protocols:protocols,
      hasMore,
      nextCursor: hasMore && last
        ? {before:last.saved_at_cursor,beforeId:last.protocol_id}
        : null,
    }
  })
}
export async function saveMyCoachProtocol(config, actor, input) {
  return transaction(config,actor,db=>saveMyCoachProtocolInTransaction(db,config,actor,input))
}

export async function saveMyCoachProtocolInTransaction(db,config,actor,input,readBindings=readClarityResumeBindings) {
  if(!input||input.consent!==true)
    throw new AppError('MY_COACH_PROTOCOL_CONSENT_REQUIRED', 400)
  const memoryRevision=input.expectedMemorySettingsRevision
  if(memoryRevision!==undefined&&!validMemorySelectionRevision(memoryRevision))
    throw new AppError('MY_COACH_PROTOCOL_INVALID',400)
  if(!isMyCoachProtocolId(input.protocol?.id))throw new AppError('MY_COACH_PROTOCOL_INVALID',400)
    await assertAccount(db, actor)
    await migrateLegacyMyCoachProtocols(db, actor, config)
    const id=input.protocol.id.toLowerCase()
    const row=await lockCoachDraft(db,actor,id)
    const existing=await readSavedProtocolInTransaction(db,actor,config,id,{withTemplate:false})
    const old=lockedCoachDraftValue(row,actor,config)
    const stored=old?{...old.protocol,courseSessionId:old.courseSessionId}:existing
    const courseSessionId=input.protocol.courseSessionId??stored?.courseSessionId
    const {binding,template}=await readOwnerCoachTemplate(db,actor,config,input.protocol,{
      courseSessionId,stored,includeVisits:true,readBindings})
    let protocol
    try{
      const raw={...input.protocol,...(courseSessionId!==undefined?{courseSessionId}:{}),
        ...(input.protocol.dialogueRelease===undefined&&stored?.dialogueRelease?{dialogueRelease:stored.dialogueRelease}:{})}
      protocol=assertCoachProfileArchiveProof(config,actor,normalizeMyCoachProtocol(raw,template))
      if(getScenarioModule(protocol.courseSessionId))validateScenarioModuleFinalReview(protocol)
    }catch(error){
      throw new AppError(error?.message==='MY_COACH_PROTOCOL_TOO_LARGE'?'MY_COACH_PROTOCOL_TOO_LARGE':'MY_COACH_PROTOCOL_INVALID',400)
    }
    // The existing owner-scoped encrypted draft already contains the exact
    // transcript-derived answers. A stale client Save must not erase them.
    // Reconstruct only on omission, before the ordinary CAS/promotion checks.
    try{protocol=carryAcknowledgedCoachReview(protocol,{draft:old,existing,template})}
    catch{throw new AppError('MY_COACH_DRAFT_CONFLICT',409)}
    const logicalTime=old?coachDraftLogicalTime(old,template):existing?.logicalTime??null
    if(logicalTime?.status==='unavailable')throw new AppError('MY_COACH_DRAFT_CONFLICT',409)
    const draft=await assertCoachDraftReview(db,actor,config,protocol,input.draftRevision,template,row,readBindings)
    // The lock fixes the last committed observation for review. Early endings
    // are allowed, but a client duration cannot inflate or reset this history.
    if(logicalTime?.historyKnown)protocol=normalizeMyCoachProtocol({...protocol,durationSeconds:logicalTime.elapsedSeconds},template)
    if(logicalTime&&!logicalTime.historyKnown)protocol=normalizeMyCoachProtocol({...protocol,durationSeconds:null},template)
    if(draft?.state==='finalized'&&!existing)throw new AppError('MY_COACH_PROTOCOL_CONFLICT',409)
    if(binding){
      let verifiedTime
      try{verifiedTime=clarityRunReviewPatch(binding)}catch{throw new AppError('CLARITY_SESSION_STILL_OPEN',409)}
      if(!existing&&draft?.state!=='active')throw new AppError('MY_COACH_PROTOCOL_CONFLICT',409)
      // Canonical duration comes from the exact persisted run, not the UI.
      // An independent homework opt-in still requires the normal eligibility checks.
      protocol=normalizeMyCoachProtocol({...protocol,...verifiedTime},template)
    }else if(!existing&&protocol.clarityTimeLimitReached===true){
      // Legacy unbound courses require the same exact owner/protocol timed-end
      // evidence. Never trust a submitted duration or homework flag. Historical
      // immutable archives can still be retried identically below.
      const day=clarityCourseDay(protocol.courseSessionId)
      const legacyClock=await readClarityCourseClockInTransaction(db,config,actor)
      if(!day||draft?.state!=='active'||!clarityClockTimedEnd(legacyClock,day,protocol.id.toLowerCase()))
        throw new AppError('CLARITY_SESSION_STILL_OPEN',409)
      protocol=normalizeMyCoachProtocol({...protocol,durationSeconds:1200,clarityTimeLimitReached:true},template)
    }
    // Historical immutable records predate templateVersion. Only the exact server-resolved
    // archived edition may supply its missing pin for a byte-equivalent retry.
    if(logicalTime)protocol={...protocol,logicalTime:{...logicalTime,
      status:logicalTime.status==='active'?'paused':logicalTime.status,
      ...(!logicalTime.historyKnown&&old?.protocol.durationSeconds!=null?{legacyPresentationSeconds:old.protocol.durationSeconds}:{})}}
    const lastSubstantiveEventAt=old?.lastSubstantiveEventAt??existing?.lastSubstantiveEventAt
    if(lastSubstantiveEventAt)protocol={...protocol,lastSubstantiveEventAt}
    const traversalOwner=draft?.state==='active'?draft:existing
  if(traversalOwner?.traversal)protocol={...protocol,traversal:traversalOwner.traversal,traversalHistory:traversalOwner.traversalHistory}
    const {templateVersion:retryVersion,...legacyRetry}=protocol
    const comparison=existing&&!existing.templateVersion&&retryVersion&&template?.templateVersion===retryVersion?legacyRetry:protocol
    if (existing && !sameSavedProtocol(existing, comparison))throw new AppError('MY_COACH_PROTOCOL_CONFLICT', 409)
    const result=existing?{saved:true,id:protocol.id,alreadySaved:true}:await addSavedProtocol(db, actor, config, protocol, clock(), old)
    await finalizeCoachDraft(db,actor,protocol.id,draft)
  if(memoryRevision===undefined)return result
  if(result.alreadySaved)return {...result,memorySelection:{status:'already_saved',selected:0}}
  if(!coachMemorySelectionEnabled())return {...result,memorySelection:{status:'unavailable',selected:0}}
  // Preserve the reviewed archive if the optional private memory write fails.
  await db.query('savepoint reviewed_protocol_memory')
  let memorySelection
  try{
    memorySelection=await writeReviewedProtocolMemory(db,config,actor,protocol.id.toLowerCase(),memoryRevision)
  }catch{
    await db.query('rollback to savepoint reviewed_protocol_memory')
    memorySelection={status:'unavailable',selected:0}
  }
  await db.query('release savepoint reviewed_protocol_memory')
  return {...result,memorySelection}
}
export async function deleteMyCoachProtocol(config, actor, input) {
  if (!input || input.confirmed !== true || !isMyCoachProtocolId(input.id))
    throw new AppError('MY_COACH_PROTOCOL_CONFIRMATION_REQUIRED', 400)
  return transaction(config, actor, async db => {
    await assertAccount(db, actor)
    await migrateLegacyMyCoachProtocols(db, actor, config)
    const draft=await lockCoachDraft(db,actor,input.id)
    const {rows} = await db.query(
      'delete from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2 returning protocol_id',
      [actor.id, input.id.toLowerCase()],
    )
    if (!rows.length) throw new AppError('MY_COACH_PROTOCOL_NOT_FOUND', 404)
    // Keep a non-content tombstone for even legacy reviewed records.
    // The same owner/session advisory lock excludes concurrent save/retry.
    await finalizeCoachDraft(db,actor,input.id,draft)
    return {deleted:true,id:input.id}
  })
}


// Session ratings are submitted voluntarily and separately from protocol retention.
// Reuse the existing account-encrypted envelope and optimistic revision;
 // do not write client conversation, provider output or diagnostic data.
const MY_COACH_RATING_MAX_RECORDS=40
export async function saveMyCoachRating(config,actor,raw){
  let rating
  try{rating=normalizeMyCoachRating(raw)}
  catch{throw new AppError('MY_COACH_RATING_INVALID',400)}
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    const row=await readRow(db,actor,true)
    const envelope=decode(row,actor,config)||startEnvelope()
    const archive=envelope.myCoachRatings===undefined?[]:envelope.myCoachRatings
    if(!Array.isArray(archive)||archive.length>MY_COACH_RATING_MAX_RECORDS)
      throw new AppError('MY_COACH_RATING_UNAVAILABLE',503)
    const existing=archive.find(item=>item?.sessionId===rating.sessionId)
    if(existing){
      const {savedAt:ignored,...previous}=existing
      if(JSON.stringify(previous)!==JSON.stringify(rating))
        throw new AppError('MY_COACH_RATING_CONFLICT',409)
      return {saved:true,alreadySaved:true,sessionId:rating.sessionId}
    }
    if(archive.length>=MY_COACH_RATING_MAX_RECORDS)
      throw new AppError('MY_COACH_RATING_LIMIT',409)
    envelope.myCoachRatings=[{...rating,savedAt:clock()},...archive]
    if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)
      throw new AppError('MY_COACH_RATING_LIMIT',409)
    const ciphertext=seal(envelope,sealContext(actor),config)
    let saved
    if(!row){
      saved=(await db.query(
        'insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',
        [actor.id,ciphertext])).rows[0]
    }else{
      saved=(await db.query(
        'update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',
        [actor.id,ciphertext,row.revision])).rows[0]
    }
    if(!saved)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
    return {saved:true,alreadySaved:false,sessionId:rating.sessionId}
  })
}

// One logically independent, additionally encrypted account-owned acquaintance
// record inside the existing private envelope. No new migration or plaintext
// profile in generic course responses. Existing course/rating/name writers
// preserve this member; personal-coaching deletion intentionally removes it.
// Callbacks are internal server code only. No external model calls in this tx.
const acquaintanceContext=actor=>({accountId:actor.id,recordId:actor.id,field:'my_coach.acquaintance'})
const miniContext=(actor,protocolId)=>({accountId:actor.id,recordId:protocolId,field:'my_coach.anti_stress_mini'})
const miniStored=(envelope,actor,protocolId,config)=>{
  const ciphertext=envelope?.myCoachMiniCiphertexts?.[protocolId]
  return typeof ciphertext==='string'?openSealed(ciphertext,miniContext(actor,protocolId),config):null
}
async function lockActiveMiniAccount(db,actor){
  const account=await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active' for update",[actor.id])
  if(!account.rows.length)throw new AppError('ACCOUNT_REQUIRED',401)
}

async function readMiniTemplate(db,record){
  const pin=record?.binding?.templateVersion
  if(pin===undefined&&process.env.HH_PROTOCOL_REGISTRY_ENABLED!=='true')return undefined
  // A pre-registry record keeps the original edition even after editorial publication.
  const templateVersion=pin??(record?ANTI_STRESS_MINI_VERSION:undefined)
  return resolveProtocolTemplate(db,{sessionId:ANTI_STRESS_MINI_SESSION_ID,templateVersion})
}

export async function readSavedMyCoachMini(config,actor,{runId,protocolId}){
  requireUUID(runId);requireUUID(protocolId)
  return transaction(config,actor,async db=>{
    await lockActiveMiniAccount(db,actor)
    const consent=await readClientMemoryConsent(db,actor.id)
    if(!consent.memory_enabled||!consent.sensitive_enabled)return null
    const envelope=decode(await readRow(db,actor),actor,config)
    const record=miniStored(envelope,actor,protocolId,config)
    if(record?.synthetic!==false||record.storageConsentRevision!==consent.revision||record.binding?.courseRunId!==runId)return null
    return readAntiStressMiniSession(record,{ownerId:actor.id,runId,protocolId},Date.now(),await readMiniTemplate(db,record))
  })
}

// One transaction/owner lock and the existing sealed Mini record. Native relay
// code uses this internal seam; no public handler can provide a stored record.
export async function withMyCoachMini(config,actor,selection,work,{write=false,allowCleanup=false}={}){
  if(typeof work!=='function'||write&&!selection)throw new AppError('MINI_SESSION_INVALID',400)
  if(selection){requireUUID(selection.runId);requireUUID(selection.protocolId)}
  return transaction(config,actor,async db=>{
    await lockActiveMiniAccount(db,actor)
    const consent=await readClientMemoryConsent(db,actor.id)
    if(!allowCleanup&&(!consent.memory_enabled||!consent.sensitive_enabled))throw new AppError('MEMORY_CONSENT_REQUIRED',403)
    const row=await readRow(db,actor,write)
    const envelope=decode(row,actor,config)||startEnvelope()
    const previous=selection?miniStored(envelope,actor,selection.protocolId,config):null
    const now=Date.now()
    const records=()=>Object.keys(envelope.myCoachMiniCiphertexts||{}).map(protocolId=>miniStored(envelope,actor,protocolId,config))
      .filter(record=>record?.synthetic===false&&record.ownerId===actor.id&&record.storageConsentRevision===consent.revision)
    // Capacity metadata survives consent epochs; old private answers never leave
    // this reader. Revoking/regranting consent cannot reopen an unknown socket.
    const privateWindows=()=>Object.keys(envelope.myCoachMiniCiphertexts||{}).map(protocolId=>miniStored(envelope,actor,protocolId,config))
      .filter(record=>record?.synthetic===false&&record.ownerId===actor.id)
      .map(record=>({connectionId:record.live?.connectionId??null,deadlineAt:record.live?.providerDeadlineAt??null,
        closure:record.live?.providerClosure??null}))
    const result=await work(previous,{db,consent,now,records,privateWindows,
      template:record=>readMiniTemplate(db,record),
      registry:record=>resolveProtocolTemplate(db,{sessionId:ANTI_STRESS_MINI_SESSION_ID,
        ...(record?.binding?.templateVersion?{templateVersion:record.binding.templateVersion}:{})})})
    if(!write)return result
    if(!result||!Object.hasOwn(result,'record'))throw new AppError('MINI_SESSION_INVALID',500)
    const record=result.record
    if(record===previous)return result.value
    if(record!==null&&(record?.synthetic!==false||record.ownerId!==actor.id||record.binding?.courseRunId!==selection.runId||
       record.binding?.protocolId!==selection.protocolId||(!allowCleanup&&record.storageConsentRevision!==consent.revision)))
      throw new AppError('MINI_SESSION_CONFLICT',409)
    if(allowCleanup&&record!==null&&(record.connectionId!==null||record.storageConsentRevision!==previous?.storageConsentRevision||
       record.turns!==previous.turns||record.reviewedFields!==previous.reviewedFields))
      throw new AppError('MINI_SESSION_CONFLICT',409)
    envelope.myCoachMiniCiphertexts={...envelope.myCoachMiniCiphertexts}
    if(record===null)delete envelope.myCoachMiniCiphertexts[selection.protocolId]
    else envelope.myCoachMiniCiphertexts[selection.protocolId]=seal(record,miniContext(actor,selection.protocolId),config)
    if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)throw new AppError('MINI_SESSION_STORAGE_LIMIT',409)
    const ciphertext=seal(envelope,sealContext(actor),config)
    const saved=row?await db.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',[actor.id,ciphertext,row.revision]):
      await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',[actor.id,ciphertext])
    if(!saved.rows.length)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
    return result.value
  })
}

// Internal relay writer. Browser PATCH remains restricted to owner_review.
export async function writeTrustedMyCoachMini(config,actor,event){
  const {runId,protocolId,action}=event
  return withMyCoachMini(config,actor,{runId,protocolId},async(previous,{consent,now,template:readTemplate})=>{
    const identity={ownerId:actor.id,runId,protocolId}
    const template=await readTemplate(previous)
    let record
    try{
      if(action==='start'){
        if(previous||event.consent!=='explicit_client_session_consent')throw Error()
        record={...startAntiStressMiniSession({...event,...identity,atMs:now}),storageConsentRevision:consent.revision}
        if(template)record.binding={...record.binding,templateVersion:template.templateVersion}
      }else{
        if(previous?.synthetic!==false||previous.storageConsentRevision!==consent.revision)throw Error()
        record=action==='owner_review'?applyMiniOwnerReview(previous,identity,event,now):
          applyAntiStressMiniSessionEvent(previous,{...event,...identity,atMs:now},template)
      }
    }catch{throw new AppError('MINI_SESSION_CONFLICT',409)}
    const view=readAntiStressMiniSession(record,identity,now,template)
    if(!view)throw new AppError('MINI_SESSION_CONFLICT',409)
    return {record,value:view}
  },{write:true})
}
export async function withMyCoachAcquaintance(config,actor,work,{write=false,allowDelete=false,allowReadWithoutConsent=false}={}){
  if(typeof work!=='function')throw new AppError('MY_COACH_ACQUAINTANCE_INVALID',400)
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    const account=(await db.query("select id,display_name from app.accounts where id=$1 and status='active' and onboarding_state='active' for update",[actor.id])).rows[0]
    if(!account)throw new AppError('ACCOUNT_REQUIRED',401)
    // Consent writers lock this same account even when it has no settings row.
    // First-party Save and a disclosed introduction are authorized by their handlers.
    // An explicit account opt-out takes precedence over either action.
    const settings=(await db.query('select memory_enabled,sensitive_enabled,third_party_inference_enabled,revision from app_private.client_ai_memory_settings where account_id=$1 for share',[actor.id])).rows[0]||null
    if(!allowDelete&&!allowReadWithoutConsent&&settings&&settings.memory_enabled!==true)throw new AppError('MEMORY_CONSENT_REQUIRED',403)
    const row=await readRow(db,actor,true)
    const envelope=decode(row,actor,config)||startEnvelope()
    const stored=envelope.myCoachAcquaintanceCiphertext===undefined?null:
      unpackAcquaintanceRecord(openSealed(envelope.myCoachAcquaintanceCiphertext,acquaintanceContext(actor),config))
    const result=await work(stored,{db,consent:settings,readGreetingIdentity:()=>greetingIdentityForAccount(db,config,actor,false,process.env)})
    if(!write)return result
    if(!result||!Object.hasOwn(result,'record'))throw new AppError('MY_COACH_ACQUAINTANCE_INVALID',500)
    if(result.record===null){
      delete envelope.myCoachAcquaintanceCiphertext
      if(!row)return result.value
    }else{
      if(settings&&settings.memory_enabled!==true)throw new AppError('MEMORY_CONSENT_REQUIRED',403)
      envelope.myCoachAcquaintanceCiphertext=seal(packAcquaintanceRecord(result.record),acquaintanceContext(actor),config)
    }
    if(result.forgetAcquaintanceName&&envelope.myCoachPreferredName?.acquaintanceProtocolId){
      const prior=envelope.myCoachPreferredName
      if(account.display_name===prior.name){
        await db.query('update app.accounts set display_name=$2,updated_at=now() where id=$1',[actor.id,prior.previousDisplayName??''])
      }
      if(prior.previousPreference)envelope.myCoachPreferredName=prior.previousPreference
      else delete envelope.myCoachPreferredName
    }
    if(result.preferredName!==undefined){
      const name=coachOpeningNameCandidate(result.preferredName)
      if(!name||name!==result.preferredName)throw new AppError('MY_COACH_NAME_INVALID',400)
      const prior=envelope.myCoachPreferredName
      envelope.myCoachPreferredName={name,version:randomUUID(),updatedAt:clock(),acquaintanceProtocolId:result.record.protocolId,
        previousDisplayName:prior?.acquaintanceProtocolId?prior.previousDisplayName:account.display_name,
        previousPreference:prior?.acquaintanceProtocolId?prior.previousPreference:prior||null}
      const updated=await db.query('update app.accounts set display_name=$2,updated_at=now() where id=$1 returning id',[actor.id,name])
      if(!updated.rows.length)throw new AppError('MY_COACH_NAME_UNAVAILABLE',503)
    }
    if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)
      throw new AppError('MY_COACH_ACQUAINTANCE_LIMIT',409)
    const ciphertext=seal(envelope,sealContext(actor),config)
    const saved=row?await db.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',[actor.id,ciphertext,row.revision]):
      await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',[actor.id,ciphertext])
    if(!saved.rows.length)throw new AppError('PERSONAL_COACH_REVISION_CONFLICT',409)
    return result.value
  })
}

// Explicit account delivery settings. Reuse the encrypted envelope and the
// established revision guard. No client text, inferred trait, or provider grant.
function coachCommunicationStyleView(envelope){
  try{return readCoachCommunicationStyle(envelope?.myCoachCommunicationStyle)}
  catch{throw new AppError('MY_COACH_STYLE_UNAVAILABLE',503)}
}
export async function readMyCoachCommunicationStyle(config,actor){
  return transaction(config,actor,async db=>{
    await assertAccount(db,actor)
    return {accountId:actor.id,...coachCommunicationStyleView(decode(await readRow(db,actor),actor,config))}
  })
}
export async function writeMyCoachCommunicationStyle(config,actor,raw){
  try{normalizeCoachCommunicationWrite(raw)}catch{throw new AppError('MY_COACH_STYLE_INVALID',400)}
  return transaction(config,actor,async db=>{
    await lockActiveMiniAccount(db,actor)
    const row=await readRow(db,actor,true)
    const envelope=decode(row,actor,config)||startEnvelope()
    const current=coachCommunicationStyleView(envelope)
    if(current.version!==raw.expectedVersion)throw new AppError('MY_COACH_STYLE_CONFLICT',409)
    envelope.myCoachCommunicationStyle=nextCoachCommunicationStyle(envelope.myCoachCommunicationStyle,raw,randomUUID())
    if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)
      throw new AppError('MY_COACH_STYLE_UNAVAILABLE',503)
    const ciphertext=seal(envelope,sealContext(actor),config)
    const result=row?await db.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',[actor.id,ciphertext,row.revision]):
      await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',[actor.id,ciphertext])
    if(!result.rows.length)throw new AppError('MY_COACH_STYLE_CONFLICT',409)
    return {accountId:actor.id,saved:true,...coachCommunicationStyleView(envelope)}
  })
}


// Account-owned explicit written preferences share the existing encrypted
// personal coaching envelope. No additional table, transcript or inference grant.
function chatAccountPreferenceView(envelope){
 try{return readChatAccountPreferences(envelope?.myCoachChatPersonalization)}
 catch{throw new AppError('MY_COACH_CHAT_PREFERENCES_UNAVAILABLE',503)}
}
export async function readMyCoachChatPersonalization(config,actor){
 return transaction(config,actor,async db=>{
  await assertAccount(db,actor)
  const envelope=decode(await readRow(db,actor),actor,config)
  return {accountId:actor.id,...chatAccountPreferenceView(envelope)}
 })
}
export async function writeMyCoachChatPersonalization(config,actor,raw){
 let input
 try{
  input=normalizeChatAccountPreferenceWrite(raw)
  if(input.settings.background){
   const checked=normalizeCoachingBrainInput({sessionId:'00000000-0000-4000-8000-000000000001',locale:'en',consent:true,message:input.settings.background,turns:[]})
   if(coachingBrainSafety(checked))throw Error('MY_COACH_CHAT_PREFERENCES_INVALID')
  }
 }catch{throw new AppError('MY_COACH_CHAT_PREFERENCES_INVALID',400)}
 return transaction(config,actor,async db=>{
  await lockActiveMiniAccount(db,actor)
  const row=await readRow(db,actor,true),envelope=decode(row,actor,config)||startEnvelope()
  if(chatAccountPreferenceView(envelope).version!==input.expectedVersion)throw new AppError('MY_COACH_CHAT_PREFERENCES_CONFLICT',409)
  envelope.myCoachChatPersonalization=nextChatAccountPreferences(envelope.myCoachChatPersonalization,raw,randomUUID())
  if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)throw new AppError('MY_COACH_CHAT_PREFERENCES_UNAVAILABLE',503)
  const ciphertext=seal(envelope,sealContext(actor),config)
  const result=row?await db.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',[actor.id,ciphertext,row.revision]):
   await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',[actor.id,ciphertext])
  if(!result.rows.length)throw new AppError('MY_COACH_CHAT_PREFERENCES_CONFLICT',409)
  return {accountId:actor.id,saved:true,...chatAccountPreferenceView(envelope)}
 })
}

// Account-owned character and format presets; independent of the legacy four delivery settings.
export async function readMyCoachSkillPreference(config,actor,personaId,mode){
 return transaction(config,actor,async db=>{
  await assertAccount(db,actor)
  const envelope=decode(await readRow(db,actor),actor,config)
  try{return {accountId:actor.id,personaId,mode,...readCoachPreferenceEnvelope(envelope,personaId,mode)}}
  catch{throw new AppError('MY_COACH_SKILLS_UNAVAILABLE',503)}
 })
}
export async function writeMyCoachSkillPreference(config,actor,raw){
 try{normalizeCoachSkillWrite(raw)}catch{throw new AppError('MY_COACH_SKILLS_INVALID',400)}
 return transaction(config,actor,async db=>{
  await lockActiveMiniAccount(db,actor)
  const row=await readRow(db,actor,true),envelope=decode(row,actor,config)||startEnvelope()
  let current
  try{current=readCoachPreferenceEnvelope(envelope,raw.personaId,raw.mode)}catch{throw new AppError('MY_COACH_SKILLS_UNAVAILABLE',503)}
  if(current.version!==raw.expectedVersion)throw new AppError('MY_COACH_SKILLS_CONFLICT',409)
  const nextVersion=randomUUID()
  Object.assign(envelope,nextCoachPreferenceEnvelope(envelope,raw,nextVersion))
  if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)throw new AppError('MY_COACH_SKILLS_UNAVAILABLE',503)
  const ciphertext=seal(envelope,sealContext(actor),config)
  const result=row?await db.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',[actor.id,ciphertext,row.revision]):
   await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',[actor.id,ciphertext])
  if(!result.rows.length)throw new AppError('MY_COACH_SKILLS_CONFLICT',409)
  return {accountId:actor.id,personaId:raw.personaId,mode:raw.mode,saved:true,...readCoachPreferenceEnvelope(envelope,raw.personaId,raw.mode)}
 })
}

// Owner-private inbox display state, never model context.
export async function readMyCoachChatReceipts(config,actor){
 return transaction(config,actor,async db=>{
  await assertAccount(db,actor)
  return decode(await readRow(db,actor),actor,config)?.myCoachChatReadReceipts||{}
 })
}
export async function writeMyCoachChatReceipt(config,actor,coachId,key){
 return transaction(config,actor,async db=>{
  await lockActiveMiniAccount(db,actor)
  const row=await readRow(db,actor,true),envelope=decode(row,actor,config)||startEnvelope()
  const previous=envelope.myCoachChatReadReceipts?.[coachId],next=nextCoachChatReceipt(previous,key)
  if(JSON.stringify(previous)===JSON.stringify(next))return {accountId:actor.id,saved:true}
  envelope.myCoachChatReadReceipts={...envelope.myCoachChatReadReceipts,[coachId]:next}
  if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)throw new AppError('MY_COACH_CHAT_RECEIPT_UNAVAILABLE',503)
  const ciphertext=seal(envelope,sealContext(actor),config)
  const result=row?await db.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',[actor.id,ciphertext,row.revision]):
   await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',[actor.id,ciphertext])
  if(!result.rows.length)throw new AppError('MY_COACH_CHAT_RECEIPT_CONFLICT',409)
  return {accountId:actor.id,saved:true}
 })
}


// Explicit catalog choices share the existing encrypted account envelope.
// They cannot reserve a session or grant access.
function coachCatalogPreferenceView(envelope){
 try{return readCoachCatalogPreferences(envelope?.myCoachCatalogPreferences)}
 catch{throw new AppError('MY_COACH_CATALOG_UNAVAILABLE',503)}
}
export async function readMyCoachCatalogPreferences(config,actor){
 return transaction(config,actor,async db=>{
  await assertAccount(db,actor)
  return {accountId:actor.id,...coachCatalogPreferenceView(decode(await readRow(db,actor),actor,config))}
 })
}
export async function writeMyCoachCatalogPreferences(config,actor,raw){
 let input
 try{
  input=normalizeCoachCatalogWrite(raw)
  if(input.action==='select-course'&&!PUBLIC_COACH_OFFER_IDS.includes(input.courseId))throw Error('MY_COACH_CATALOG_INVALID')
 }catch{throw new AppError('MY_COACH_CATALOG_INVALID',400)}
 return transaction(config,actor,async db=>{
  await lockActiveMiniAccount(db,actor)
  const row=await readRow(db,actor,true),envelope=decode(row,actor,config)||startEnvelope()
  if(coachCatalogPreferenceView(envelope).version!==input.expectedVersion)throw new AppError('MY_COACH_CATALOG_CONFLICT',409)
  envelope.myCoachCatalogPreferences=nextCoachCatalogPreferences(envelope.myCoachCatalogPreferences,input,randomUUID())
  if(Buffer.byteLength(JSON.stringify(envelope),'utf8')>MY_COACH_ENVELOPE_MAX_BYTES)throw new AppError('MY_COACH_CATALOG_UNAVAILABLE',503)
  const ciphertext=seal(envelope,sealContext(actor),config)
  const result=row?await db.query('update app_private.personal_coaching_sessions set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning revision',[actor.id,ciphertext,row.revision]):
   await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning revision',[actor.id,ciphertext])
  if(!result.rows.length)throw new AppError('MY_COACH_CATALOG_CONFLICT',409)
  return {accountId:actor.id,saved:true,...coachCatalogPreferenceView(envelope)}
 })
}
