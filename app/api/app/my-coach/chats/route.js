import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,safeError,readBody} from '@/lib/app/http'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {listMyCoachProtocols,readMyCoachChatReceipts,writeMyCoachChatReceipt} from '@/lib/app/personal-coaching.js'
import {listCoachInboxDrafts} from '@/lib/app/my-coach-protocol-drafts.js'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '@/lib/coaching/coach-session-recovery.mjs'
import {isMyCoachProtocolId} from '@/lib/personal-coaching/protocol-archive.mjs'
import {readMyPageCourses} from '@/lib/app/my-page-courses-server.js'
import {listClarityRuns} from '@/lib/app/clarity-course-runs.js'
import {summarizeClarityRuns} from '@/lib/app/my-page-courses.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {projectCoachChats,projectJournalCoachChats} from '@/lib/app/personal-chats.mjs'
import {createDaybookJournalRepository} from '@/lib/app/daybook-journal.js'
import {readNativeProtocolPageJournal} from '@/lib/coaching/native-protocol-page.mjs'
import {readCoachFormatJournalView} from '@/lib/coaching/coach-format-journal-contract.mjs'
import {projectCoachChatInbox} from '@/lib/app/coach-chat-inbox.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'

// Bounded history scan: an incomplete scan can never be called an empty inbox.
// Owner-verified stores: bounded preview in directory, selected coach only in thread.
async function scan(read,key,journal=false){
 const rows=[]
 let cursor=journal?null:{}
 try{
  for(let page=0;page<5;page++){
   const result=await read(cursor)
   if(!Array.isArray(result?.[key]))return {rows,partial:true}
   rows.push(...result[key])
   if(journal?result.nextCursor===null:result.hasMore===false)return {rows,partial:false}
   if(!result.nextCursor)return {rows,partial:true}
   cursor=result.nextCursor
  }
 }catch{}
 return {rows,partial:true}
}
export async function GET(request){
 let auth
 try{
  const config=getAppConfig()
  requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  const params=new URL(request.url).searchParams,coachId=params.get('coach')
  if(params.size&&(params.size!==1||!PUBLIC_COACH_PERSONA_IDS.includes(coachId)))throw new AppError('INVALID_QUERY',400)
  await consumeRate(config,{op:coachId?'personal-chat-thread':'personal-chats-list',actor:actor.id},coachId?120:30,3600)
  const journalRepo=createDaybookJournalRepository(config)
  const [saved,drafts,course,clarity,journal,receipt]=await Promise.allSettled([
   scan(cursor=>listMyCoachProtocols(config,actor,cursor),'protocols'),
   scan(cursor=>listCoachInboxDrafts(config,actor,cursor),'drafts'),
   coachId?null:readMyPageCourses(config,actor,{enrollmentsOnly:true}),
   coachId?null:listClarityRuns(config,actor,{optionalSchema:true}),
   scan(before=>journalRepo.list(actor,{limit:50,before}),'entries',true),
   readMyCoachChatReceipts(config,actor)
  ])
  const value=r=>r.status==='fulfilled'?r.value:null
  const s=value(saved),d=value(drafts),c=value(course),cl=value(clarity),j=value(journal)
  const native=projectJournalCoachChats(j?.rows,PUBLIC_COACH_PERSONA_IDS,{readNative:readNativeProtocolPageJournal,readFormat:readCoachFormatJournalView})
  const groups=projectCoachChats(s?.rows,d?.rows,PUBLIC_COACH_PERSONA_IDS,native.groups)
  const partial=!!(!s||!d||!j||s.partial||d.partial||j.partial||native.partial)
  const inbox=projectCoachChatInbox(groups,s?.rows,d?.rows,value(receipt),coachId)
  if(coachId){
   const thread=inbox[0]||null
   const key=thread?.latestIncomingKey
   const readProof=key&&thread.messages.some(m=>m.key===key)&&actor.claims?.session_id
    ?issueCoachRecoveryProof(config.encryptionKey,['coach-inbox-read',actor.id,actor.claims.session_id,coachId,key],Date.now()):null
   return auth.apply(NextResponse.json({accountId:actor.id,coachId,thread,partial,readProof},{headers:PRIVATE_HEADERS}))
  }
  return auth.apply(NextResponse.json({
   accountId:actor.id,coaches:inbox,
   coachesPartial:partial,
   courses:[...(Array.isArray(c?.courses)?c.courses:[]),...summarizeClarityRuns(cl?.runs)],
   coursesPartial:!Array.isArray(c?.courses)||c.courseHistoryIncomplete!==false||!!c.therapyNextCursor||!!c.businessNextCursor||!Array.isArray(cl?.runs)||!!cl.nextCursor
  },{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}

export async function POST(request){
 let auth
 try{
  const config=getAppConfig();requireSameOrigin(request,config)
  auth=createRequestAuth(request,config);const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  if(new URL(request.url).searchParams.size)throw new AppError('INVALID_QUERY',400)
  const input=await readBody(request,1024)
  if(Object.keys(input).length!==3||!PUBLIC_COACH_PERSONA_IDS.includes(input.coachId)||typeof input.key!=='string'||!/^[a-f0-9]{64}$/.test(input.key)||!actor.claims?.session_id)throw new AppError('INVALID_CHAT_RECEIPT',400)
  await consumeRate(config,{op:'personal-chat-receipt',actor:actor.id},120,3600)
  const {coachId,key}=input
  if(typeof input.proof==='string'){
   if(!verifyCoachRecoveryProof(config.encryptionKey,['coach-inbox-read',actor.id,actor.claims.session_id,coachId,key],input.proof,Date.now(),15*60_000))throw new AppError('INVALID_CHAT_RECEIPT',400)
  }else if(isMyCoachProtocolId(input.draftId)){
   // Live receipt is accepted only after an exact owner-verified saved turn,
   // not on streaming text, a speculative save ACK or a different coach.
   const {drafts}=await listCoachInboxDrafts(config,actor,{draftId:input.draftId})
   const groups=projectCoachChats([],drafts,PUBLIC_COACH_PERSONA_IDS)
   const thread=projectCoachChatInbox(groups,[],drafts,null,coachId)[0]
   if(thread?.latestIncomingKey!==key)throw new AppError('INVALID_CHAT_RECEIPT',409)
  }else throw new AppError('INVALID_CHAT_RECEIPT',400)
  return auth.apply(NextResponse.json(await writeMyCoachChatReceipt(config,actor,coachId,key),{headers:PRIVATE_HEADERS}))
 }catch(error){const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS});return auth?auth.apply(response):response}
}
