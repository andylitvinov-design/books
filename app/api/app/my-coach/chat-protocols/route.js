import {NextResponse} from 'next/server'
import {getAppConfig,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {consumeRate} from '@/lib/app/database'
import {AppError} from '@/lib/assessments/contracts'
import {listMyCoachProtocols} from '@/lib/app/personal-coaching.js'
import {listCoachDrafts} from '@/lib/app/my-coach-protocol-drafts.js'
import {createDaybookJournalRepository} from '@/lib/app/daybook-journal.js'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {readNativeProtocolPageJournal} from '@/lib/coaching/native-protocol-page.mjs'
import {readCoachFormatJournalView} from '@/lib/coaching/coach-format-journal-contract.mjs'
import {projectCoachProtocolCards} from '@/lib/app/coach-chat-protocol-cards.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'

// Bounded existing owner archive readers. Partial data must never be described as empty.
async function scan(read,key,journal=false){
 const rows=[]
 let cursor=journal?null:{}
 try{
  for(let page=0;page<5;page++){
   const result=await read(cursor)
   if(!Array.isArray(result?.[key]))break
   rows.push(...result[key])
   if(journal?result.nextCursor===null:result.hasMore===false)return {rows,partial:false}
   if(!result.nextCursor)break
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
  if([...params.keys()].length!==1||!PUBLIC_COACH_PERSONA_IDS.includes(coachId))throw new AppError('INVALID_QUERY',400)
  await consumeRate(config,{op:'coach-chat-protocol-cards',actor:actor.id},30,60)
  const repo=createDaybookJournalRepository(config)
  const [saved,drafts,journal]=await Promise.all([
   scan(cursor=>listMyCoachProtocols(config,actor,cursor),'protocols'),
   scan(cursor=>listCoachDrafts(config,actor,{...cursor,view:'summary'}),'drafts'),
   scan(before=>repo.list(actor,{limit:50,before}),'entries',true)
  ])
  const {cards,truncated}=projectCoachProtocolCards({saved:saved.rows,drafts:drafts.rows,journal:journal.rows},coachId,{readNative:readNativeProtocolPageJournal,readFormat:readCoachFormatJournalView})
  return auth.apply(NextResponse.json({accountId:actor.id,coachId,cards,partial:saved.partial||drafts.partial||journal.partial||truncated},{headers:PRIVATE_HEADERS}))
 }catch(error){
  const e=safeError(error),response=NextResponse.json({error:e.code},{status:e.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
