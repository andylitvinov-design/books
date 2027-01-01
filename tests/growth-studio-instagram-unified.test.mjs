import assert from 'node:assert/strict'
import test from 'node:test'
import {META_ACCOUNT_TARGETS} from '../lib/growth-studio/meta-instagram.mjs'
import {UNIFIED_ACCOUNT_TARGETS,UNIFIED_CALLBACK,buildUnifiedAuthorizationUrl,exchangeUnifiedCode} from '../lib/growth-studio/meta-instagram-unified.mjs'
import {createUnifiedStore,unifiedReady} from '../lib/growth-studio/instagram-unified-store.mjs'
const env={HH_GROWTH_INSTAGRAM_UNIFIED_ENABLED:'true',META_UNIFIED_APP_ID:'111111',
 META_UNIFIED_APP_SECRET:'a'.repeat(32),META_UNIFIED_CONFIG_ID:'222222',META_UNIFIED_BUSINESS_ID:'333333',
 META_UNIFIED_REDIRECT_URI:UNIFIED_CALLBACK,META_TOKEN_ENCRYPTION_KEY:'b'.repeat(40),
 PRESCRIPTIONS_KV_REST_API_URL:'https://kv.example.test',PRESCRIPTIONS_KV_REST_API_TOKEN:'synthetic'}
const scopes=['instagram_basic','instagram_content_publish','instagram_manage_insights','instagram_manage_messages']
const token='synthetic_token_no_real_permissions'
const epoch=1770000000000
const now=()=>epoch
function graph({businessId='333333',actualScopes=scopes,expiresAt=epoch/1000+86400,name='andy.therapist',duplicate=false}={}){
 const calls=[]
 return {calls,async fetchFn(url,options){
  calls.push({url,options})
  assert.equal(url.origin,'https://graph.facebook.com')
  assert.equal(options.redirect,'error')
  if(url.pathname.endsWith('/oauth/access_token'))
   return Response.json({access_token:token})
  if(url.pathname.endsWith('/debug_token'))
   return Response.json({data:{is_valid:true,app_id:'111111',scopes:actualScopes,expires_at:expiresAt}})
  if(url.pathname.endsWith('/me'))return Response.json({client_business_id:businessId})
  assert.equal(options.headers.Authorization,'Bearer '+token)
  assert.ok(!url.href.includes(token))
  if(!url.searchParams.has('after'))
   return Response.json({data:[{id:'555555',username:'wizards.secrets'}],paging:{next:'https://not-meta.example/token',cursors:{after:'page_2'}}})
  assert.equal(url.searchParams.get('after'),'page_2')
  return Response.json({data:[{id:'444444',username:name},...(duplicate?[{id:'666666',username:name}]:[])]})
 }}
}
const exchange=(mock)=>exchangeUnifiedCode({code:'example',targetId:'andy_therapist',expectedUsername:'andy.therapist',env,fetchFn:mock.fetchFn,now:now()})
test('admin login uses registered callback, exact state and config; not direct Instagram or ad scope',()=>{
 const state='a'.repeat(43)
 const url=new URL(buildUnifiedAuthorizationUrl(state,env))
 assert.equal(url.origin,'https://www.facebook.com')
 assert.equal(url.searchParams.get('config_id'),'222222')
 assert.equal(url.searchParams.get('state'),state)
 assert.equal(url.searchParams.get('redirect_uri'),UNIFIED_CALLBACK)
 assert.equal(url.searchParams.get('prompt'),'login')
 assert.equal(url.searchParams.has('scope'),false)
 assert.equal(url.searchParams.has('client_secret'),false)
 assert.throws(()=>buildUnifiedAuthorizationUrl('bad',env),{code:'instagram_unified_invalid_state'})
 assert.equal(unifiedReady({...env,HH_GROWTH_INSTAGRAM_UNIFIED_ENABLED:'false'}),false)
})
test('exchange binds the business, locates the exact handle on later page, and never follows Meta next URL',async()=>{
 const mock=graph(), result=await exchange(mock)
 assert.equal(result.businessId,'333333')
 assert.equal(result.instagramAccountId,'444444')
 assert.equal(result.provider,'instagram_unified')
 assert.equal(mock.calls.length,5)
 assert.equal(mock.calls[0].url.searchParams.get('redirect_uri'),UNIFIED_CALLBACK)
 assert.deepEqual(mock.calls.map(x=>x.url.pathname),['/v27.0/oauth/access_token','/v27.0/debug_token','/v27.0/me','/v27.0/me/assigned_instagram_accounts','/v27.0/me/assigned_instagram_accounts'])
})
test('fails closed on wrong business, ambiguous accounts, wrong username, permanent tokens and broadened scope',async()=>{
 for(const [options,code] of [[{businessId:'999999'},'instagram_unified_business_mismatch'],
  [{duplicate:true},'instagram_unified_identity_mismatch'],[{name:'other'},'instagram_unified_identity_mismatch'],
  [{expiresAt:0},'instagram_unified_invalid_expiry'],
  [{actualScopes:[...scopes,'ads_read']},'instagram_unified_permissions_mismatch'],
  [{actualScopes:scopes.slice(1)},'instagram_unified_permissions_mismatch']]){
   await assert.rejects(exchange(graph(options)),{code})
  }
})
test('does not leak Meta/provider error strings or forward the token to another host',async()=>{
 await assert.rejects(exchange({fetchFn:async()=>{throw new Error('sensitive provider error')}}),
  error=>error.code==='instagram_unified_unavailable'&&!error.message.includes('sensitive'))
})
test('state binds owner session, can be used once, and only encrypted credentials are in the separate namespace',async()=>{
 const data=new Map()
 const fetchFn=async (_,o)=>{
  const [type,a,b,c,d]=JSON.parse(o.body)
  let result=null
  if(type==='SET'){data.set(a,b);result='OK'}
  if(type==='GET')result=data.get(a)??null
  if(type==='DEL')result=Number(data.delete(a))
  if(type==='EVAL'){
   if(a.includes("redis.call('DEL'")){
    result=Number(data.get(c)===d)
    if(result)data.delete(c)
   }else{
    result=Number((data.get(c)??'')===d)
    if(result)data.set(c,JSON.parse(o.body)[5])
   }
  }
  return Response.json({result})
 }
 const store=createUnifiedStore({env,fetchFn,now})
 const actor={id:'owner',claims:{session_id:'session'}}
 const issued=await store.start('andy_therapist',actor)
 await assert.rejects(store.consume(issued.state,issued.sealed,{id:'owner',claims:{session_id:'other'}}),{code:'instagram_unified_invalid_state'})
 assert.equal(await store.consume(issued.state,issued.sealed,actor),'andy_therapist')
 await assert.rejects(store.consume(issued.state,issued.sealed,actor),{code:'instagram_unified_invalid_state'})
 const record=await exchange(graph())
 await store.connect('andy_therapist',record)
 assert.deepEqual(await store.status('andy_therapist'),{targetId:'andy_therapist',expiresAt:new Date(record.expiresAt).toISOString()})
 assert.ok([...data.keys()].every(x=>x.includes(':instagram-unified:')))
 assert.ok(![...data.values()].join().includes(token))
 await assert.rejects(store.connect('andy_therapist',{...record,instagramAccountId:'999999'}),{code:'instagram_unified_identity_mismatch'})
 await store.disconnect('andy_therapist')
 assert.deepEqual(await store.status('andy_therapist'),{targetId:'andy_therapist',expiresAt:null})
})

test('Carmen is pinned to her exact Unified Login handle, never a legacy or personal destination',async()=>{
 assert.equal(UNIFIED_ACCOUNT_TARGETS.carmen_freelife.handle,'carmen.freelife')
 assert.equal(Object.hasOwn(META_ACCOUNT_TARGETS,'carmen_freelife'),false)
 const attempt=(mock,expectedUsername,pin='444444')=>exchangeUnifiedCode({code:'example',targetId:'carmen_freelife',expectedUsername,env:{...env,META_UNIFIED_CARMEN_RU_ACCOUNT_ID:pin},fetchFn:mock.fetchFn,now:now()})
 const uncalled=graph({name:'andy.therapist'})
 await assert.rejects(attempt(uncalled,'andy.therapist'),{code:'instagram_unified_invalid_target'})
 assert.equal(uncalled.calls.length,0)
 await assert.rejects(attempt(graph({name:'carmen.freelife.alt'}),'carmen.freelife'),{code:'instagram_unified_identity_mismatch'})
 await assert.rejects(attempt(graph({name:'carmen.freelife'}),'carmen.freelife','999999'),{code:'instagram_unified_identity_mismatch'})
 const result=await attempt(graph({name:'carmen.freelife'}),'carmen.freelife')
 assert.equal(result.username,'carmen.freelife')
 assert.equal(result.targetId,'carmen_freelife')
 assert.equal(result.instagramAccountId,'444444')
})

test('English destinations stay isolated and cannot start OAuth until their unique Meta IDs are configured',async()=>{
 const actor={id:'owner',claims:{session_id:'session'}}
 let attempts=0
 const rc=async()=>{attempts++;return Response.json({result:'OK'})}
 const wrong={...env,META_UNIFIED_CARMEN_EN_ACCOUNT_ID:'444444',META_UNIFIED_MYLIFE_EN_ACCOUNT_ID:'444444'}
 for(const [targetId,expectedUsername,flag] of [
  ['carmen_aicoach','carmen.aicoach','META_UNIFIED_CARMEN_EN_ACCOUNT_ID'],
  ['mylife_aicoach','mylife.aicoach','META_UNIFIED_MYLIFE_EN_ACCOUNT_ID'],
 ]){
  assert.equal(UNIFIED_ACCOUNT_TARGETS[targetId].handle,expectedUsername)
  assert.equal(Object.hasOwn(META_ACCOUNT_TARGETS,targetId),false)
  for(const config of [env,wrong]){
   const mocked=graph({name:expectedUsername})
   await assert.rejects(createUnifiedStore({env:config,fetchFn:rc}).start(targetId,actor),{code:'instagram_unified_account_not_verified'})
   await assert.rejects(exchangeUnifiedCode({code:'example',targetId,expectedUsername,env:config,fetchFn:mocked.fetchFn,now:now()}),{code:'instagram_unified_account_not_verified'})
   assert.equal(mocked.calls.length,0)
  }
  const config={...env,[flag]:'444444'}
  const other=targetId==='carmen_aicoach'?'mylife.aicoach':'carmen.aicoach'
  await assert.rejects(exchangeUnifiedCode({code:'example',targetId,expectedUsername,env:config,fetchFn:graph({name:other}).fetchFn,now:now()}),{code:'instagram_unified_identity_mismatch'})
  const grant=await exchangeUnifiedCode({code:'example',targetId,expectedUsername,env:config,fetchFn:graph({name:expectedUsername}).fetchFn,now:now()})
  assert.equal(grant.username,expectedUsername)
 }
 assert.equal(attempts,0)
 const ru=await createUnifiedStore({env,fetchFn:rc}).status('carmen_freelife')
 assert.deepEqual(ru,{targetId:'carmen_freelife',expiresAt:null})
 assert.equal(attempts,0)
})
