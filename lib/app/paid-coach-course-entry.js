import 'server-only'
import {randomUUID} from 'node:crypto'
import {AppError,canonicalJSON,requireUUID,onlyKeys} from '../assessments/contracts.js'
import {seal,openSealed} from './crypto.js'
import {transaction} from './database.js'
import {readCourseMemorySource,courseMemoryCorrectionId} from './coach-format-course-memory.js'
import {coachFormatDraftTemplates} from '../coaching/coach-format-draft-templates.mjs'
import {paidCourseEntrySelection} from '../coaching/scenario-modules/paid-course-entry-route.mjs'
import {registeredPaidCourseCreditAccess} from './paid-coach-course-credit-access.js'
import {getCoachPersona,localCoachText} from '../coaching/persona-registry-public.mjs'
import {paidEntryVoiceDescriptor} from '../coaching/scenario-modules/paid-course-entry-voice.mjs'
import {createPaidCourseEntry,resolvePaidCourseHistory,paidCoursePresentationDelivered,paidCourseHumanChoice,resolvePaidCourseAccess,recheckPaidCourseAccess} from '../coaching/scenario-modules/paid-course-entry.mjs'
import {paidCourseWalletQuote,paidCourseRuntimeHref} from '../coaching/scenario-modules/paid-course-entry-funding.mjs'
import {projectPaidCourseEntryHistory,unavailablePaidCourseHistory} from '../coaching/scenario-modules/paid-course-entry-history.mjs'

const MAX_ROWS=64,MAX_BYTES=8*1024*1024,LIFETIME=15*60_000,FUNDING_LIFETIME=24*60*60_000
const entryLifetime=stage=>['payment','blocked'].includes(stage)?FUNDING_LIFETIME:LIFETIME
const fail=(code='PAID_COURSE_ENTRY_INVALID',status=400)=>{throw new AppError(code,status)}
const templatesFor=(programId,variant)=>coachFormatDraftTemplates().filter(t=>t.programId===programId&&t.variant===variant)
const same=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
function selection(input,actor,attemptId){
 const selected=paidCourseEntrySelection(input.locale,input.programId,input.variant,input.coachId)
 if(!selected||selected.variant!==input.variant)fail()
 const {locale,programId,variant,coachId}=selected
 const templates=templatesFor(programId,variant),releases=new Set(templates.map(t=>t.sourceScenarioVersion))
 return {accountId:actor.id,programId,variant,coachId,locale,attemptId,releaseId:releases.size===1?[...releases][0]:'unregistered'}
}
async function activeAccount(db,actor){
 if(!(await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active' for share",[actor.id])).rows[0])fail('ACCOUNT_REQUIRED',401)
}
export async function readPaidCourseEntryHistory(config,actor,scope,{withTransaction=transaction,readSource=readCourseMemorySource}={}){
 if(actor.id!==scope.accountId)fail('ACCOUNT_CHANGED',409)
 const templates=templatesFor(scope.programId,scope.variant)
 if(!templates.length||scope.releaseId==='unregistered')return unavailablePaidCourseHistory()
 return withTransaction(config,actor,async db=>{
  await activeAccount(db,actor)
  // Previous pinned versions must not silently look like an empty history.
  const sql="with picked as (select b.protocol_id,b.course_run_id,b.session_id,b.release_id,b.template_version,e.id,e.revision,e.created_at,e.payload_ciphertext from app_private.protocol_template_run_bindings b join app_private.protocol_templates t on t.session_id=b.session_id and t.release_id=b.release_id and t.version=b.template_version left join app_private.daybook_entries e on e.account_id=b.account_id and e.id=b.protocol_id where b.account_id=$1 and b.release_id=$2 and (b.session_id=any($3::text[]) or t.payload->>'programId'=$4) order by b.protocol_id limit $5), sized as (select *,sum(coalesce(octet_length(payload_ciphertext),0)) over() as total_bytes from picked) select protocol_id,course_run_id,session_id,release_id,template_version,id,revision,created_at,total_bytes,case when total_bytes<=$6 then payload_ciphertext end as payload_ciphertext from sized"
  const {rows}=await db.query(sql,[actor.id,scope.variant,templates.map(t=>t.sessionId),scope.programId,MAX_ROWS+1,MAX_BYTES])
  if(rows.length>MAX_ROWS||rows.some(r=>!Number.isSafeInteger(Number(r.total_bytes))||Number(r.total_bytes)<0||Number(r.total_bytes)>MAX_BYTES))return unavailablePaidCourseHistory()
  const corrections=rows.map(r=>courseMemoryCorrectionId(r.protocol_id))
  const {rows:changed}=corrections.length?await db.query("select id from app_private.daybook_entries where account_id=$1 and id=any($2::uuid[]) union select entry_id as id from app_private.daybook_entry_receipts where account_id=$1 and entry_id=any($2::uuid[]) and operation='delete'",[actor.id,corrections]):{rows:[]}
  const blocked=new Set(changed.map(r=>r.id))
  const records=rows.map((r,i)=>{
   let view=null
   try{view=readSource(r,actor,config)}catch{}
   return {view,createdAt:r.created_at,correction:blocked.has(corrections[i])}
  })
  return projectPaidCourseEntryHistory({scope,templates,records,complete:true})
 })
}
// This read-only readiness check is not a credit tariff, debit or entitlement.
export async function readPaidCourseEntryAccess(config,actor,state,{withTransaction=transaction,creditAccess=registeredPaidCourseCreditAccess}={}){
 if(state.scope.accountId!==actor.id||state.stage!=='access')fail('PAID_COURSE_ACCESS_SCOPE',409)
 const scope=state.scope,receipt={scope,intent:state.intent,runId:state.runId,checkpointId:state.checkpointId,status:'unavailable'}
 if(state.history==='unavailable')return {...receipt,reason:'HISTORY_UNAVAILABLE'}
 const templates=templatesFor(scope.programId,scope.variant)
 if(!templates.length)return {...receipt,reason:'RUNTIME_NOT_REGISTERED'}
 const published=await withTransaction(config,actor,async db=>{
  await activeAccount(db,actor)
  const {rows}=await db.query('select session_id,version from app_private.protocol_template_heads where release_id=$1 and session_id=any($2::text[])',[scope.variant,templates.map(t=>t.sessionId)])
  return templates.every(t=>rows.some(h=>h.session_id===t.sessionId&&h.version===t.templateVersion))
 })
 if(!published)return {...receipt,reason:'RUNTIME_NOT_PUBLISHED'}
 // The actual wallet and course authorizer own their own transaction and
 // recheck the exact template/version inside it. No nested account lock.
 return creditAccess(config,actor,state,{templates})
}
const context=(actor,id)=>({accountId:actor.id,recordId:id,field:'coach.paid_entry'})
function session(actor){if(typeof actor.claims?.session_id!=='string'||!actor.claims.session_id)fail('ACCOUNT_REQUIRED',401);return actor.claims.session_id}
function project(state,history,proof,reason=null){
 return {accountId:state.scope.accountId,attemptId:state.scope.attemptId,stage:state.stage,history:history.status,proof,reason,...(state.stage==='payment'?{walletQuote:state.walletQuote}:{}),...(state.stage==='ready'?{launchHref:state.launchHref}: {})}
}
function issue(config,actor,state,history,now,reason=null){
 return project(state,history,seal({state,history,session:session(actor),issuedAt:now,expiresAt:now+entryLifetime(state.stage)},context(actor,state.scope.attemptId),config),reason)
}
function restore(config,actor,input,now){
 const id=requireUUID(input.attemptId)
 if(typeof input.proof!=='string'||input.proof.length>8000)fail()
 let v
 try{v=openSealed(input.proof,context(actor,id),config)}catch{fail('PAID_COURSE_ENTRY_EXPIRED',409)}
 if(v?.session!==session(actor)||!Number.isSafeInteger(v.issuedAt)||v.issuedAt>now||!Number.isSafeInteger(v.expiresAt)||v.expiresAt<=now||v.expiresAt!==v.issuedAt+entryLifetime(v.state?.stage)||
  v.state?.scope?.attemptId!==id||v.state.scope.accountId!==actor.id||!v.history)fail('PAID_COURSE_ENTRY_EXPIRED',409)
 if(!same(selection(v.state.scope,actor,id),v.state.scope))fail('PAID_COURSE_ENTRY_EXPIRED',409)
 return v
}
export async function paidCoachCourseEntry(config,actor,input,{readHistory=readPaidCourseEntryHistory,readAccess=readPaidCourseEntryAccess,now=Date.now()}={}){
 session(actor)
 if(input?.action==='prepare'){
  onlyKeys(input,['action','programId','variant','coachId','locale'])
  const scope=selection(input,actor,randomUUID()),history=await readHistory(config,actor,scope)
  return issue(config,actor,resolvePaidCourseHistory(createPaidCourseEntry(scope),{scope,...history}),history,now)
 }
 const recheck=input?.action==='recheck'
 onlyKeys(input,recheck?['action','attemptId','proof']:['action','attemptId','proof','choice'])
 if(!recheck&&(input?.action!=='choice'||!['accept','continue','restart','decline'].includes(input.choice)))fail()
 const prior=restore(config,actor,input,now),before=prior.state
 if(!recheck&&input.choice==='decline')return project(paidCourseHumanChoice(before,'decline'),prior.history,null)
 if(recheck?!['payment','blocked'].includes(before.stage):!['presentation','history-choice'].includes(before.stage))fail('PAID_COURSE_ENTRY_STALE',409)
 const history=await readHistory(config,actor,before.scope)
 if(!same(history,prior.history)){
  const current=resolvePaidCourseHistory(createPaidCourseEntry(before.scope),{scope:before.scope,...history})
  return issue(config,actor,current,history,now,'HISTORY_CHANGED')
 }
 const ready=before.stage==='presentation'?paidCoursePresentationDelivered(before):before
 const next=recheck?recheckPaidCourseAccess(before):paidCourseHumanChoice(ready,input.choice)
 if(next===ready||!next)fail()
 if(next.stage!=='access')return issue(config,actor,next,history,now)
 const receipt=await readAccess(config,actor,next)
 let final=resolvePaidCourseAccess(next,receipt)
 if(final.stage==='payment'){
  const walletQuote=paidCourseWalletQuote(receipt,final.quote)
  if(!walletQuote)final=resolvePaidCourseAccess(next,{...receipt,status:'unavailable'})
  else final={...final,walletQuote}
 }
 if(final.stage==='ready'){
  // Only a registered runtime supplies an independently admitted same-origin
  // launch. Never derive a session URL from a wallet balance or return link.
  if(!paidCourseRuntimeHref(receipt.launchHref,next.scope.locale))final=resolvePaidCourseAccess(next,{...receipt,status:'unavailable'})
  else final={...final,launchHref:receipt.launchHref}
 }
 if(!['blocked','payment','ready'].includes(final.stage))fail('PAID_COURSE_ACCESS_UNAVAILABLE',503)
 // Preserve the affirmative choice for fresh server readback after payment,
 // errors or an unavailable service. The proof never carries admission itself.
 return final.stage==='ready'?project(final,history,null):issue(config,actor,final,history,now,receipt.reason||null)
}

 // Called only by the existing owner-native admission service before minting.
 // The caller has already verified owner identity and nonpersonal consent.
 export async function preparePaidEntryVoice(config,actor,input,nativeSelection,{readHistory=readPaidCourseEntryHistory,now=Date.now()}={}){
  if(!input||typeof input!=='object'||Array.isArray(input))fail()
  onlyKeys(input,['attemptId','proof'])
  const prior=restore(config,actor,input,now),state=prior.state,scope=state.scope
  if(!['presentation','history-choice'].includes(state.stage)||scope.coachId!==nativeSelection.personaId||scope.locale!==nativeSelection.locale||
   nativeSelection.courseSessionId!=='acquaintance_public'||!['ru','en'].includes(scope.locale))fail('PAID_COURSE_ENTRY_STALE',409)
  const history=await readHistory(config,actor,scope)
  if(!same(history,prior.history))fail('PAID_COURSE_ENTRY_STALE',409)
  const course=paidCourseEntrySelection(scope.locale,scope.programId,scope.variant,scope.coachId)?.course
  const coach=getCoachPersona(scope.coachId)
  return paidEntryVoiceDescriptor({scope,stage:state.stage,history:history.status,courseTitle:course?.title,
   description:course?.description,coachName:localCoachText(coach?.name,scope.locale),approach:localCoachText(coach?.approach,scope.locale)})
 }
