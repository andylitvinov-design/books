import test from 'node:test'
import assert from 'node:assert/strict'
import {createInstagramLoginStore,growthInstagramLoginStatus,IG_CALLBACK} from '../lib/growth-studio/instagram-login-store.mjs'
const env={META_INSTAGRAM_APP_ID:'123456',META_INSTAGRAM_APP_SECRET:'fixture-only',
 META_INSTAGRAM_REDIRECT_URI:IG_CALLBACK,META_GRAPH_API_VERSION:'v27.0',META_TOKEN_ENCRYPTION_KEY:'x'.repeat(48),
 PRESCRIPTIONS_KV_REST_API_URL:'https://redis.example.test',PRESCRIPTIONS_KV_REST_API_TOKEN:'fixture-only'}
const actor={id:'owner-fixture',claims:{session_id:'active-fixture'}}, now=1788918000000
const record={provider:'instagram_login',targetId:'wizards_secrets',username:'wizards.secrets',instagramAccountId:'10000000000012345',instagramScopedId:'10000000000012346',accountType:'BUSINESS',scopes:['instagram_business_basic','instagram_business_content_publish'],issuedAt:now,expiresAt:now+60*86400000,accessToken:'this-token-must-not-appear'}
function fixture(useNow=()=>now){
 const kv=new Map()
 const fetchFn=async(_url,opts)=>{
  const [action,...args]=JSON.parse(opts.body)
  let value
  if(action==='GET')value=kv.get(args[0])??null
  if(action==='SET'){
   if(kv.has(args[0]))value=null
   else{kv.set(args[0],args[1]);value='OK'}
  }
  if(action==='DEL')value=Number(kv.delete(args[0]))
  if(action==='EVAL'){
   const [script,_n,key,expected,next]=args
   if(script.includes("redis.call('DEL'")){
    if(kv.get(key)===expected){value=kv.get(key);kv.delete(key)}
    else value=null
   }else{
    if((kv.get(key)??'')===expected){kv.set(key,next);value=1}else value=0
   }
  }
  return Response.json({result:value})
 }
 const store=createInstagramLoginStore({env,fetchFn,now:useNow})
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
