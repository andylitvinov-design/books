import {registeredCoachAccount} from '../lib/app/coach-practice-access.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validGeminiCoachApiKey,geminiCoachTextConfigForBrain} from '../lib/coaching/gemini-coach-text.mjs'
import {supportsPrivateGeminiLiveModel} from '../lib/coaching/gemini-live-provider.mjs'
import {validGoogleProjectIdentity} from '../lib/coaching/google-unbilled-project.mjs'
import {googleFreeProjectReaderForRequest} from '../lib/coaching/gemini-free-project-read-token.mjs'
import {mayRenderPublicGeminiAudio} from '../lib/coaching/gemini-public-audio-regions.mjs'
import {AppError} from '../lib/assessments/contracts.js'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
// Execute the real configuration functions without importing a server-only
// app module or initializing unrelated live-engine graph state.
const projectSource=read('lib/coaching/gemini-unbilled-project.mjs')
const projectStart=projectSource.indexOf('function freeProjectUnavailableReason(')
const projectEnd=projectSource.indexOf('// The two staff rehearsals',projectStart)
assert.ok(projectStart>=0&&projectEnd>projectStart)
const modelDeclaration=read('lib/coaching/gemini-live-free.mjs').match(/^export const GEMINI_FREE_LIVE_MODEL=([^\n]+)$/m)
assert.ok(modelDeclaration)
const configuredAcquaintanceFreeProject=new Function('validGeminiCoachApiKey','supportsPrivateGeminiLiveModel','mayRenderPublicGeminiAudio',
 'const GEMINI_FREE_LIVE_MODEL='+modelDeclaration[1]+';\n'+projectSource.slice(projectStart,projectEnd).replace(/^export function /gm,'function ')+'\nreturn configuredAcquaintanceFreeProject')(
 validGeminiCoachApiKey,supportsPrivateGeminiLiveModel,mayRenderPublicGeminiAudio)
const source=read('lib/app/acquaintance-free-pilot-readiness.js')
const body=source.replace(/^import[^\n]*\n/gm,'').replace(/^export function /gm,'function ')+'\nreturn acquaintanceFreePilotReadiness'
const actor={id:'synthetic-owner',isAnonymous:false,claims:{sub:'synthetic-owner',session_id:'s',role:'authenticated'},email:'owner-fixture@example.test'}
const model='gemini-3.1-flash-live-preview'
const validEnv={
 VERCEL:'1',HH_COACH_ACQUAINTANCE_ENABLED:'true',HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:'true',
 HH_GEMINI_FREE_API_KEY:'AIza'+'s'.repeat(35),HH_GEMINI_PAID_API_KEY:'AIza'+'p'.repeat(35),HH_GEMINI_API_KEY:'AIza'+'g'.repeat(35),
 HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:'synthetic-gemini-free',
 HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER:'123456789012',
 HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROJECT_NUMBER:'987654321098',
 HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_POOL:'synthetic-pool',
 HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROVIDER:'synthetic-provider',
}
function setup(options={}){
 const env={...validEnv,...options.env},config={shared:options.shared!==false},calls={owner:0,allowance:0,reader:0,token:0,network:0}
 const headers={'x-hh-account-id':actor.id,'x-vercel-ip-country':'CA','x-vercel-oidc-token':'synthetic-oidc-credential',...options.headers}
 const request={method:'GET',headers:{get:key=>headers[key.toLowerCase()]??null},json:()=>{throw Error('Readiness must not read a private body')}}
 const denyNetwork=()=>{calls.network++;throw Error('Readiness must not contact a provider')}
 const readiness=new Function('practitionerEmailAllowed','sharedFreeCoachingAllowanceEnabled','acquaintanceCountry',
  'configuredAcquaintanceFreeProject','validGoogleProjectIdentity','googleFreeProjectReaderForRequest','mayRenderPublicGeminiAudio','process','fetch','globalThis',body)(
  actual=>{calls.owner++;assert.equal(actual,actor);return options.staff!==false},
  (actual,actualEnv)=>{calls.allowance++;assert.equal(actual,config);assert.equal(actualEnv,env);return actual.shared},
  actual=>{assert.equal(actual,request);return actual.headers.get('x-vercel-ip-country')},
  configuredAcquaintanceFreeProject,validGoogleProjectIdentity,
  (actual,actualEnv)=>{calls.reader++;assert.equal(actual,request);assert.equal(actualEnv,env)
   const token=googleFreeProjectReaderForRequest(actual,actualEnv)
   return typeof token==='function'?()=>{calls.token++;throw Error('GET must not exchange an identity token')}:null},
  mayRenderPublicGeminiAudio,{env},denyNetwork,{fetch:denyNetwork})
 return {env,config,calls,request,readiness,staff:options.staff!==false,capability:()=>readiness(request,config,actor)}
}
function assertPublic(result,fixture){
 assert.deepEqual(Object.keys(result).sort(),['available','model','reason'])
 const text=JSON.stringify(result)
 for(const secret of [fixture.env.HH_GEMINI_FREE_API_KEY,fixture.env.HH_GEMINI_PAID_API_KEY,fixture.env.HH_GEMINI_API_KEY,
  validEnv.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID,validEnv.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER,
  validEnv.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROJECT_NUMBER,'synthetic-oidc-credential',actor.email]){
  if(secret)assert.ok(!text.includes(secret),'credential or project identity leaked')
 }
 assert.equal(fixture.calls.token,0)
 assert.equal(fixture.calls.network,0)
}
async function engines(which,fixture){
 const {request,config,env,readiness}=fixture
 if(which==='catchall'){
  const dispatcher=read('app/api/app/[...path]/route.js')
  const start=dispatcher.indexOf("    if (joined === 'my-coach/engines') {")
  const end=dispatcher.indexOf("    if(joined==='my-coach/free-allowance'",start)
  assert.ok(start>=0&&end>start)
  const run=new Function('joined','method','request','config','actor','AppError','json','geminiCoachTextConfigForBrain',
   'clarityLiveRelayConfig','acquaintanceFreePilotReadiness','practitionerEmailAllowed','process',dispatcher.slice(start,end))
  return run('my-coach/engines','GET',request,config,actor,AppError,value=>value,geminiCoachTextConfigForBrain,()=>null,readiness,actual=>{assert.equal(actual,actor);return fixture.staff},{env})
 }
 const route=read('app/api/app/my-coach/engines/route.js')
 const actual=route.replace(/^import[^\n]*\n/gm,'').replace(/^export const /gm,'const ')
  .replace(/^export \{handle as GET,handle as HEAD,handle as POST\}\s*$/m,'return handle')
 const handle=new Function('NextResponse','getAppConfig','requireSameOrigin','requestOrigin','createRequestAuth','consumeRate',
  'PRIVATE_HEADERS','safeError','AppError','geminiCoachTextConfigForBrain','clarityLiveRelayConfig','acquaintanceFreePilotReadiness','practitionerEmailAllowed','standardModuleLiveUnavailableReason','registeredCoachAccount','process',actual)(
  {json:(value,{status=200,headers}={})=>({body:value,status,headers})},()=>config,()=>{},()=>{},
  ()=>({verified:async()=>actor,apply:value=>value}),async()=>{},
  {'Cache-Control':'private, no-store'},error=>({code:error.code||'INTERNAL_ERROR',status:error.status||500}),AppError,
  geminiCoachTextConfigForBrain,()=>null,readiness,actual=>{assert.equal(actual,actor);return fixture.staff},
  (req,cfg,user)=>{
    assert.equal(req,request);assert.equal(cfg,config);assert.equal(user,actor)
    // The isolated training fixture has no standard-module rollout.
    return 'feature_disabled'
  },registeredCoachAccount,{env})
 const response=await handle(request)
 assert.equal(response.status,200)
 assert.match(response.headers['Cache-Control'],/private, no-store/)
 return response.body
}

test('existing configured owner training is discoverable without claiming proof or contacting Google',()=>{
 const fixture=setup(),capability=fixture.capability()
 assert.deepEqual(capability,{available:true,model,reason:'configured_pending_server_proof'})
 assert.equal(fixture.calls.owner,1);assert.equal(fixture.calls.allowance,1);assert.equal(fixture.calls.reader,1)
 assertPublic(capability,fixture)
})
test('readiness rejects absent or aliased Free keys and unsupported models using actual provider configuration',()=>{
 for(const env of [
  {HH_GEMINI_FREE_API_KEY:undefined},{HH_GEMINI_FREE_API_KEY:'invalid'},
  {HH_GEMINI_FREE_API_KEY:validEnv.HH_GEMINI_PAID_API_KEY},{HH_GEMINI_FREE_API_KEY:validEnv.HH_GEMINI_API_KEY},
  {HH_MY_COACH_ACQUAINTANCE_FREE_MODEL:'unsupported-paid-model'},
 ]){
  const fixture=setup({env}),capability=fixture.capability()
  assert.deepEqual(capability,{available:false,model:null,reason:'configuration_unavailable'})
  assert.equal(fixture.calls.reader,0);assertPublic(capability,fixture)
 }
})
test('readiness requires existing project identity and structurally valid request workload identity',()=>{
 for(const [env,headers,reason] of [
  [{HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:undefined},{},'project_identity_unavailable'],
  [{HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:'bad/path'},{},'project_identity_unavailable'],
  [{HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER:'wrong'},{},'project_identity_unavailable'],
  [{HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROJECT_NUMBER:validEnv.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER},{},'project_reader_unavailable'],
  [{HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_POOL:''},{},'project_reader_unavailable'],
  [{HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_WIF_PROVIDER:'bad/path'},{},'project_reader_unavailable'],
  [{VERCEL:'0'},{},'project_reader_unavailable'],
  [{},{'x-vercel-oidc-token':null},'project_reader_unavailable'],
  [{},{'x-vercel-oidc-token':'x'.repeat(8193)},'project_reader_unavailable'],
 ]){
  const fixture=setup({env,headers}),capability=fixture.capability()
  assert.deepEqual(capability,{available:false,model:null,reason});assertPublic(capability,fixture)
 }
})
test('actor rollout region and shared allowance gates cannot be replaced by client hints',()=>{
 for(const [options,reason] of [
  [{staff:false},'owner_required'],[{shared:false},'allowance_unavailable'],
  [{env:{HH_COACH_ACQUAINTANCE_ENABLED:'false'}},'feature_disabled'],
  [{env:{HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:'false'}},'feature_disabled'],
  [{headers:{'x-vercel-ip-country':'DE'}},'region_unavailable'],
  [{headers:{'x-vercel-ip-country':null}},'region_unavailable'],
  [{headers:{'x-hh-account-id':'previous-owner'}},'account_changed'],
 ]){
  const fixture=setup(options)
  fixture.request.available=true;fixture.request.eligibleTrainingEntry=true
  const capability=fixture.capability()
  assert.deepEqual(capability,{available:false,model:null,reason})
  assert.equal(fixture.calls.reader,0);assertPublic(capability,fixture)
 }
})
test('configured model is reported truthfully and no proof object is cached or serialized',()=>{
 const fixture=setup({env:{HH_MY_COACH_ACQUAINTANCE_FREE_MODEL:'gemini-3.8-live'}})
 const first=fixture.capability(),second=fixture.capability()
 assert.equal(first.model,'gemini-3.8-live')
 assert.equal(first.reason,'configured_pending_server_proof')
 assert.notEqual(first,second)
 assert.equal(fixture.calls.reader,2)
 assertPublic(first,fixture);assertPublic(second,fixture)
})
test('both actual metadata branches expose only the isolated training capability and keep private/direct audio closed',async()=>{
 for(const which of ['dedicated','catchall']){
  for(const options of [{},{env:{HH_GEMINI_FREE_API_KEY:undefined}},{headers:{'x-vercel-oidc-token':null}},{staff:false},{shared:false}]){
   const fixture=setup(options),expected=fixture.capability(),output=await engines(which,fixture)
   assert.equal(output.schema,'HH_MY_COACH_ENGINES_V1')
   assert.equal(output.gemini_live_free,false);assert.equal(output.live,false)
   assert.equal(output.gemini_free,false);assert.equal(output.gemini_paid,false)
   assert.equal(output.native_free_owner,fixture.staff)
   assert.equal(output.standard_module_live,which==='dedicated'?false:undefined)
   assert.equal(output.standard_module_live_reason,which==='catchall'?undefined:'feature_disabled')
   assert.equal(output.native_practice_access,which==='dedicated'?true:undefined)
   assert.equal(output.gemini_tts_free,false);assert.equal(output.gemini_tts_paid,false)
   assert.equal(output.gemini_live_reason,'eligible_training_entry_required')
   assert.deepEqual(output.gemini_live_free_training,expected)
   assertPublic(output.gemini_live_free_training,fixture)
   const serialized=JSON.stringify(output)
   assert.ok(!serialized.includes(validEnv.HH_GEMINI_FREE_API_KEY))
   assert.ok(!serialized.includes('synthetic-oidc-credential'))
  }
 }
})
