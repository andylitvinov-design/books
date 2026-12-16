import {AppError,requireUUID} from '../assessments/contracts.js'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_SECONDS} from './anti-stress-course.mjs'
import {startAntiStressMiniSession,applyAntiStressMiniSessionEvent,readAntiStressMiniSession} from './anti-stress-mini-session.mjs'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from './coach-session-recovery.mjs'
import {miniLiveSelection,miniLiveTemplate,buildMiniLiveSetup,miniLiveDirector} from './anti-stress-mini-live.mjs'

const denied=(code='MINI_SESSION_UNAVAILABLE',status=503)=>{throw new AppError(code,status)}
const conflict=()=>denied('MINI_SESSION_CONFLICT',409)
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key))
const recoveryKeys=['runId','protocolId','personaId','locale','templateVersion','mode','expectedRevision','remainingSeconds','proof']

// The private native service uses the existing sealed Mini store and 180s clock.
// Gemini Live Free's daily ledger does not apply to this transport. The existing
// live record retains an uncertain provider window until closure or its deadline.
// Dependencies are server-owned. The request never supplies a provider/clock/row.
export function createMiniLiveService({actor,key,withRecord,admit,uuid,directWindow,loadVoiceDeliveryProfile}){
 const admitPrivate=selection=>{
  const vendor=admit(selection)
  if(vendor?.provider!=='gemini_live')denied()
  return vendor
 }
 const ownerId=requireUUID(actor?.id),login=actor?.claims?.session_id
 if(typeof login!=='string'||!login||login.length>256)denied('SIGN_IN_REQUIRED',401)
 const identity=selection=>({ownerId,runId:selection.runId,protocolId:selection.protocolId})
 const selectionOf=record=>({runId:record.binding.courseRunId,protocolId:record.binding.protocolId,personaId:record.personaId,locale:record.locale})
 const select=value=>{try{return miniLiveSelection(value)}catch{denied('MINI_SESSION_INVALID',400)}}
 const consent=ctx=>{
  if(ctx.consent?.memory_enabled!==true||ctx.consent?.sensitive_enabled!==true||ctx.consent?.third_party_inference_enabled!==true||
     !Number.isSafeInteger(ctx.consent.revision))denied('MEMORY_CONSENT_REQUIRED',403)
 }
 const scope=(recovery,revision)=>['mini-live',ownerId,login,recovery.runId,recovery.protocolId,recovery.personaId,
  recovery.locale,recovery.templateVersion,recovery.mode,recovery.expectedRevision,revision]
 const check=(record,selection,ctx,{transport=false,ended=false}={})=>{
  consent(ctx)
  if(!record||record.synthetic!==false||record.ownerId!==ownerId||record.storageConsentRevision!==ctx.consent.revision||
    record.binding?.sessionId!==ANTI_STRESS_MINI_SESSION_ID||record.binding.courseRunId!==selection.runId||
    record.binding.protocolId!==selection.protocolId||record.personaId!==selection.personaId||record.locale!==selection.locale||
    record.live?.consent!==true||!record.binding.templateVersion||!ended&&(record.endedAt!==null||ctx.now>=record.deadlineAt))conflict()
  if(transport&&(record.live.login!==login||record.connectionId!==selection.connectionId||record.live.connectionId!==selection.connectionId))conflict()
  return record
 }
 const privateWindowPending=(record,now)=>Boolean(record?.live?.connectionId&&record.live.providerClosure!=='verified'&&
  Number.isSafeInteger(record.live.providerDeadlineAt)&&record.live.providerDeadlineAt>now)
 const view=(record,ctx,template)=>readAntiStressMiniSession(record,identity(selectionOf(record)),ctx.now,template)
  async function prepare(input){
  if(!exact(input,['action','personaId','locale'])||input.action!=='prepare')denied('MINI_SESSION_INVALID',400)
  const selection=select(input)
  admitPrivate(selection) // Negative admission performs no durable start or quota write.
  return withRecord(null,async(_,{...ctx})=>{
   consent(ctx)
   const active=ctx.records().filter(record=>record.endedAt===null&&ctx.now<record.deadlineAt)
   if(active.length>1)conflict()
   const previous=active[0]||null
   if(previous&&(previous.personaId!==selection.personaId||previous.locale!==selection.locale||previous.connectionId!==null))
    denied('MINI_SESSION_BUSY',409)
   if(previous)check(previous,selectionOf(previous),ctx)
   const template=await ctx.registry(previous)
   miniLiveTemplate(template,selection.locale)
   const recovery={runId:previous?.binding.courseRunId??uuid(),protocolId:previous?.binding.protocolId??uuid(),
    ...selection,templateVersion:template.templateVersion,mode:previous?'continue':'start',
    expectedRevision:previous?.revision??null,remainingSeconds:previous?Math.max(0,Math.ceil((previous.deadlineAt-ctx.now)/1000)):ANTI_STRESS_MINI_SECONDS}
   requireUUID(recovery.runId);requireUUID(recovery.protocolId)
   if(recovery.runId===recovery.protocolId)conflict()
   recovery.proof=issueCoachRecoveryProof(key,scope(recovery,ctx.consent.revision),ctx.now)
   return {recovery}
  })
 }
 function startSelection(input){
  if(!exact(input,['action','recovery','consent','voiceConsent'])||input.action!=='start'||input.consent!==true||input.voiceConsent!==true||
     !exact(input.recovery,recoveryKeys))denied('MINI_SESSION_INVALID',400)
  const r=input.recovery,selection={runId:requireUUID(r.runId),protocolId:requireUUID(r.protocolId),...select(r)}
  if(!['start','continue'].includes(r.mode)||typeof r.templateVersion!=='string'||!r.templateVersion||r.templateVersion.length>128||
    !Number.isInteger(r.remainingSeconds)||r.remainingSeconds<1||r.remainingSeconds>ANTI_STRESS_MINI_SECONDS||
    !(r.expectedRevision===null||Number.isSafeInteger(r.expectedRevision)&&r.expectedRevision>=0))conflict()
  return selection
 }
 async function checkRecovery(previous,ctx,r){
  consent(ctx)
  if(!verifyCoachRecoveryProof(key,scope(r,ctx.consent.revision),r.proof,ctx.now))conflict()
  const template=await ctx.registry(previous)
  miniLiveTemplate(template,r.locale)
  if(template.templateVersion!==r.templateVersion)conflict()
  if(await directWindow(ctx.db,actor,ctx.now)||ctx.privateWindows().some(window=>
    window.connectionId&&window.closure!=='verified'&&Number.isSafeInteger(window.deadlineAt)&&window.deadlineAt>ctx.now))
   denied('MINI_SESSION_BUSY',409)
  if(ctx.records().some(record=>record.binding?.protocolId!==r.protocolId&&record.endedAt===null&&ctx.now<record.deadlineAt))
   denied('MINI_SESSION_BUSY',409)
  if(r.mode==='start'){
   if(previous||r.expectedRevision!==null)conflict()
  }else{
   check(previous,r,ctx)
   if(previous.revision!==r.expectedRevision||previous.connectionId!==null)conflict()
  }
  return template
 }
 // POST confirms only the existing S00 selection. No record, clock, quota or
 // credential is created until the authenticated socket enters its owner lock.
 async function start(input){
  const selection=startSelection(input),r=input.recovery
  admitPrivate(selection)
  return withRecord(selection,async(previous,ctx)=>{
   const template=await checkRecovery(previous,ctx,r)
   admitPrivate(selection)
   return {accountId:ownerId,...selection,templateVersion:template.templateVersion,
    deadlineAt:previous?.deadlineAt??null,view:previous?view(previous,ctx,template):null,
    recovery:r,consent:true,voiceConsent:true}
  })
 }
 async function authorize(selection,{opening=false,unconnected=false}={}){
  const chosen=select(selection),vendor=admitPrivate(chosen)
  const voiceDeliveryProfile=opening&&loadVoiceDeliveryProfile?await loadVoiceDeliveryProfile(chosen):null
  return withRecord(selection,async(record,ctx)=>{
   check(record,selection,ctx,{transport:!unconnected})
   if(record.live.login!==login)conflict()
   const template=await ctx.registry(record),scenario=miniLiveTemplate(template,record.locale)
   if(!unconnected&&(!privateWindowPending(record,ctx.now)||record.live.providerDeadlineAt>record.deadlineAt))conflict()
   const basic={encounterId:record.binding.protocolId,...selectionOf(record),sessionId:ANTI_STRESS_MINI_SESSION_ID,
    templateVersion:template.templateVersion,deadlineAt:record.deadlineAt,revision:record.revision,
    integrationAt:record.startedAt+scenario.stages.at(-1).from*1000}
   if(!opening)return basic
   return {...basic,vendor,setup:buildMiniLiveSetup({vendor,personaId:record.personaId,locale:record.locale,template,voiceDeliveryProfile}),
    continuing:record.turns.length>0,director:miniLiveDirector(record,template,ctx.now),view:view(record,ctx,template),
    history:record.turns.filter(turn=>!turn.interrupted).slice(-8).map(turn=>({role:turn.role==='client'?'user':'model',parts:[{text:turn.text.slice(0,1200)}]}))}
  })
 }
 async function reserveConnection(selection,{canOpen=()=>true}={}){
  const request={action:'start',recovery:selection.recovery,consent:selection.consent,voiceConsent:selection.voiceConsent}
  const chosen=startSelection(request)
  if(chosen.runId!==selection.runId||chosen.protocolId!==selection.protocolId||
     chosen.personaId!==selection.personaId||chosen.locale!==selection.locale)conflict()
  admitPrivate(chosen);requireUUID(selection.connectionId)
  if(!canOpen())denied()
  return withRecord(chosen,async(previous,ctx)=>{
   const template=await checkRecovery(previous,ctx,selection.recovery)
   const deadlineAt=previous?.deadlineAt??ctx.now+ANTI_STRESS_MINI_SECONDS*1000
   const seconds=Math.ceil((deadlineAt-ctx.now)/1000)
   if(seconds<1||seconds>ANTI_STRESS_MINI_SECONDS||!canOpen())conflict()
   // The private connection hold and first Mini begin share the owner transaction.
   // Failed admission rolls back both; S00 owns no clock and no Free allowance.
   const providerDeadlineAt=deadlineAt
   if(!Number.isSafeInteger(providerDeadlineAt)||providerDeadlineAt<=ctx.now)conflict()
   let record=previous?{...previous,live:{...previous.live,login,consent:true}}:
    {...startAntiStressMiniSession({...identity(chosen),...chosen,atMs:ctx.now,consent:'explicit_client_session_consent'}),
      storageConsentRevision:ctx.consent.revision,live:{login,consent:true,createdConnectionId:selection.connectionId}}
   if(!previous)record.binding={...record.binding,templateVersion:template.templateVersion}
   record=applyAntiStressMiniSessionEvent(record,{...identity(selection),action:'connect',connectionId:selection.connectionId,
    expectedRevision:record.revision,atMs:ctx.now},template)
   record={...record,live:{...record.live,connectionId:selection.connectionId,providerDeadlineAt,providerClosure:'pending'}}
   admitPrivate(chosen)
   if(!canOpen())conflict()
   return {record,value:{providerDeadlineAt,dailyAllowanceDeadlineAtMs:null}}
  },{write:true})
 }
 // Used only by the server adapter before it has attempted a provider socket.
 // A later/ambiguous close must use releaseConnection(null), never this path.
 async function abandonBeforeProvider(selection){
  return withRecord(selection,async(previous,ctx)=>{
   if(!previous)return {record:null,value:null}
   if(previous.ownerId!==ownerId||previous.synthetic!==false||previous.binding?.courseRunId!==selection.runId||
      previous.binding?.protocolId!==selection.protocolId||previous.live?.login!==login||previous.connectionId!==selection.connectionId||
      previous.live.connectionId!==selection.connectionId)conflict()
   const created=previous.live.createdConnectionId===selection.connectionId
   if(created&&(previous.turns.length||previous.usedConnections.length!==1||previous.revision!==1))conflict()
   if(created)return {record:null,value:null}
   const template=undefined // Cleanup uses no private content or current provider consent.
   const record=applyAntiStressMiniSessionEvent(previous,{...identity(selection),
    action:ctx.now>=previous.deadlineAt?'expire':'disconnect',connectionId:selection.connectionId,
    expectedRevision:previous.revision,atMs:ctx.now},template)
   return {record:{...record,live:{...record.live,providerClosure:'verified'}},value:null}
  },{write:true,allowCleanup:true})
 }
 async function recordTurn(selection,turn){
  admitPrivate(select(selection))
  return withRecord(selection,async(previous,ctx)=>{
   check(previous,selection,ctx,{transport:true})
   const template=await ctx.registry(previous)
   requireUUID(turn.operationId)
   let record=previous
   for(const [role,text] of [['client',turn.input],['coach',turn.output]]){
    if(typeof text!=='string'||text.length>1200)conflict()
    if(!text.trim())continue
    record=applyAntiStressMiniSessionEvent(record,{...identity(selection),action:'turn',connectionId:selection.connectionId,
     expectedRevision:record.revision,atMs:ctx.now,proof:'server_observed_final_turn',role,text,turnId:turn.operationId+':'+role,interrupted:turn.interrupted===true},template)
   }
   return {record,value:{encounter:{revision:record.revision},view:view(record,ctx,template),director:miniLiveDirector(record,template,ctx.now,{sourceTurnId:turn.interrupted!==true&&turn.input.trim()?turn.operationId+':client':null})}}
  },{write:true})
 }
 async function finish(selection){
  return withRecord(selection,async(previous,ctx)=>{
   check(previous,selection,ctx,{ended:true})
   if(previous.live.login!==login||previous.live.connectionId!==selection.connectionId)conflict()
   const template=await ctx.registry(previous)
   const record=previous.endedAt===null?applyAntiStressMiniSessionEvent(previous,{...identity(selection),
    action:ctx.now>=previous.deadlineAt?'expire':'close',expectedRevision:previous.revision,atMs:ctx.now},template):previous
   return {record,value:{encounter:{revision:record.revision},view:view(record,ctx,template)}}
  },{write:true})
 }
 async function releaseConnection(selection,receipt){
  return withRecord(selection,async(previous,ctx)=>{
   check(previous,selection,ctx,{ended:true})
   if(previous.live.login!==login||previous.live.connectionId!==selection.connectionId)return {record:previous,value:null}
   const template=await ctx.registry(previous)
   let record=previous
   if(record.endedAt===null&&record.connectionId===selection.connectionId)record=applyAntiStressMiniSessionEvent(record,{
    ...identity(selection),action:ctx.now>=record.deadlineAt?'expire':'disconnect',connectionId:selection.connectionId,
    expectedRevision:record.revision,atMs:ctx.now},template)
   // Only the native controller can attest actual normal provider closure.
   // Unknown closure retains this private hold even if the UI is disconnected.
   // Its elapsed receipt never reads, reserves, debits or settles the Free ledger.
   if(receipt!==null){
    if(!Number.isSafeInteger(receipt?.elapsedMs)||receipt.elapsedMs<0)conflict()
    record={...record,live:{...record.live,providerClosure:'verified'}}
   }
   return {record,value:null}
  },{write:true})
 }
 return Object.freeze({prepare,start,authorize,reserveConnection,recordTurn,finish,releaseConnection,abandonBeforeProvider})
}
