import test from 'node:test'
import assert from 'node:assert/strict'
import {createAntiStressMiniProbeHandler,createMiniGoogleReadToken} from '../lib/app/anti-stress-mini-probe.mjs'

const id='3ce09279-e040-4cdc-9a9f-8c268737406b'
const allowance=()=>({reserveConnection(){assert.fail('mock runner must not open a provider')},settleConnection(){assert.fail('mock runner must not settle a provider')}})
const request=(body={locale:'es',personaId:'mira'},account=id)=>new Request('https://site.test/api/app/my-coach/anti-stress-mini/probe',{
 method:'POST',headers:{'Content-Type':'application/json','x-hh-account-id':account},body:JSON.stringify(body)
})

test('the probe is owner-only, requires readiness and rejects arbitrary input',async()=>{
 let calls=0
 const services={getConfig:()=>({}),allowance,sameOrigin(){},auth:()=>({verified:async()=>({id}),apply:r=>r}),owner:()=>true,
  country:()=>'CA',token:()=>async()=> 'synthetic-access-token',reserve(){},run:async()=>{calls++;return {mode:'synthetic_duplex'}}}
 assert.equal((await createAntiStressMiniProbeHandler(services)(request())).status,503)
 const active=createAntiStressMiniProbeHandler({...services,enabled:()=>true})
 assert.equal((await active(request(undefined,'other-account'))).status,409)
 assert.equal((await active(request({locale:'es',personaId:'mira',audio:'caller-data'}))).status,400)
 assert.equal((await active(request({locale:'es',personaId:'mira',country:'US'}))).status,400)
 assert.equal((await createAntiStressMiniProbeHandler({...services,enabled:()=>true,owner:()=>false})(request())).status,403)
 assert.equal((await createAntiStressMiniProbeHandler({...services,enabled:()=>true,country:()=>null})(request())).status,503)
 assert.equal(calls,0)
})

test('the owner endpoint streams one complete synthetic session without exposing raw internal state',async()=>{
 const services={getConfig:()=>({}),allowance,sameOrigin(){},auth:()=>({verified:async()=>({id}),apply:r=>r}),owner:()=>true,
  enabled:()=>true,country:()=>'CA',token:()=>async()=> 'synthetic-access-token',
  reserve(_config,actor){assert.equal(actor.id,id)},
  async run(selection,options){
   assert.deepEqual(selection,{country:'CA',locale:'es',personaId:'mira'})
   assert.equal(await options.getAccessToken(), 'synthetic-access-token')
   assert.equal(typeof options.reserveConnection,'function');assert.equal(typeof options.settleConnection,'function')
   options.onStage({stageId:'state',remainingMs:160000,audio:{mimeType:'audio/pcm;rate=24000',data:'AQI='}})
   return {sessionId:'anti_stress_mini',stages:[{stageId:'state',audioBytes:2}],resumeHandle:'never publish'}
  }}
 const response=await createAntiStressMiniProbeHandler(services)(request())
 assert.equal(response.status,200)
 assert.match(response.headers.get('cache-control'),/no-store/)
 assert.match(response.headers.get('cache-control'),/no-transform/)
 assert.match(response.headers.get('content-type'),/application\/x-ndjson/)
 const wire=await response.text()
 assert.doesNotMatch(wire,/never publish|synthetic-access-token/)
 const [stage,finish]=wire.trim().split('\n').map(JSON.parse)
 assert.equal(stage.type,'stage');assert.equal(stage.stageId,'state');assert.equal(finish.type,'complete')
})

test('Google read token uses a separate WIF project and does not follow redirects',async()=>{
 const calls=[]
 const get=createMiniGoogleReadToken({oidc:'trusted-vercel-token',wifProjectNumber:'123456789',geminiProjectNumber:'987654321',pool:'mini-read',provider:'vercel-prod',
  fetcher:async(url,options)=>{calls.push({url,options});return Response.json({access_token:'one-short-token',expires_in:900})}})
 assert.equal(await get({}),'one-short-token')
 assert.equal(await get({}),'one-short-token')
 assert.equal(calls.length,1)
 assert.equal(calls[0].url,'https://sts.googleapis.com/v1/token')
 assert.equal(calls[0].options.redirect,'error')
 assert.equal(calls[0].options.body.get('audience'),'//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/mini-read/providers/vercel-prod')
 const config={oidc:'x',wifProjectNumber:'123456789',geminiProjectNumber:'987654321',pool:'mini-read',provider:'vercel-prod'}
 assert.equal(createMiniGoogleReadToken({...config,wifProjectNumber:'../wrong'}),null)
 assert.equal(createMiniGoogleReadToken({...config,wifProjectNumber:undefined}),null)
 assert.equal(createMiniGoogleReadToken({...config,geminiProjectNumber:undefined}),null)
 assert.equal(createMiniGoogleReadToken({...config,wifProjectNumber:config.geminiProjectNumber}),null)
})

test('the shared STS exchange preserves the sanitized Mini failure', async () => {
 const reader=createMiniGoogleReadToken({oidc:'test-only',wifProjectNumber:'123456789',geminiProjectNumber:'987654321',
  pool:'mini-read',provider:'vercel-prod',fetcher:async()=>Response.json({access_token:'invalid token',expires_in:90})})
 await assert.rejects(reader({signal:new AbortController().signal}),{message:'MINI_FREE_PROJECT_UNVERIFIED'})
})

test('the synthetic stage arrives before completion and a browser disconnect aborts the runner',{timeout:1000},async()=>{
 let signal
 const finished=Promise.withResolvers()
 const response=await createAntiStressMiniProbeHandler({getConfig:()=>({}),allowance,sameOrigin(){},auth:()=>({verified:async()=>({id}),apply:r=>r}),
  owner:()=>true,enabled:()=>true,country:()=>'CA',token:()=>async()=> 'synthetic-access-token',reserve(){},
  async run(_selection,options){
   signal=options.signal
   options.onStage({stageId:'contact',remainingMs:180000,audio:{mimeType:'audio/pcm;rate=24000',data:'AQI='}})
   await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}))
   finished.resolve()
   return {sessionId:'anti_stress_mini',stages:[]}
  }})(request())
 const reader=response.body.getReader()
 const first=await reader.read()
 assert.equal(JSON.parse(new TextDecoder().decode(first.value)).stageId,'contact')
 const flush=await reader.read()
 assert.equal(new TextDecoder().decode(flush.value),' ')
 await reader.cancel()
 await finished.promise
 assert.equal(signal.aborted,true)
})
