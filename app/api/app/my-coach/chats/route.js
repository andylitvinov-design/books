import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {listMyCoachProtocols} from '@/lib/app/personal-coaching.js'
import {listCoachDrafts} from '@/lib/app/my-coach-protocol-drafts.js'
import {readMyPageCourses} from '@/lib/app/my-page-courses-server.js'
import {listClarityRuns} from '@/lib/app/clarity-course-runs.js'
import {summarizeClarityRuns} from '@/lib/app/my-page-courses.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {projectCoachChats,projectJournalCoachChats} from '@/lib/app/personal-chats.mjs'
import {createDaybookJournalRepository} from '@/lib/app/daybook-journal.js'
import {readNativeProtocolPageJournal} from '@/lib/coaching/native-protocol-page.mjs'
import {readCoachFormatJournalView} from '@/lib/coaching/coach-format-journal-contract.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'

// Bounded history scan: an incomplete scan can never be called an empty inbox.
// Reuse the existing owner-verified stores, never expose dialogue text.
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
  if(new URL(request.url).searchParams.size)throw new AppError('INVALID_QUERY',400)
  await consumeRate(config,{op:'personal-chats-list',actor:actor.id},30,3600)
  const journalRepo=createDaybookJournalRepository(config)
  const [saved,drafts,course,clarity,journal]=await Promise.allSettled([
   scan(cursor=>listMyCoachProtocols(config,actor,cursor),'protocols'),
   scan(cursor=>listCoachDrafts(config,actor,{...cursor,view:'summary'}),'drafts'),
   readMyPageCourses(config,actor,{enrollmentsOnly:true}),
   listClarityRuns(config,actor,{optionalSchema:true}),
   scan(before=>journalRepo.list(actor,{limit:50,before}),'entries',true)
  ])
  const value=r=>r.status==='fulfilled'?r.value:null
  const s=value(saved),d=value(drafts),c=value(course),cl=value(clarity),j=value(journal)
  const native=projectJournalCoachChats(j?.rows,PUBLIC_COACH_PERSONA_IDS,{readNative:readNativeProtocolPageJournal,readFormat:readCoachFormatJournalView})
  return auth.apply(NextResponse.json({
   accountId:actor.id,coaches:projectCoachChats(s?.rows,d?.rows,PUBLIC_COACH_PERSONA_IDS,native.groups),
   coachesPartial:!s||!d||!j||s.partial||d.partial||j.partial||native.partial,
   courses:[...(Array.isArray(c?.courses)?c.courses:[]),...summarizeClarityRuns(cl?.runs)],
   coursesPartial:!Array.isArray(c?.courses)||c.courseHistoryIncomplete!==false||!!c.therapyNextCursor||!!c.businessNextCursor||!Array.isArray(cl?.runs)||!!cl.nextCursor
  },{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
