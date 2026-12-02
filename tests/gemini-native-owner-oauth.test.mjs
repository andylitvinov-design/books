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
