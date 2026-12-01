import {createMiniLiveService} from '../../lib/coaching/anti-stress-mini-live-service.mjs'
import {authoredProtocolTemplates} from '../../lib/coaching/protocol-template-seed.mjs'
import {AppError} from '../../lib/assessments/contracts.js'
export const miniId=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
export const miniTemplate=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='anti_stress_mini').template
const clone=value=>JSON.parse(JSON.stringify(value))
export function miniServiceFixture({sharedAllowance=true,provider='gemini_live'}={}){
 const actor={id:miniId(1),claims:{session_id:miniId(2)}},rows=new Map(),leases=new Map(),calls=[]
 const consent={memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:true,revision:3}
 let at=100000,sequence=10,eligible=true,directBusy=false,currentTemplate=miniTemplate,reserveError=null,transaction=Promise.resolve()
 const vendor={provider,model:'gemini-3.8-live',apiKey:'fixture-never-sent'}
 const serviceFor=(currentActor=actor)=>createMiniLiveService({actor:currentActor,sharedAllowance,key:'test-only-mini-recovery-key',uuid:()=>miniId(sequence++),
  admit:()=>{calls.push(['admit']);if(!eligible)throw new AppError('MINI_SESSION_UNAVAILABLE',503);return vendor},
  withRecord:(selection,work,{write=false}={})=>{
   const run=async()=>{
    calls.push(['transaction',write])
    const beforeLeases=new Map([...leases].map(([id,value])=>[id,clone(value)]))
    const previous=selection?rows.get(selection.protocolId):null
    const ctx={db:{owner:currentActor.id},consent:{...consent},now:at,
     records:()=>[...rows.values()].filter(record=>record.ownerId===currentActor.id&&record.storageConsentRevision===consent.revision).map(clone),
     privateWindows:()=>[...rows.values()].filter(record=>record.ownerId===currentActor.id).map(record=>({
      connectionId:record.live?.connectionId??null,deadlineAt:record.live?.providerDeadlineAt??null,closure:record.live?.providerClosure??null})),
     registry:async record=>record?.binding?.templateVersion===miniTemplate.templateVersion?miniTemplate:currentTemplate}
    try{
     const result=await work(previous?clone(previous):null,ctx)
     if(write){if(result.record){rows.set(selection.protocolId,clone(result.record));calls.push(['write',selection.protocolId])}else if(result.record===null){rows.delete(selection.protocolId);calls.push(['delete',selection.protocolId])}return result.value}
     return result
    }catch(error){leases.clear();for(const [id,value]of beforeLeases)leases.set(id,value);throw error}
   }
   const result=transaction.then(run,run);transaction=result.catch(()=>{});return result
  },
  directWindow:async()=>directBusy,
  reserve:async(db,leaseId,protocolId,seconds)=>{
   calls.push(['reserve',db.owner,leaseId,protocolId,seconds])
   if(reserveError)throw new AppError(reserveError,409)
   if([...leases.values()].some(lease=>lease.owner===db.owner&&lease.verified===null&&lease.expiresAtMs>at))throw new AppError('COACHING_FREE_DAILY_BUSY',409)
   const expiresAtMs=at+Math.min(seconds,180)*1000
   leases.set(leaseId,{owner:db.owner,protocolId,expiresAtMs,verified:null})
   return {expiresAtMs,remainingSeconds:2700-seconds}
  },
  hasWindow:async(db,currentActor,leaseId,protocolId,required)=>{
   calls.push(['readFree',leaseId])
   const lease=leases.get(leaseId)
   return Boolean(lease&&lease.owner===currentActor.id&&lease.owner===db.owner&&lease.protocolId===protocolId&&lease.verified===null&&lease.expiresAtMs>=required)
  },
  settle:async(db,leaseId,protocolId,elapsedMs)=>{
   const lease=leases.get(leaseId)
   if(!lease||lease.owner!==db.owner||lease.protocolId!==protocolId)throw Error('BAD_LEASE')
   lease.verified=elapsedMs;calls.push(['settle',leaseId,protocolId,elapsedMs])
  }})
 const service=serviceFor()
 const prepare=()=>service.prepare({action:'prepare',personaId:'mira',locale:'en'})
 const start=async()=>{const {recovery}=await prepare();return service.start({action:'start',recovery,consent:true,voiceConsent:true})}
 const activate=async(entry,connection)=>{
  const quota=await service.reserveConnection(connection)
  const binding=await service.authorize(connection,{opening:true})
  Object.assign(entry,{deadlineAt:binding.deadlineAt,view:binding.view})
  Object.assign(connection,{deadlineAt:binding.deadlineAt,view:binding.view})
  return quota
 }
 return {actor,rows,leases,calls,consent,service,serviceFor,prepare,start,activate,rejectQuota:code=>{reserveError=code},
  now:()=>at,advance:ms=>{at+=ms},eligible:value=>{eligible=value},busy:value=>{directBusy=value},publish:template=>{currentTemplate=template}}
}
