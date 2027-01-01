import {registeredCoachAccount} from '../lib/app/coach-practice-access.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const src=read('lib/app/anti-stress-native-upgrade.js'),gates=read('lib/app/native-coach-admission.js')
const functionSource=src.slice(src.indexOf('export async function prepareCoachNativeRehearsal')).replace('export async function','async function')
const gateSource=gates.replace(/^import.*$/gm,'').replace(/^export /gm,'')
function fixture({owner=true,anonymous=false,registry=true,allowance=true,providerReason=null}={}){
 const request={headers:{get:k=>k==='upgrade'?'websocket':null}},actor={id:'member',isAnonymous:anonymous,claims:{sub:'member',role:'authenticated',session_id:'fixture'}},config={},env={HH_PROTOCOL_REGISTRY_ENABLED:registry?'true':'false'},calls=[]
 const dependencies={registeredCoachAccount,process:{env},verifiedCoachingQuotaOwner:()=>owner,acquaintanceCountry:()=>'CA',sharedFreeCoachingAllowanceEnabled:()=>allowance,nativeFreeProjectUnavailableReason:(_env,country,program)=>{calls.push('provider:'+program);assert.equal(country,'CA');return providerReason}}
 const gate=Function(...Object.keys(dependencies),gateSource+';return {nativeCoachAccessReason,nativeCoachLiveUnavailableReason,standardModuleLiveUnavailableReason}')(...Object.values(dependencies))
 class AppError extends Error{constructor(code,status){super(code);this.status=status}}
 const names={...dependencies,...gate,requireSameOrigin:()=>calls.push('origin'),createRequestAuth:()=>({verified:async()=>actor}),GEMINI_FREE_LIVE_MODEL:'approved-fixture',readTrustedVoiceWindow:async()=>{calls.push('window');return {status:'fixture'}},readClarityNativeProgress:async()=>null,console:{warn(){}},AppError,createAcquaintanceFreeAllowance:()=>{calls.push('reserve-adapter');return {}},STANDARD_MODULE_SEGMENT_SECONDS:600,CLARITY_NATIVE_SEGMENT_SECONDS:600}
 const run=Function(...Object.keys(names),functionSource+';return prepareCoachNativeRehearsal')(...Object.values(names))
 return {run:(program,upgrade=false)=>run(request,config,{program,upgrade,segmentDeadlineMs:Date.now()+800000}),expected:()=>gate.standardModuleLiveUnavailableReason(request,config,actor),calls,names}
}
test('standard relay readiness always matches the actual engines admission reason',async()=>{
 for(const [opts,reason] of [[{owner:false},null],[{anonymous:true},'login'],[{registry:false},'protocol_registry_unavailable'],[{allowance:false},'allowance_unavailable'],[{providerReason:'audio_processing_unapproved'},'audio_processing_unapproved'],[{registry:false,allowance:false,providerReason:'free_key_unavailable'},'protocol_registry_unavailable'],[{},null]]){
  const f=fixture(opts),result=await f.run('standard')
  assert.equal(f.expected(),reason)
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
 assert.match(src,/const reason=nativeCoachLiveUnavailableReason\(request,config,actor,program\)/)
 assert.match(src,/readStandard:frame=>prepareStandardModuleEntry\(frame,config,actor\)/)
})

const programs=['anti-stress','acquaintance','clarity','standard']
test('every native readiness and upgrade rejects anonymous accounts and disabled allowances before provider or quota access',async()=>{
 for(const program of programs){
  for(const [opts,reason] of [[{owner:false,anonymous:true,allowance:false,registry:false},'login'],[{allowance:false},'allowance_unavailable']]){
   const f=fixture({...opts,providerReason:'free_key_unavailable'})
   const {capability}=await f.run(program)
   assert.deepEqual(capability,{available:false,model:null,reason})
   assert.deepEqual(f.calls,[])
   await assert.rejects(f.run(program,true),e=>e.status===503&&e.message==='ANTI_STRESS_NATIVE_UNAVAILABLE')
   assert.deepEqual(f.calls,['origin'])
  }
 }
})
test('eligible programs check the exact provider scope once before any reservation',async()=>{
 for(const program of programs){
  const f=fixture({providerReason:'region_unavailable'})
  assert.deepEqual((await f.run(program)).capability,{available:false,model:null,reason:'region_unavailable'})
  assert.deepEqual(f.calls,['provider:'+program])
  await assert.rejects(f.run(program,true),e=>e.status===503)
  assert.deepEqual(f.calls,['provider:'+program,'origin','provider:'+program])
 }
})
test('direct mint stops before body parsing on denied owner or quota, including both audition routes',async()=>{
 const source=read('lib/app/owner-native-direct-token.js')
 const prepare=source.slice(source.indexOf('export async function prepareOwnerNativeDirectToken')).replace('export async function','async function')
 const routes=[['anti-stress',{}],['clarity',{}],['acquaintance',{}],['anti-stress',{serverOwned:true}],
  ['acquaintance',{stagedAudition:true}],['acquaintance',{studioAudition:true}]]
 for(const [program,options] of routes){
  for(const owner of [false,true]){
   const {names,calls}=fixture({owner,allowance:false})
   const scope={...names,readBody:()=>assert.fail('request body read before grant'),
    unavailable:()=>new names.AppError('NATIVE_TOKEN_UNAVAILABLE',503)}
   const issue=Function(...Object.keys(scope),prepare+';return prepareOwnerNativeDirectToken')(...Object.values(scope))
   const restricted=!owner&&(options.stagedAudition||options.studioAudition||options.serverOwned)
   const code=restricted?'NATIVE_TOKEN_OWNER_REQUIRED':options.stagedAudition||options.studioAudition?
    'NATIVE_TOKEN_ALLOWANCE_UNAVAILABLE':'NATIVE_TOKEN_UNAVAILABLE'
   await assert.rejects(issue({}, {},program,options),e=>e.status===(restricted?403:503)&&e.message===code)
   assert.deepEqual(calls,['origin'])
  }
 }
})

test('members can prepare every published practice transport without enabling the owner pilot',async()=>{
 for(const program of programs){
  const f=fixture({owner:false})
  f.names.process.env.HH_MY_COACH_OWNER_NATIVE_RELAY_ENABLED='true'
  const {capability}=await f.run(program)
  assert.equal(capability.available,true,program)
  assert.equal(capability.ownerNativeRelay,undefined)
  assert.equal(typeof (await f.run(program,true)).attach,'function')
  assert.deepEqual(f.calls,['provider:'+program,'window','origin','provider:'+program,'reserve-adapter'])
 }
 const unknown=fixture({owner:false})
 assert.equal((await unknown.run('unknown')).capability.available,false)
 assert.deepEqual(unknown.calls,[])
})

test('a registered account receives the practice capability independently of owner status',async()=>{
 const engines=read('app/api/app/my-coach/engines/route.js')
 const host=read('components/my-coach-live-dialogue.jsx'),gate=read('components/my-coach-greeting-gate.jsx')
 const body=host.slice(host.indexOf('async function readGeminiEngineStatus('),host.indexOf('const assistantText='))
 const response={schema:'HH_MY_COACH_ENGINES_V1',native_free_owner:false,native_practice_access:true,standard_module_live:true}
 const readStatus=Function('fetch',body+';return readGeminiEngineStatus')(async(_url,opts)=>{
  assert.equal(opts.headers['X-HH-Account-ID'],'member')
  return Response.json(response)
 })
 const {capabilities}=await readStatus(undefined,'member')
 assert.equal(capabilities.native_free_owner,false)
 assert.equal(capabilities.native_practice_access,true)
 assert.equal(capabilities.standard_module_live,true)
 assert.match(engines,/native_practice_access:registeredCoachAccount\(actor\)/)
 assert.match(engines,/native_free_owner:practitionerEmailAllowed\(actor\)/)
 assert.match(host,/allowed:status.capabilities.native_practice_access===true/)
 assert.match(host,/nativePracticeAccess=\{entryAccess\?\.allowed\?\?null\}/)
 assert.match(gate,/accountSaving&&accountId&&nativePracticeAccess===true/)
 assert.doesNotMatch(gate,/только подтверждённому владельцу|verified owner account|propietario verificado/)
 assert.match(read('app/api/app/my-coach/smart-start/route.js'),/nativeOwner:registeredCoachAccount\(actor\)/)
})
