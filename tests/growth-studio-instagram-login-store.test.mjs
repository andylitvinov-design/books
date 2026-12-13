import test from 'node:test'
import assert from 'node:assert/strict'
import {createInstagramLoginStore,growthInstagramLoginStatus,IG_CALLBACK} from '../lib/growth-studio/instagram-login-store.mjs'
const env={META_INSTAGRAM_APP_ID:'123456',META_INSTAGRAM_APP_SECRET:'fixture-only',
 META_INSTAGRAM_REDIRECT_URI:IG_CALLBACK,META_GRAPH_API_VERSION:'v27.0',META_TOKEN_ENCRYPTION_KEY:'x'.repeat(48),
 PRESCRIPTIONS_KV_REST_API_URL:'https://redis.example.test',PRESCRIPTIONS_KV_REST_API_TOKEN:'fixture-only'}
const actor={id:'owner-fixture',claims:{session_id:'active-fixture'}}, now=1788918000000
const record={provider:'instagram_login',targetId:'wizards_secrets',username:'wizards.secrets',instagramAccountId:'10000000000012345',instagramScopedId:'10000000000012346',accountType:'BUSINESS',scopes:['instagram_business_basic','instagram_business_content_publish'],issuedAt:now,expiresAt:now+60*86400000,accessToken:'this-token-must-not-appear'}
function fixture(clockNow=()=>now){
 const kv=new Map(), expires=new Map()
 const read=k=>{if(expires.has(k)&&expires.get(k)<=clockNow()){kv.delete(k);expires.delete(k)}return kv.get(k)??null}
 const put=(k,v,ttl)=>{kv.set(k,v);expires.set(k,clockNow()+ttl*1000)}
 const fetchFn=async(_url,opts)=>{
  const [action,...args]=JSON.parse(opts.body)
  let value
  if(action==='GET')value=read(args[0])
  if(action==='SET'){
   if(read(args[0])!==null)value=null
   else{put(args[0],args[1],Number(args[args.indexOf('EX')+1]));value='OK'}
  }
  if(action==='DEL')value=Number(kv.delete(args[0]))
  if(action==='EVAL'){
   const [script,,key,expected,next,ttl]=args
   if(script.includes("redis.call('DEL'")){
    if(read(key)===expected){value=read(key);kv.delete(key)}
    else value=null
   }else{
    if((read(key)??'')===expected){put(key,next,Number(ttl));value=1}else value=0
   }
  }
  return Response.json({result:value})
 }
 const store=createInstagramLoginStore({env,fetchFn,now:clockNow})
 return {store,kv}
}
test('commissioning accepts only the canonical exact callback and does not disclose secrets',()=>{
 assert.equal(growthInstagramLoginStatus(env).authorizationReady,true)
 const invalid=growthInstagramLoginStatus({...env,META_INSTAGRAM_REDIRECT_URI:'https://elsewhere.example/callback'})
 assert.deepEqual(invalid,{authorizationReady:false,missingSettings:['META_INSTAGRAM_REDIRECT_URI']})
 assert.doesNotMatch(JSON.stringify(invalid),/fixture-only/)
})
test('state is encrypted, one-use and exact owner-session bound, including concurrent replay',async()=>{
 const {store}=fixture()
 await assert.rejects(store.start('__proto__',actor),{code:'instagram_login_invalid_target'})
 const {state,seal}=await store.start('wizards_secrets',actor)
 assert.doesNotMatch(seal,/wizards|owner-fixture/)
 await assert.rejects(store.consume(state,seal,{...actor,claims:{session_id:'other-fixture'}}),{code:'instagram_login_invalid_state'})
 const r=await Promise.allSettled([store.consume(state,seal,actor),store.consume(state,seal,actor)])
 assert.deepEqual(r.map(v=>v.status).sort(),['fulfilled','rejected'])
})
test('ciphertext, pinned account, safe status and disconnect work without a second credential source',async()=>{
 const {store,kv}=fixture()
 assert.equal((await store.status('wizards_secrets')).connectionState,'not_connected')
 await store.connect('wizards_secrets',record)
 assert.doesNotMatch(JSON.stringify([...kv.values()]),/this-token|wizards.secrets/)
 const status=await store.status('wizards_secrets')
 assert.equal(status.handle,'wizards.secrets')
 assert.equal(status.connectionState,'configured_unverified')
 assert.doesNotMatch(JSON.stringify(status),/accessToken|this-token/)
 await assert.rejects(store.connect('wizards_secrets',{...record,instagramAccountId:'10000000000012347'}),{code:'instagram_login_identity_mismatch'})
 await store.disconnect('wizards_secrets')
 assert.equal((await store.status('wizards_secrets')).connectionState,'not_connected')
})
test('refresh does no provider work when the saved token is not due',async()=>{
 const {store}=fixture()
 await store.connect('wizards_secrets',record)
 const res=await store.refreshOne({providerFetch:()=>assert.fail('unnecessary provider call')})
 assert.deepEqual(res,{state:'no_refresh_due'})
})

for(const permanent of [true,false])test(`a ${permanent?'revoked':'temporarily unavailable'} first account cannot starve a due second account`,async()=>{
 const day=86400000
 let t=now
 const {store}=fixture(()=>t)
 const other={...record,targetId:'andy_therapist',username:'andy.therapist',instagramAccountId:'10000000000012399',instagramScopedId:'10000000000012398',accessToken:'test-token-b'}
 await store.connect(record.targetId,record)
 await store.connect(other.targetId,other)
 t+=51*day
 const refreshCalls=[]
 const providerFetch=async href=>{
  const url=new URL(href),token=url.searchParams.get('access_token')
  if(url.pathname==='/refresh_access_token'){
   refreshCalls.push(token)
   if(token===record.accessToken)return Response.json({error:{code:permanent?190:4}},{status:400})
   assert.equal(token,other.accessToken)
   return Response.json({access_token:'test-renewed-b',token_type:'bearer',expires_in:60*86400})
  }
  assert.equal(url.pathname,'/v27.0/me')
  return Response.json({user_id:other.instagramAccountId,id:other.instagramScopedId,username:other.username,account_type:other.accountType})
 }
 assert.deepEqual(await store.refreshOne({providerFetch}),{state:permanent?'reauthorization_required':'backoff'})
 t+=300000
 assert.deepEqual(await store.refreshOne({providerFetch}),{state:'refreshed'})
 t+=300000
 assert.deepEqual(await store.refreshOne({providerFetch}),{state:'no_refresh_due'})
 assert.deepEqual(refreshCalls,[record.accessToken,other.accessToken])
 assert.equal((await store.status(record.targetId)).connectionState,permanent?'reauthorization_required':'configured_unverified')
 await store.connect(record.targetId,{...record,issuedAt:t,expiresAt:t+60*day})
 assert.equal((await store.status(record.targetId)).connectionState,'configured_unverified')
 assert.equal((await store.status(other.targetId)).refresh,'not_eligible')
})
