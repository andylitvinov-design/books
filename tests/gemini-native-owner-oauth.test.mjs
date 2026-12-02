import test from 'node:test'
import assert from 'node:assert/strict'
import {discoverUnbilledGoogleKeyProject} from '../lib/coaching/google-unbilled-project.mjs'
import {scopes,nativeGoogleTokenExpiry,nativeGoogleGrantValid,challengeMatches} from '../lib/coaching/gemini-native-owner-oauth.mjs'
const id='gen-lang-client-0249231971',number='123456789012',parent='projects/'+number+'/locations/global'
const fixtures={'apikeys.googleapis.com':{parent,name:parent+'/keys/test'},'cloudresourcemanager.googleapis.com':{name:'projects/'+number,projectId:id,state:'ACTIVE'},'cloudbilling.googleapis.com':{name:'projects/'+id+'/billingInfo',projectId:id,billingEnabled:false}}
function opts(overrides={}){return {apiKey:'fixture-only',projectId:id,getAccessToken:async()=> 'fixture-oauth',signal:new AbortController().signal,fetcher:async(url,init)=>{
 const u=new URL(url);assert.equal(init.method,'GET');assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');assert.equal(init.headers.Authorization,'Bearer fixture-oauth')
 return Response.json({...fixtures[u.hostname],...overrides[u.hostname]})
}}}
test('discover project number from exact key, reject wrong identity or billing without WIF',async()=>{
 assert.equal(await discoverUnbilledGoogleKeyProject(opts()),number)
 for(const [host,change] of [['apikeys.googleapis.com',{parent:'projects/other/locations/global'}],['apikeys.googleapis.com',{name:parent+'/keys/test/extra'}],['cloudresourcemanager.googleapis.com',{projectId:'wrong-project'}],['cloudresourcemanager.googleapis.com',{state:'DELETE_REQUESTED'}],['cloudbilling.googleapis.com',{billingEnabled:true}],['cloudbilling.googleapis.com',{billingEnabled:null}],['cloudbilling.googleapis.com',{billingAccountName:'billingAccounts/123'}]])assert.equal(await discoverUnbilledGoogleKeyProject(opts({[host]:change})),null)
 assert.equal(await discoverUnbilledGoogleKeyProject({...opts(),signal:AbortSignal.abort()}),null)
})
test('read-only scopes and expiring owner/session bound authorization',()=>{
 const now=1234567890000,info={scope:scopes.join(' ')+' openid email profile',expires_in:3600}
 const expiresAt=nativeGoogleTokenExpiry(info,now);assert.equal(expiresAt,now+3570000)
 for(const bad of [{...info,scope:scopes[0]},{...info,scope:info.scope+' https://www.googleapis.com/auth/cloud-platform'},{...info,expires_in:299},null])assert.equal(nativeGoogleTokenExpiry(bad,now),null)
 const actor={id:'owner',claims:{session_id:'session'}},grant={owner:actor.id,session:'session',projectId:id,projectNumber:number,accessToken:'local-fixture-token-for-tests',expiresAt}
 assert.ok(nativeGoogleGrantValid(grant,actor,id,now))
 for(const bad of [{...grant,owner:'other'},{...grant,session:'other'},{...grant,projectId:'other'},{...grant,expiresAt:now+1000}])assert.equal(nativeGoogleGrantValid(bad,actor,id,now),false)
 const nonce='a'.repeat(43),state={owner:actor.id,session:'session',nonce,time:now}
 assert.ok(challengeMatches(state,nonce,actor,now));assert.equal(challengeMatches(state,'b'.repeat(43),actor,now),false);assert.equal(challengeMatches(state,nonce,actor,now+600001),false)
})


test('a provisioned server-only read grant is refreshed without a browser consent loop',async()=>{
 const {nativeGoogleRenewableConfig,createNativeGoogleRenewableReader}=await import('../lib/coaching/gemini-native-owner-oauth.mjs')
 const row={clientId:'test-client-id-12345.apps.googleusercontent.com',clientSecret:'fixture-only-secret',refreshToken:'fixture-only-refresh-token',projectId:id,projectNumber:number}
 const credentials=nativeGoogleRenewableConfig(JSON.stringify(row),id)
 assert.ok(credentials)
 for(const bad of [{...row,projectId:'different-project'},{...row,projectNumber:'bad'},{...row,refreshToken:'tiny'},{...row,clientId:'not-a-client'},{...row,token:'unexpected'}])
  assert.equal(nativeGoogleRenewableConfig(JSON.stringify(bad),id),null)
 let calls=0,now=1234567890000,scope=scopes.join(' '),ok=true
 const read=createNativeGoogleRenewableReader(credentials,{now:()=>now,fetcher:async(url,init)=>{
  assert.equal(url,'https://oauth2.googleapis.com/token');assert.equal(init.method,'POST');assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store')
  assert.equal(init.body.get('grant_type'),'refresh_token');assert.equal(init.body.get('scope'),scopes.join(' '));calls++
  return {ok,json:async()=>({access_token:'fixture-only-access-token-'+calls,token_type:'Bearer',scope,expires_in:3600})}
 }})
 assert.equal(await read({}),'fixture-only-access-token-1')
 assert.equal(await read({}),'fixture-only-access-token-1');assert.equal(calls,1)
 now+=3600000;assert.equal(await read({}),'fixture-only-access-token-2');assert.equal(calls,2)
 now+=3600000;scope+=' https://www.googleapis.com/auth/cloud-platform';await assert.rejects(read({}),/MINI_FREE_PROJECT_UNVERIFIED/)
 now+=3600000;scope=scopes.join(' ');ok=false;await assert.rejects(read({}),/MINI_FREE_PROJECT_UNVERIFIED/)
})


test('OAuth diagnostics use fixed localized HTML, not provider content',async()=>{
 const {nativeGoogleProofView}=await import('../lib/coaching/gemini-native-owner-oauth.mjs')
 const raw='provider_token=<script>secret</script>',invalid=nativeGoogleProofView(raw,'ru-RU')
 assert.equal(invalid.reason,'verification_failed')
 assert.equal(invalid.status,403)
 assert.match(invalid.html,/<html lang="ru">/)
 assert.ok(!invalid.html.includes(raw)&&!invalid.html.includes('secret'))
 assert.match(invalid.html,/href="\/ru\/my-coach"/)
 assert.equal(nativeGoogleProofView('verified').status,200)
 assert.match(nativeGoogleProofView('start_from_site').html,/href="\/api\/app\/my-coach\/google-free-proof"/)
})
test('Google verification diagnostics fail closed at the exact stage',async()=>{
 const {inspectUnbilledGoogleKeyProject}=await import('../lib/coaching/google-unbilled-project.mjs')
 for(const [host,expected] of [['apikeys.googleapis.com','key_lookup_denied'],['cloudresourcemanager.googleapis.com','project_read_denied'],['cloudbilling.googleapis.com','billing_read_denied']]){
  const original=opts()
  const result=await inspectUnbilledGoogleKeyProject({...original,fetcher:async(url,init)=>new URL(url).hostname===host?{ok:false,json:async()=>{throw Error('must not read error body')}}:original.fetcher(url,init)})
  assert.deepEqual(result,{number:null,reason:expected})
 }
 assert.deepEqual(await inspectUnbilledGoogleKeyProject(opts({'cloudbilling.googleapis.com':{billingEnabled:true}})),{number:null,reason:'billing_not_free'})
 assert.deepEqual(await inspectUnbilledGoogleKeyProject(opts({'cloudresourcemanager.googleapis.com':{state:'DELETE_REQUESTED'}})),{number:null,reason:'project_identity_mismatch'})
 assert.deepEqual(await inspectUnbilledGoogleKeyProject(opts()),{number,reason:'verified'})
})


test('Gemini key metadata probe is direct, non-generating, sanitized and cannot grant billing proof',async()=>{
 const {probeNativeGeminiKey,nativeGoogleProofView}=await import('../lib/coaching/gemini-native-owner-oauth.mjs')
 const key='AQ.'+'a'.repeat(50),model='gemini-3.1-flash-live-preview'
 let calls=0
 const opts={apiKey:key,model,signal:new AbortController().signal,fetcher:async(url,init)=>{
  calls++
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/'+model)
  assert.equal(init.method,'GET');assert.equal(init.body,undefined);assert.deepEqual(init.headers,{'x-goog-api-key':key})
  assert.equal(init.cache,'no-store');assert.equal(init.redirect,'error')
  return Response.json({name:'models/'+model,description:key})
 }}
 assert.equal(await probeNativeGeminiKey(opts),'key_metadata_ok')
 assert.equal(calls,1)
 assert.equal(await probeNativeGeminiKey({...opts,apiKey:'invalid'}),'key_configuration')
 assert.equal(await probeNativeGeminiKey({...opts,model:'../other'}),'key_configuration')
 assert.equal(await probeNativeGeminiKey({...opts,signal:AbortSignal.abort()}),'key_metadata_unavailable')
 assert.equal(calls,1)
 for(const [status,reason] of [[400,'key_metadata_denied'],[401,'key_metadata_denied'],[403,'key_metadata_denied'],[404,'key_metadata_model_missing'],[402,'key_metadata_payment_required'],[429,'key_metadata_rate_limited'],[503,'key_metadata_unavailable']])
  assert.equal(await probeNativeGeminiKey({...opts,fetcher:async()=>({ok:false,status,json:async()=>{throw Error('error body must not be read')}})}),reason)
 assert.equal(await probeNativeGeminiKey({...opts,fetcher:async()=>Response.json({name:'models/other'})}),'key_metadata_unavailable')
 const page=nativeGoogleProofView('key_metadata_ok','ru')
 assert.equal(page.status,200);assert.equal(page.ok,false);assert.ok(page.html.includes('не подтверждает Free Tier'));assert.ok(!page.html.includes(key))
 assert.match(nativeGoogleProofView('start_key_check').html,/google-free-proof\?check=key/)
})
