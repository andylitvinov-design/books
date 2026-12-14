import {createHash,randomBytes} from 'node:crypto'
import {META_ACCOUNT_TARGETS,encryptMetaCredentials,decryptMetaCredentials} from './meta-instagram.mjs'
import {instagramLoginConfigurationStatus,instagramLoginPublicStatus,instagramLoginRefreshPlan,
  refreshInstagramLoginCredentials,InstagramLoginError} from './meta-instagram-login.mjs'

export const IG_CALLBACK='https://holistichouse.vercel.app/api/admin/growth-studio/instagram-login/callback'
export const IG_ORIGIN=new URL(IG_CALLBACK).origin
export const IG_ROUTE='/api/admin/growth-studio/instagram-login'
const PREFIX='holistic-house:growth-studio:instagram-login:v1:'
const MAX_TTL=61*24*3600
const STATE_TTL=600
const REFRESH_BACKOFF=15*60
const RECONNECT_MARKER='reauthorization_required'
const AUTH_FAILURES=new Set(['instagram_login_reauthorization_required','instagram_login_permissions_missing','instagram_login_identity_mismatch'])
const own=Object.hasOwn
const digest=x=>createHash('sha256').update(String(x)).digest('hex')
const failed=(code='instagram_login_storage_unavailable')=>{throw new InstagramLoginError(code)}
const targetValid=target=>typeof target==='string'&&own(META_ACCOUNT_TARGETS,target)
const nonceValid=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value)
const actorValid=actor=>typeof actor?.id==='string'&&actor.id.length>0&&
  typeof actor.claims?.session_id==='string'&&actor.claims.session_id.length>0
const ownerKey=actor=>digest(JSON.stringify([actor.id,actor.claims.session_id]))
export function growthInstagramLoginStatus(env=process.env){
 const {missingSettings}=instagramLoginConfigurationStatus(env)
 const add=key=>{if(!missingSettings.includes(key))missingSettings.push(key)}
 if(env.META_INSTAGRAM_REDIRECT_URI!==IG_CALLBACK)add('META_INSTAGRAM_REDIRECT_URI')
 if(typeof env.META_TOKEN_ENCRYPTION_KEY!=='string'||env.META_TOKEN_ENCRYPTION_KEY.trim().length<32)add('META_TOKEN_ENCRYPTION_KEY')
 try{
  const url=new URL(env.PRESCRIPTIONS_KV_REST_API_URL)
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.port)add('PRESCRIPTIONS_KV_REST_API_URL')
 }catch{add('PRESCRIPTIONS_KV_REST_API_URL')}
 if(!env.PRESCRIPTIONS_KV_REST_API_TOKEN)add('PRESCRIPTIONS_KV_REST_API_TOKEN')
 return {authorizationReady:!missingSettings.length,missingSettings}
}
function assertConfigured(env){if(!growthInstagramLoginStatus(env).authorizationReady)failed('instagram_login_not_configured')}
async function redis(args,env,fetchFn=fetch){
 const key=env.PRESCRIPTIONS_KV_REST_API_TOKEN
 try{
  const response=await fetchFn(env.PRESCRIPTIONS_KV_REST_API_URL,{method:'POST',
   headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(args),
   redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(5000)})
  if(response.ok){
   const json=await response.json()
   if(json&&!json.error&&own(json,'result'))return json.result
  }
 }catch{}
 return failed()
}
const consumeScript="local v=redis.call('GET',KEYS[1]); if not v or v~=ARGV[1] then return nil end; redis.call('DEL',KEYS[1]); return v"
const holdScript="if redis.call('GET',KEYS[1])~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1"
const replaceScript="local v=redis.call('GET',KEYS[1]); if (v or '')~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1"
export function createInstagramLoginStore({env=process.env,fetchFn=fetch,now=Date.now}={}){
 assertConfigured(env)
 const command=args=>redis(args,env,fetchFn)
 const secret=env.META_TOKEN_ENCRYPTION_KEY
 const credentialsKey=id=>PREFIX+'credentials:'+id
 const oauthKey=state=>PREFIX+'oauth:'+digest(state)
 const refreshKey=(target,raw)=>PREFIX+'refresh:'+target+':'+digest(raw)
 async function read(target){
  if(!targetValid(target))failed('instagram_login_invalid_target')
  const raw=await command(['GET',credentialsKey(target)])
  if(raw===null)return {raw:null,record:null}
  try{
   const record=decryptMetaCredentials(raw,{secret})
   if(record.provider!=='instagram_login'||record.targetId!==target||record.username!==META_ACCOUNT_TARGETS[target].handle)failed()
   return {raw,record}
  }catch{return failed()}
 }
 async function write(target,expected,record){
  if(!targetValid(target)||record?.provider!=='instagram_login'||record.targetId!==target||
    record.username!==META_ACCOUNT_TARGETS[target].handle||!Number.isSafeInteger(record.expiresAt))failed('instagram_login_invalid_target')
  const ttl=Math.ceil((record.expiresAt-now())/1000)
  if(ttl<1||ttl>MAX_TTL)failed('instagram_login_credential_invalid')
  const result=await command(['EVAL',replaceScript,1,credentialsKey(target),expected??'',
    encryptMetaCredentials(record,{secret}),ttl])
  if(result===0||result==='0')failed('instagram_login_configuration_changed')
  if(result!==1&&result!=='1')failed()
 }
 return {
  async start(target,actor){
   if(!targetValid(target)||!actorValid(actor))failed('instagram_login_invalid_target')
   const state=randomBytes(32).toString('base64url')
   const seal=encryptMetaCredentials({target,owner:ownerKey(actor),state},{secret})
   const result=await command(['SET',oauthKey(state),seal,'NX','EX',STATE_TTL])
   if(result!=='OK')failed()
   return {state,seal}
  },
  async consume(state,seal,actor){
   if(!nonceValid(state)||typeof seal!=='string'||seal.length>900||!actorValid(actor))failed('instagram_login_invalid_state')
   let pending
   try{pending=decryptMetaCredentials(seal,{secret})}catch{failed('instagram_login_invalid_state')}
   if(!targetValid(pending.target)||pending.state!==state||pending.owner!==ownerKey(actor))failed('instagram_login_invalid_state')
   if(await command(['EVAL',consumeScript,1,oauthKey(state),seal])!==seal)failed('instagram_login_invalid_state')
   return pending.target
  },
  async connect(target,record){
   const current=await read(target)
   if(current.record&&current.record.instagramAccountId!==record?.instagramAccountId)
    failed('instagram_login_identity_mismatch')
   await write(target,current.raw,record)
  },
  async status(target){
   const {record,raw}=await read(target)
   if(!record)return {provider:'instagram_login',targetId:target,connectionState:'not_connected'}
   const status=instagramLoginPublicStatus(record,now())
   if(status.refresh==='refresh_due'&&await command(['GET',refreshKey(target,raw)])===RECONNECT_MARKER)
    return {...status,refresh:RECONNECT_MARKER,connectionState:RECONNECT_MARKER}
   return status
  },
  async disconnect(target){
   if(!targetValid(target))failed('instagram_login_invalid_target')
   await command(['DEL',credentialsKey(target)])
  },
  async refreshOne({providerFetch=fetch}={}){
   for(const target of Object.keys(META_ACCOUNT_TARGETS)){
    const current=await read(target)
    if(!current.record||instagramLoginRefreshPlan(current.record,now())!=='refresh_due')continue
    // Existing scheduled invocations can overlap. One short TTL claim per
    // exact encrypted record avoids a second provider rotation in that window.
    const lock=refreshKey(target,current.raw)
    const claim=randomBytes(18).toString('base64url')
    if(await command(['SET',lock,claim,'NX','EX',240])!=='OK')continue
    let fresh
    try{
     fresh=await refreshInstagramLoginCredentials({record:current.record,environment:env,fetchFn:providerFetch,now:now()})
    }catch(error){
     const reconnect=error instanceof InstagramLoginError&&AUTH_FAILURES.has(error.code)
     const ttl=Math.max(1,Math.min(MAX_TTL,Math.ceil((current.record.expiresAt-now())/1000),reconnect?MAX_TTL:REFRESH_BACKOFF))
     // Mark only the claimed ciphertext. Reconnecting produces a new ciphertext
     // and therefore a new key. The hold cannot shadow another account.
     const result=await command(['EVAL',holdScript,1,lock,claim,reconnect?RECONNECT_MARKER:'backoff',ttl])
     if(result!==1&&result!=='1')failed()
     return {state:reconnect?RECONNECT_MARKER:'backoff'}
    }
    await write(target,current.raw,fresh)
    return {state:'refreshed'}
   }
   return {state:'no_refresh_due'}
  },
 }
}
