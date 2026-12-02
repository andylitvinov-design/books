import 'server-only'
import {NextResponse} from 'next/server.js'
import {randomBytes} from 'node:crypto'
import {getAppConfig} from './config.js'
import {createRequestAuth} from './session.js'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {seal,openSealed} from './crypto.js'
import {consumeRate} from './database.js'
import {discoverUnbilledGoogleKeyProject} from '../coaching/google-unbilled-project.mjs'
import {validGeminiCoachApiKey} from '../coaching/gemini-coach-text.mjs'
import {scopes,nativeGoogleTokenExpiry,nativeGoogleGrantValid,challengeMatches,nativeGoogleRenewableConfig,createNativeGoogleRenewableReader} from '../coaching/gemini-native-owner-oauth.mjs'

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
const result=ok=>new NextResponse(ok?'Google Free project verified. Return to My Coach and reload. Read-only authorization is temporary.':'Google Free project verification did not succeed. No Gemini connection was opened.',{status:ok?200:403,headers:{...headers,'content-type':'text/plain; charset=utf-8'}})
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
 try{
  const config=getAppConfig(),auth=createRequestAuth(request,config),actor=await auth.verified()
  if(!nativeGoogleOAuthAvailable()||!practitionerEmailAllowed(actor)||new URL(request.url).origin!==origin||
   !['same-origin','none'].includes(request.headers.get('sec-fetch-site')||'none'))return result(false)
  await consumeRate(config,{op:'native-google-read-authorization',actor:actor.id},6,3600)
  const nonce=randomBytes(32).toString('base64url')
  const state=seal({nonce,owner:actor.id,session:actor.claims.session_id,time:Date.now()},context(actor,'native_google_cloud_state'),config)
  const {data,error}=await auth.client.auth.signInWithOAuth({provider:'google',options:{
   scopes:'openid email profile '+scopes.join(' '),
   redirectTo:origin+callbackPath+'?nativeGoogleProof='+nonce,
   queryParams:{access_type:'online',include_granted_scopes:'false'},skipBrowserRedirect:true}})
  if(error||!data?.url||new URL(data.url).origin!==config.supabaseUrl)return result(false)
  const response=auth.apply(NextResponse.redirect(data.url,{status:303,headers}))
  response.cookies.set(stateName,state,cookie(callbackPath,600))
  return response
 }catch{return result(false)}
}
export async function completeNativeGoogleOAuth(request,config,auth){
 try{
  if(!nativeGoogleOAuthAvailable()||new URL(request.url).origin!==origin)return clearState(result(false))
  const previous=await auth.verified()
  if(!practitionerEmailAllowed(previous))return clearState(result(false))
  const url=new URL(request.url),nonce=url.searchParams.get('nativeGoogleProof'),code=url.searchParams.get('code')
  const state=openSealed(request.cookies.get(stateName)?.value,context(previous,'native_google_cloud_state'),config)
  if(!challengeMatches(state,nonce,previous)||url.searchParams.getAll('nativeGoogleProof').length!==1||url.searchParams.has('error')||!code||code.length>4096)return clearState(result(false))
  const flowId=url.searchParams.get('sb_flow_id')
  const {data,error}=await auth.client.auth.exchangeCodeForSession(code,flowId===null?undefined:{flowId})
  if(error)return clearState(auth.apply(result(false)))
  const actor=await auth.verified()
  if(actor.id!==previous.id||!practitionerEmailAllowed(actor)){
   await auth.client.auth.signOut({scope:'local'})
   return auth.clear(clearState(auth.apply(result(false))))
  }
  const token=data?.session?.provider_token
  const fail=()=>clearState(auth.apply(result(false)))
  if(typeof token!=='string'||token.length<20||token.length>1500||/\s/.test(token))return fail()
  // Never retain a Google refresh token or request offline scope; inspect the access grant through Google's fixed endpoint.
  const info=await fetch('https://oauth2.googleapis.com/tokeninfo',{method:'POST',headers:{Authorization:'Bearer '+token,'content-type':'application/x-www-form-urlencoded'},body:'',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!info.ok)return fail()
  const expiresAt=nativeGoogleTokenExpiry(await info.json())
  const key=process.env.HH_GEMINI_FREE_API_KEY
  if(!expiresAt||!validGeminiCoachApiKey(key)||key===process.env.HH_GEMINI_PAID_API_KEY||key===process.env.HH_GEMINI_API_KEY)return fail()
  const number=await discoverUnbilledGoogleKeyProject({apiKey:key,projectId:projectId(process.env),getAccessToken:async()=>token,signal:AbortSignal.timeout(10000)})
  if(!number)return fail()
  const grant={accessToken:token,expiresAt,owner:actor.id,session:actor.claims.session_id,projectId:projectId(process.env),projectNumber:number}
  if(!nativeGoogleGrantValid(grant,actor,projectId(process.env)))return fail()
  const encrypted=seal(grant,context(actor,'native_google_cloud_grant'),config)
  if(encrypted.length>3500)return fail()
  const out=clearState(auth.apply(result(true)))
  out.cookies.set(grantName,encrypted,cookie(relayPath,Math.floor((expiresAt-Date.now())/1000)))
  return out
 }catch{return clearState(auth.apply(result(false)))}
}
