import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {coachMemorySelectionEnabled} from '@/lib/app/my-coach-memory-selection'
import {AppError} from '@/lib/assessments/contracts'
import {listCoachDrafts,saveCoachDraft,stepCoachDraftClock,discardCoachDraft,resumeCoachDraft,clarityRelayRecovery,stepCoachProfileDraft,stepCoachCourseGate,recallCoachCourseCheckpoint} from '@/lib/app/my-coach-protocol-drafts'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
async function handle(request,write){
 let auth
 try{
  const config=getAppConfig()
  if(write)requireSameOrigin(request,config);else requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  let result
  if(write){
   const input=await readBody(request,1800000)
   if(!input||typeof input!=='object'||Array.isArray(input))throw new AppError('MY_COACH_DRAFT_INVALID',400)
   if(input.action==='checkpoint'&&Object.keys(input).every(k=>['action','consent','revision','value'].includes(k))){
    await consumeRate(config,{op:'my-coach-draft-checkpoint',actor:actor.id},240,3600)
    result=await saveCoachDraft(config,actor,input,{headers:request.headers})
   }else if(input.action==='clock'&&Object.keys(input).every(k=>['action','id','operation','operationId','expectedClockRevision','leaseId','confirmed'].includes(k))){
    // One small observation per 30s replaces periodic full-draft checkpoints.
    // Share the existing owner budget; no new provider or quota reservation.
    await consumeRate(config,{op:'my-coach-draft-checkpoint',actor:actor.id},240,3600)
    result=await stepCoachDraftClock(config,actor,input,{headers:request.headers})
   }else if(input.action==='clarity-recovery'&&Object.keys(input).every(k=>['action','confirmed','runId','day','personaId','dialogueRelease','expectedTemplateVersion'].includes(k))){
    await consumeRate(config,{op:'my-coach-clarity-recovery',actor:actor.id},24,3600)
    result=await clarityRelayRecovery(config,actor,input)
   }else if(input.action==='prepare-resume'&&Object.keys(input).every(k=>['action','id','revision','courseRunId','coachId','requireStandardVoice'].includes(k))){
    await consumeRate(config,{op:'my-coach-draft-prepare-resume',actor:actor.id},60,3600)
    result=await resumeCoachDraft(config,actor,input)
   }else if(input.action==='resume'&&Object.keys(input).every(k=>['action','confirmed','id','revision','courseRunId','coachId','recoveryMode','recoveryProof','requireStandardVoice'].includes(k))){
    await consumeRate(config,{op:'my-coach-draft-resume',actor:actor.id},30,3600)
    result={...await resumeCoachDraft(config,actor,input),profileV3Enabled:process.env.HH_MY_COACH_PROFILE_V3_ENABLED==='true',courseGateEnabled:process.env.HH_MY_COACH_COURSE_GATE_ENABLED==='true',courseGateRecallEnabled:coachMemorySelectionEnabled()}
   }else if(input.action==='discard'&&Object.keys(input).every(k=>['action','confirmed','id'].includes(k))){
    await consumeRate(config,{op:'my-coach-draft-discard',actor:actor.id},30,3600)
    result=await discardCoachDraft(config,actor,input)
   }else if(input.action==='course-gate-recall'){
    if(process.env.HH_MY_COACH_COURSE_GATE_ENABLED!=='true'||!coachMemorySelectionEnabled())throw new AppError('NOT_FOUND',404)
    await consumeRate(config,{op:'my-coach-course-memory-recall',actorId:actor.id},20,3600)
    result=await recallCoachCourseCheckpoint(config,actor,input)
   }else if(['course-gate-start','course-gate-answer','course-gate-batch','course-gate-correct','course-gate-continue'].includes(input.action)){
    if(process.env.HH_MY_COACH_COURSE_GATE_ENABLED!=='true')throw new AppError('NOT_FOUND',404)
    await consumeRate(config,{op:'my-coach-course-gate',actor:actor.id},120,3600)
    result=await stepCoachCourseGate(config,actor,input,{headers:request.headers})
   }else if(['profile-start','profile-answer','profile-priority','profile-correct','profile-close'].includes(input.action)){
    // Do not expose a partially connected profile workflow to production.
    // Transport activation is a separate reviewed decision, not a new provider grant.
    if(process.env.HH_MY_COACH_PROFILE_V3_ENABLED!=='true')throw new AppError('NOT_FOUND',404)
    await consumeRate(config,{op:'my-coach-profile-step',actor:actor.id},120,3600)
    result=await stepCoachProfileDraft(config,actor,input,{headers:request.headers})
   }else throw new AppError('MY_COACH_DRAFT_INVALID',400)
  }else{
   const params=new URL(request.url).searchParams
   if([...params.keys()].some(k=>!['before','beforeId','view','personaId','courseSessionId','courseRunId','draftId'].includes(k)||params.getAll(k).length!==1))throw new AppError('MY_COACH_DRAFT_INVALID',400)
   if(params.get('view')==='capabilities'){
    if([...params.keys()].length!==1)throw new AppError('MY_COACH_DRAFT_INVALID',400)
    // Metadata-only; no draft or personal data read. Same verified owner and origin.
    result={profileV3Enabled:process.env.HH_MY_COACH_PROFILE_V3_ENABLED==='true',courseGateEnabled:process.env.HH_MY_COACH_COURSE_GATE_ENABLED==='true',courseGateRecallEnabled:coachMemorySelectionEnabled()}
   }else {
    if(params.has('draftId'))await consumeRate(config,{op:'my-coach-exact-draft-summary',actor:actor.id},60,3600)
    result=await listCoachDrafts(config,actor,{draftId:params.get('draftId'),before:params.get('before'),beforeId:params.get('beforeId'),view:params.get('view'),personaId:params.get('personaId'),courseSessionId:params.get('courseSessionId'),courseRunId:params.get('courseRunId')})
   }
  }
  return auth.apply(NextResponse.json(result,{headers:PRIVATE_HEADERS}))
 }catch(error){
  const safe=safeError(error)
  const response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
export const GET=request=>handle(request,false)
export const POST=request=>handle(request,true)
