import {META_ACCOUNT_TARGETS} from './meta-instagram.mjs'
import {carmenInstagramAccountMatches,PINNED_INSTAGRAM_TARGETS,pinnedInstagramReady} from './carmen-instagram-campaign.mjs'
const origin='https://holistichouse.vercel.app'
export const UNIFIED_CALLBACK=origin+'/api/admin/growth-studio/instagram-unified/callback'
export const UNIFIED_ROUTE='/api/admin/growth-studio/instagram-unified'
export const UNIFIED_ORIGIN=origin
export const UNIFIED_PROVIDER='instagram_unified'
// Carmen is authorized for Unified Login only, never for the legacy Page adapter.
export const UNIFIED_ACCOUNT_TARGETS=Object.freeze({...META_ACCOUNT_TARGETS,...PINNED_INSTAGRAM_TARGETS})
const statePattern=/^[A-Za-z0-9_-]{43}$/
const idPattern=/^\d{5,30}$/
const graph='https://graph.facebook.com/v27.0/'
const maxTokenSeconds=61*24*3600
export function validUnifiedState(value) {return typeof value==='string'&&statePattern.test(value)}
export function validUnifiedId(value) {return typeof value==='string'&&idPattern.test(value)}
export class InstagramUnifiedError extends Error {
 constructor(code='instagram_unified_unavailable'){super(code);this.code=code}
}
const fail=code=>{throw new InstagramUnifiedError(code)}
const requiredScopes=['instagram_basic','instagram_content_publish','instagram_manage_insights','instagram_manage_messages']
const expectedScopes=new Set([...requiredScopes,'public_profile'])
export function unifiedConfiguration(env=process.env){
 const {META_UNIFIED_APP_ID:appId,META_UNIFIED_APP_SECRET:appSecret,META_UNIFIED_CONFIG_ID:configId,
   META_UNIFIED_BUSINESS_ID:businessId,META_UNIFIED_REDIRECT_URI:redirect}=env
 if(env.HH_GROWTH_INSTAGRAM_UNIFIED_ENABLED!=='true'||![appId,configId,businessId].every(validUnifiedId)||
   typeof appSecret!=='string'||!/^[a-z0-9]{24,128}$/i.test(appSecret)||redirect!==UNIFIED_CALLBACK)
  fail('instagram_unified_not_configured')
 return {appId,appSecret,configId,businessId,redirect}
}
export function buildUnifiedAuthorizationUrl(state,env=process.env){
 if(!validUnifiedState(state))fail('instagram_unified_invalid_state')
 const {appId,configId,redirect}=unifiedConfiguration(env)
 const url=new URL('https://www.facebook.com/dialog/oauth')
 url.search=new URLSearchParams({client_id:appId,config_id:configId,display:'popup',override_default_response_type:'true',
  redirect_uri:redirect,response_type:'code',state,prompt:'login'}).toString()
 return url.toString()
}
// All routes are static Graph paths. Never follow paging.next or a redirect,
// and never return Meta error bodies (which can include sensitive request context).
async function readGraph(f,path,query,bearer){
 const url=new URL(path,graph)
 url.search=new URLSearchParams(query).toString()
 try{
  const result=await f(url,{headers:{Accept:'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})},
    redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)})
  if(!result.ok)fail()
  const data=await result.json()
  if(!data||typeof data!=='object'||data.error)fail()
  return data
 }catch{fail()}
}
const boundedToken=t=>typeof t==='string'&&t.length>=15&&t.length<=8192&&!/\s/.test(t)
export async function exchangeUnifiedCode({code,targetId,expectedUsername,env=process.env,fetchFn=fetch,now=Date.now()}){
 if(typeof code!=='string'||code.length<4||code.length>4096||/\s/.test(code)||
    !Object.hasOwn(UNIFIED_ACCOUNT_TARGETS,targetId)||UNIFIED_ACCOUNT_TARGETS[targetId].handle!==expectedUsername)
  fail('instagram_unified_invalid_target')
 if(!pinnedInstagramReady(targetId,env))fail('instagram_unified_account_not_verified')
 const {appId,appSecret,businessId,configId,redirect}=unifiedConfiguration(env)
 const params={client_id:appId,client_secret:appSecret,code,redirect_uri:redirect}
 const issued=await readGraph(fetchFn,'oauth/access_token',params)
 const token=issued.access_token
 if(!boundedToken(token))fail()
 const {data:claims}=await readGraph(fetchFn,'debug_token',{input_token:token},appId+'|'+appSecret)
 if(!claims?.is_valid||claims.app_id!==appId||!Array.isArray(claims.scopes)||
    !requiredScopes.every(scope=>claims.scopes.includes(scope))||claims.scopes.some(scope=>!expectedScopes.has(scope)))
  fail('instagram_unified_permissions_mismatch')
 const expiry=claims.expires_at
 const expiresAt=expiry*1000
 if(!Number.isSafeInteger(expiry)||expiresAt<=now||expiresAt>now+maxTokenSeconds*1000)
  fail('instagram_unified_invalid_expiry')
 const profile=await readGraph(fetchFn,'me',{fields:'client_business_id'},token)
 if(profile.client_business_id!==businessId)fail('instagram_unified_business_mismatch')
 const seen=new Set(), accounts=new Map()
 let after
 for(let i=0;i<10;i++){
  const page=await readGraph(fetchFn,'me/assigned_instagram_accounts',{fields:'id,username',limit:'25',...(after?{after}:{})},token)
  if(!Array.isArray(page.data)||page.data.length>25)fail()
  for(const account of page.data){
   if(!validUnifiedId(account?.id)||typeof account.username!=='string'||!/^[a-z0-9._]{1,30}$/i.test(account.username))fail()
   const username=account.username.toLowerCase()
   if(accounts.has(account.id)&&accounts.get(account.id)!==username)fail()
   accounts.set(account.id,username)
  }
  if(!page.paging?.next){
   const matches=[...accounts].filter(([,name])=>name===expectedUsername)
   if(matches.length!==1||!carmenInstagramAccountMatches(targetId,matches[0][0],env))fail('instagram_unified_identity_mismatch')
   return {provider:UNIFIED_PROVIDER,targetId,username:expectedUsername,instagramAccountId:matches[0][0],businessId,
     configId,accessToken:token,expiresAt}
  }
  after=page.paging?.cursors?.after
  if(typeof after!=='string'||!/^[A-Za-z0-9._=+/-]{1,1024}$/.test(after)||seen.has(after))fail()
  seen.add(after)
 }
 return fail()
}
