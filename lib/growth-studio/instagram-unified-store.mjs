import {createHash,randomBytes} from 'node:crypto'
import {carmenInstagramAccountMatches,pinnedInstagramReady} from './carmen-instagram-campaign.mjs'
import {encryptMetaCredentials,decryptMetaCredentials} from './meta-instagram.mjs'
import {UNIFIED_ACCOUNT_TARGETS,unifiedConfiguration,validUnifiedState,validUnifiedId,UNIFIED_PROVIDER,InstagramUnifiedError} from './meta-instagram-unified.mjs'

const prefix='holistic-house:growth-studio:instagram-unified:v1:'
const digest=x=>createHash('sha256').update(x).digest('hex')
const fail=(code='instagram_unified_storage_unavailable')=>{throw new InstagramUnifiedError(code)}
const target=x=>typeof x==='string'&&Object.hasOwn(UNIFIED_ACCOUNT_TARGETS,x)
const actorId=x=>typeof x?.id==='string'&&x.id&&typeof x.claims?.session_id==='string'&&x.claims.session_id?
 digest(JSON.stringify([x.id,x.claims.session_id])):null
const consume="if redis.call('GET',KEYS[1])~=ARGV[1] then return 0 end; redis.call('DEL',KEYS[1]); return 1"
const replace="local v=redis.call('GET',KEYS[1]); if (v or '')~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1"
function redisSettings(env){
 try{
  const url=new URL(env.PRESCRIPTIONS_KV_REST_API_URL)
  if(url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&!url.port&&
     typeof env.PRESCRIPTIONS_KV_REST_API_TOKEN==='string'&&env.PRESCRIPTIONS_KV_REST_API_TOKEN&&
     typeof env.META_TOKEN_ENCRYPTION_KEY==='string'&&env.META_TOKEN_ENCRYPTION_KEY.trim().length>=32)
   return url
 }catch{}
 return fail()
}
export function unifiedReady(env=process.env){
 try{unifiedConfiguration(env);redisSettings(env);return true}catch{return false}
}
export function createUnifiedStore({env=process.env,fetchFn=fetch,now=Date.now}={}){
 const config=unifiedConfiguration(env), url=redisSettings(env), secret=env.META_TOKEN_ENCRYPTION_KEY
 const stateKey=s=>prefix+'oauth:'+digest(s)
 const connectionKey=t=>prefix+'credentials:'+t
 const seal=value=>encryptMetaCredentials(value,{secret})
 const unseal=value=>decryptMetaCredentials(value,{secret})
 async function command(args){
  try{
   const r=await fetchFn(url,{method:'POST',headers:{Authorization:'Bearer '+env.PRESCRIPTIONS_KV_REST_API_TOKEN,
    'Content-Type':'application/json'},body:JSON.stringify(args),redirect:'error',cache:'no-store',
    credentials:'omit',signal:AbortSignal.timeout(5000)})
   if(!r.ok)fail()
   const j=await r.json()
   if(j&&!j.error&&Object.hasOwn(j,'result'))return j.result
  }catch{}
  return fail()
 }
 function assertRecord(row,t){
  if(row?.provider!==UNIFIED_PROVIDER||row.targetId!==t||row.username!==UNIFIED_ACCOUNT_TARGETS[t].handle||
    row.businessId!==config.businessId||row.configId!==config.configId||!validUnifiedId(row.instagramAccountId)||!carmenInstagramAccountMatches(t,row.instagramAccountId,env)||
    typeof row.accessToken!=='string'||!row.accessToken||!Number.isSafeInteger(row.expiresAt))fail('instagram_unified_identity_mismatch')
 }
 async function read(t){
  if(!target(t))fail('instagram_unified_invalid_target')
  const raw=await command(['GET',connectionKey(t)])
  if(raw===null)return {raw,record:null}
  try{const record=unseal(raw);assertRecord(record,t);return {raw,record}}catch{return fail()}
 }
 return {
  async start(t,actor){
   const owner=actorId(actor)
   if(!target(t)||!owner)fail('instagram_unified_invalid_target')
   if(!pinnedInstagramReady(t,env))fail('instagram_unified_account_not_verified')
   const state=randomBytes(32).toString('base64url')
   const sealed=seal({provider:UNIFIED_PROVIDER,t,owner,state,configId:config.configId})
   if(await command(['SET',stateKey(state),sealed,'NX','EX',600])!=='OK')fail()
   return {state,sealed}
  },
  async consume(state,sealed,actor){
   if(!validUnifiedState(state)||typeof sealed!=='string'||sealed.length>1200||!actorId(actor))fail('instagram_unified_invalid_state')
   let payload
   try{payload=unseal(sealed)}catch{fail('instagram_unified_invalid_state')}
   if(payload?.provider!==UNIFIED_PROVIDER||payload.owner!==actorId(actor)||payload.state!==state||
      payload.configId!==config.configId||!target(payload.t))fail('instagram_unified_invalid_state')
   if(await command(['EVAL',consume,1,stateKey(state),sealed])!==1)fail('instagram_unified_invalid_state')
   return payload.t
  },
  async connect(t,record){
   const prior=await read(t)
   assertRecord(record,t)
   if(prior.record&&prior.record.instagramAccountId!==record.instagramAccountId)fail('instagram_unified_identity_mismatch')
   const ttl=Math.ceil((record.expiresAt-now())/1000)
   if(ttl<=0||ttl>61*24*3600)fail('instagram_unified_invalid_expiry')
   if(await command(['EVAL',replace,1,connectionKey(t),prior.raw??'',seal(record),ttl])!==1)fail('instagram_unified_storage_conflict')
  },
  async disconnect(t){
   if(!target(t))fail('instagram_unified_invalid_target')
   await command(['DEL',connectionKey(t)])
  },
  async status(t){
   if(target(t)&&!pinnedInstagramReady(t,env))return {targetId:t,expiresAt:null}
   const {record}=await read(t)
   return record?.expiresAt>now()?{targetId:t,expiresAt:new Date(record.expiresAt).toISOString()}: {targetId:t,expiresAt:null}
  },
 }
}
