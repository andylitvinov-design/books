import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const src=read('lib/app/anti-stress-native-upgrade.js'),gates=read('lib/app/standard-module-live.js')
const functionSource=src.slice(src.indexOf('export async function prepareCoachNativeRehearsal')).replace('export async function','async function')
const gateSource=gates.slice(gates.indexOf('export function standardModuleLiveUnavailableReason'),gates.indexOf('export async function prepareStandardModuleEntry')).replace('export function','function')
function fixture({owner=true,registry=true,allowance=true,providerReason=null}={}){
 const request={headers:{get:k=>k==='upgrade'?'websocket':null}},actor={id:'owner',claims:{sub:'owner'}},config={},env={HH_PROTOCOL_REGISTRY_ENABLED:registry?'true':'false'},calls=[]
 const dependencies={process:{env},verifiedCoachingQuotaOwner:()=>owner,acquaintanceCountry:()=>'CA',sharedFreeCoachingAllowanceEnabled:()=>allowance,nativeFreeProjectUnavailableReason:()=>providerReason}
 const gate=Function(...Object.keys(dependencies),gateSource+';return standardModuleLiveUnavailableReason')(...Object.values(dependencies))
 class AppError extends Error{constructor(code,status){super(code);this.status=status}}
 const names={...dependencies,standardModuleLiveUnavailableReason:gate,requireSameOrigin:()=>calls.push('origin'),createRequestAuth:()=>({verified:async()=>actor}),configuredCoachNativeFreeProject:()=>providerReason?null:{model:'approved-fixture'},readTrustedVoiceWindow:async()=>{calls.push('window');return {status:'fixture'}},readClarityNativeProgress:async()=>null,console:{warn(){}},AppError,createAcquaintanceFreeAllowance:()=>{calls.push('reserve-adapter');return {}},STANDARD_MODULE_SEGMENT_SECONDS:600,CLARITY_NATIVE_SEGMENT_SECONDS:600}
 const run=Function(...Object.keys(names),functionSource+';return prepareCoachNativeRehearsal')(...Object.values(names))
 return {run:(program,upgrade=false)=>run(request,config,{program,upgrade,segmentDeadlineMs:Date.now()+800000}),expected:gate(request,config,actor),calls}
}
test('standard relay readiness always matches the actual engines admission reason',async()=>{
 for(const [opts,reason] of [[{owner:false},'owner_required'],[{registry:false},'protocol_registry_unavailable'],[{allowance:false},'allowance_unavailable'],[{providerReason:'audio_processing_unapproved'},'audio_processing_unapproved'],[{registry:false,allowance:false,providerReason:'free_key_unavailable'},'protocol_registry_unavailable'],[{},null]]){
  const f=fixture(opts),result=await f.run('standard')
  assert.equal(f.expected,reason)
  assert.equal(result.capability.available,reason===null)
  assert.equal(result.capability.reason,reason??'configured_pending_provider')
  if(reason)assert.equal(f.calls.includes('window'),false,'denial must not read a quota window')
 }
})
test('standard upgrade with disabled registry fails before any allowance adapter is created',async()=>{
 const f=fixture({registry:false})
 await assert.rejects(f.run('standard',true),e=>e.status===503&&e.message==='ANTI_STRESS_NATIVE_UNAVAILABLE')
 assert.deepEqual(f.calls,['origin'])
})
test('Express and Clarity keep their existing independent readiness policy',async()=>{
 for(const program of ['anti-stress','clarity','acquaintance']){
  const f=fixture({registry:false})
  const result=await f.run(program)
  assert.equal(result.capability.available,true,program)
  assert.equal(result.capability.reason,'configured_pending_provider')
 }
})
test('engine and native relay share one standard gate and still bind versioned server entry',()=>{
 const engines=read('app/api/app/my-coach/engines/route.js')
 assert.match(engines,/standardModuleLiveUnavailableReason\(request,config,actor\)/)
 assert.match(src,/const reason=standardModuleLiveUnavailableReason\(request,config,actor\)/)
 assert.match(src,/readStandard:frame=>prepareStandardModuleEntry\(frame,config,actor\)/)
})
