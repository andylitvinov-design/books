import 'server-only'
import {NextResponse} from 'next/server.js'
import {randomBytes} from 'node:crypto'
import {getAppConfig,requestOrigin} from './config.js'
import {createRequestAuth} from './session.js'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {seal,openSealed} from './crypto.js'
import {consumeRate} from './database.js'
import {inspectUnbilledGoogleKeyProject} from '../coaching/google-unbilled-project.mjs'
import {validGeminiCoachApiKey} from '../coaching/gemini-coach-text.mjs'
import {GEMINI_FREE_LIVE_MODEL} from '../coaching/gemini-live-free.mjs'
import {scopes,nativeGoogleTokenExpiry,nativeGoogleGrantValid,challengeMatches,nativeGoogleProofView,probeNativeGeminiKey,nativeGoogleRenewableConfig,createNativeGoogleRenewableReader} from '../coaching/gemini-native-owner-oauth.mjs'

const origin='https://holistichouse.vercel.app'
const callbackPath='/api/app/auth/callback'
const relayPath='/api/app/my-coach/live-relay'
const stateName='hh_native_google_cloud_state'
const grantName='hh_native_google_cloud_grant'
const headers={'cache-control':'no-store','referrer-policy':'no-referrer'}
const cookie=(path,maxAge)=>({httpOnly:true,secure:true,sameSite:'lax',path,maxAge})
const context=(actor,field)=>({accountId:actor.id,recordId:actor.id,field})
const projectId=env=>env.HH_MY_COACH_NATIVE_GOOGLE_PROJECT_ID
export function nativeGoogleOAuthAvailable(env=process.env){
 return env.HH_MY_COACH_NATIVE_GOOGLE_OAUTH_ENABLED==='true'&&/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId(env)||'')
}
function result(request,reason){
 const page=nativeGoogleProofView(reason,request.headers.get('accept-language')||'en')
 if(!page.ok&&!page.start&&page.reason!=='key_metadata_ok')console.warn('HH_NATIVE_GOOGLE_PROOF',page.reason)
 return new NextResponse(page.html,{status:page.status,headers:{...headers,'content-type':'text/html; charset=utf-8','content-disposition':'inline','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}})
}
function clearState(response){response.cookies.set(stateName,'',cookie(callbackPath,0));return response}
export function nativeGoogleOAuthReader(request,config,actor,env=process.env){
 if(!nativeGoogleOAuthAvailable(env)||!practitionerEmailAllowed(actor))return null
 const renewable=nativeGoogleRenewableConfig(env.HH_MY_COACH_NATIVE_GOOGLE_READER_OAUTH_JSON,projectId(env))
 if(renewable){
  return {env:{...env,HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:renewable.projectId,
   HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER:renewable.projectNumber},
   reader:createNativeGoogleRenewableReader(renewable)}
 }
 // Legacy temporary, explicitly initiated owner authorization is not a durable grant.
 try{
  const grant=openSealed(request.cookies.get(grantName)?.value,context(actor,'native_google_cloud_grant'),config)
  if(!nativeGoogleGrantValid(grant,actor,projectId(env)))return null
  return {env:{...env,HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:grant.projectId,
   HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER:grant.projectNumber},
   reader:async({signal})=>{if(signal?.aborted||!nativeGoogleGrantValid(grant,actor,projectId(env)))throw Error('MINI_FREE_PROJECT_UNVERIFIED');return grant.accessToken}}
 }catch{return null}
}
export async function startNativeGoogleOAuth(request){
 let auth,stage='origin_denied'
 try{
  const config=getAppConfig()
  if(requestOrigin(request,config)!==origin)return result(request,'origin_denied')
  const checks=new URL(request.url).searchParams.getAll('check'),keyCheck=checks.length===1&&checks[0]==='key'
  if(!keyCheck&&!nativeGoogleOAuthAvailable())return result(request,'disabled')
  // External links show a same-origin continuation before any provider request.
  if(!['same-origin','none'].includes(request.headers.get('sec-fetch-site')||'none'))return result(request,keyCheck?'start_key_check':'start_from_site')
  stage='owner_required'
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(!practitionerEmailAllowed(actor))return auth.apply(result(request,'owner_required'))
  if(keyCheck){
   stage='key_metadata_unavailable'
   await consumeRate(config,{op:'native-gemini-key-metadata',actor:actor.id},6,3600)
   const key=process.env.HH_GEMINI_FREE_API_KEY
   if(!validGeminiCoachApiKey(key)||key===process.env.HH_GEMINI_PAID_API_KEY||key===process.env.HH_GEMINI_API_KEY)return auth.apply(result(request,'key_configuration'))
   const reason=await probeNativeGeminiKey({apiKey:key,model:GEMINI_FREE_LIVE_MODEL,signal:AbortSignal.timeout(7000)})
   return auth.apply(result(request,reason))
  }
  stage='oauth_start'
  await consumeRate(config,{op:'native-google-read-authorization',actor:actor.id},6,3600)
  const nonce=randomBytes(32).toString('base64url')
  const state=seal({nonce,owner:actor.id,session:actor.claims.session_id,time:Date.now()},context(actor,'native_google_cloud_state'),config)
  const {data,error}=await auth.client.auth.signInWithOAuth({provider:'google',options:{
   scopes:'openid email profile '+scopes.join(' '),
   redirectTo:origin+callbackPath+'?nativeGoogleProof='+nonce,
   queryParams:{access_type:'online',include_granted_scopes:'false'},skipBrowserRedirect:true}})
  if(error||!data?.url||new URL(data.url).origin!==config.supabaseUrl)return auth.apply(result(request,'oauth_start'))
  const response=auth.apply(NextResponse.redirect(data.url,{status:303,headers}))
  response.cookies.set(stateName,state,cookie(callbackPath,600))
  return response
 }catch{return auth?auth.apply(result(request,stage)):result(request,stage)}
}
export async function completeNativeGoogleOAuth(request,config,auth){
 let stage='origin_denied'
 const fail=reason=>clearState(auth.apply(result(request,reason)))
 try{
  if(requestOrigin(request,config)!==origin)return fail('origin_denied')
  if(!nativeGoogleOAuthAvailable())return fail('disabled')
  stage='owner_required'
  const previous=await auth.verified()
  if(!practitionerEmailAllowed(previous))return fail('owner_required')
  const url=new URL(request.url),nonce=url.searchParams.get('nativeGoogleProof'),code=url.searchParams.get('code')
  stage='state_invalid'
  const state=openSealed(request.cookies.get(stateName)?.value,context(previous,'native_google_cloud_state'),config)
  if(!challengeMatches(state,nonce,previous)||url.searchParams.getAll('nativeGoogleProof').length!==1)return fail('state_invalid')
  if(url.searchParams.has('error')||!code||code.length>4096)return fail('oauth_cancelled')
  stage='exchange_failed'
  const flowId=url.searchParams.get('sb_flow_id')
  const {data,error}=await auth.client.auth.exchangeCodeForSession(code,flowId===null?undefined:{flowId})
  if(error)return fail('exchange_failed')
  stage='owner_changed'
  const actor=await auth.verified()
  if(actor.id!==previous.id||!practitionerEmailAllowed(actor)){
   await auth.client.auth.signOut({scope:'local'})
   return auth.clear(fail('owner_changed'))
  }
  const token=data?.session?.provider_token
  if(typeof token!=='string'||token.length<20||token.length>1500||/\s/.test(token))return fail('provider_token_missing')
  stage='token_info_failed'
  const info=await fetch('https://oauth2.googleapis.com/tokeninfo',{method:'POST',headers:{Authorization:'Bearer '+token,'content-type':'application/x-www-form-urlencoded'},body:'',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!info.ok)return fail('token_info_failed')
  const expiresAt=nativeGoogleTokenExpiry(await info.json())
  if(!expiresAt)return fail('scope_invalid')
  const key=process.env.HH_GEMINI_FREE_API_KEY
  if(!validGeminiCoachApiKey(key)||key===process.env.HH_GEMINI_PAID_API_KEY||key===process.env.HH_GEMINI_API_KEY)return fail('key_configuration')
  stage='verification_failed'
  const proof=await inspectUnbilledGoogleKeyProject({apiKey:key,projectId:projectId(process.env),getAccessToken:async()=>token,signal:AbortSignal.timeout(10000)})
  if(!proof.number)return fail(proof.reason)
  stage='grant_invalid'
  const grant={accessToken:token,expiresAt,owner:actor.id,session:actor.claims.session_id,projectId:projectId(process.env),projectNumber:proof.number}
  if(!nativeGoogleGrantValid(grant,actor,projectId(process.env)))return fail('grant_invalid')
  const encrypted=seal(grant,context(actor,'native_google_cloud_grant'),config)
  if(encrypted.length>3500)return fail('grant_invalid')
  const out=clearState(auth.apply(result(request,'verified')))
  out.cookies.set(grantName,encrypted,cookie(relayPath,Math.floor((expiresAt-Date.now())/1000)))
  return out
 }catch{return fail(stage)}
}
