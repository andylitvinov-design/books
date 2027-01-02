import {DOT_CALLBACK} from './owner-dot-oauth-navigation.mjs';
// Owner-only Google OAuth bootstrap. Server adapters must obtain actor from
// requireAdminActor, never request JSON; consumeChallenge must commit before I/O.
import {createHash,randomBytes,randomUUID} from 'node:crypto';
const SEND='https://www.googleapis.com/auth/gmail.send';
const EMAIL='https://www.googleapis.com/auth/userinfo.email';
const AUTH='https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN='https://oauth2.googleapis.com/token';
const USERINFO='https://openidconnect.googleapis.com/v1/userinfo';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const HEX=/^[a-f0-9]{64}$/;
const OPAQUE=/^[A-Za-z0-9_-]{43}$/;
const safe=(v,min=1,max=4096)=>typeof v==='string'&&v.length>=min&&v.length<=max&&!/\s/.test(v);
const hash=v=>createHash('sha256').update(v).digest('hex');
const email=v=>typeof v==='string'&&/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v)?v.toLowerCase():null;
const fail=reason=>({status:reason});
function validConfig(c){
 return c?.enabled===true&&UUID.test(c.practitionerId||'')&&email(c.sender)&&email(c.recipient)&&
  email(c.sender)!==email(c.recipient)&&safe(c.clientId,16)&&c.clientId.endsWith('.apps.googleusercontent.com')&&
  safe(c.clientSecret,16)&&c.redirectUri===DOT_CALLBACK;
}
export function dotOAuthOwnerMatches(sender,actor){
 const configured=email(sender);
 return Boolean(configured&&UUID.test(actor?.id||'')&&actor?.ownerVerified===true&&
  UUID.test(actor.sessionId||'')&&email(actor.email)===configured);
}
function owner(c,a){return validConfig(c)&&dotOAuthOwnerMatches(c.sender,a);}
export function normalizeDotOAuthScopes(scope){
 if(typeof scope!=='string')return null;
 const s=new Set(scope.trim().split(/\s+/).map(v=>v==='email'?EMAIL:v));
 if(s.size!==3||!s.has(SEND)||!s.has('openid')||!s.has(EMAIL))return null;
 return {scope:SEND,providerScopes:[SEND,'openid',EMAIL].sort().join(' ')};
}
export async function beginDotOAuth({config,actor,consent,store,now=Date.now()}={}){
 if(!owner(config,actor)||consent!==true)return fail('OWNER_CONSENT_REQUIRED');
 const state=randomBytes(32).toString('base64url'),verifier=randomBytes(32).toString('base64url'),epoch=randomUUID();
 const challenge={epoch,stateHash:hash(state),actorId:actor.id,sessionHash:hash(actor.sessionId),practitionerId:config.practitionerId,
  expiresAt:now+10*60*1000,verifier,clientId:config.clientId,redirectUri:config.redirectUri,sender:email(config.sender),recipient:email(config.recipient)};
 if(await store.saveChallenge(challenge)!==true)return fail('SETUP_NOT_SAVED');
 const url=new URL(AUTH);
 url.search=new URLSearchParams({client_id:config.clientId,redirect_uri:config.redirectUri,
  response_type:'code',scope:'openid email '+SEND,state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),
  code_challenge_method:'S256',access_type:'offline',prompt:'consent select_account',include_granted_scopes:'false',login_hint:email(config.sender)});
 return {status:'CONSENT_REQUIRED',authorizationUrl:url.toString()};
}
async function json(response){
 if(!response?.ok)throw Error('PROVIDER_DENIED');
 const raw=await response.text();
 if(typeof raw!=='string'||raw.length>16000)throw Error('PROVIDER_DENIED');
 return JSON.parse(raw);
}
export async function finishDotOAuth({config,actor,callback,store,fetcher=fetch,now=Date.now()}={}){
 if(!owner(config,actor)||!OPAQUE.test(callback?.state||''))return fail('CALLBACK_DENIED');
 // Consume once and commit even when Google refused consent or exchange fails.
 // The persistence adapter must match actor, hash, expiry and current epoch.
 let c;
 try{c=await store.consumeChallenge({practitionerId:config.practitionerId,actorId:actor.id,sessionHash:hash(actor.sessionId),stateHash:hash(callback.state),now});}
 catch{return fail('CALLBACK_UNCONFIRMED')}
 if(!c||!UUID.test(c.epoch||'')||c.actorId!==actor.id||c.sessionHash!==hash(actor.sessionId)||c.practitionerId!==config.practitionerId||
    !HEX.test(c.stateHash||'')||c.stateHash!==hash(callback.state)||!OPAQUE.test(c.verifier||'')||c.expiresAt<=now||
    c.clientId!==config.clientId||c.redirectUri!==config.redirectUri||c.sender!==email(config.sender)||c.recipient!==email(config.recipient))
  return fail('CALLBACK_DENIED');
 if(callback.error||!safe(callback.code,1,2048))return fail('CONSENT_NOT_GRANTED');
 try{
  const data=await json(await fetcher(TOKEN,{method:'POST',redirect:'error',cache:'no-store',
   headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},
   body:new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,
    code:callback.code,code_verifier:c.verifier,redirect_uri:config.redirectUri,grant_type:'authorization_code'}),
   signal:AbortSignal.timeout(10000)}));
  const scopes=normalizeDotOAuthScopes(data.scope);
  if(!scopes||!safe(data.access_token,16)||!safe(data.refresh_token,16)||
     String(data.token_type).toLowerCase()!=='bearer')return fail('GRANT_SCOPE_OR_OFFLINE_DENIED');
  // HTTPS Google UserInfo using just-issued token. Do not trust login_hint,
  // callback email, an unverified decoded JWT or the app client's claims.
  const identity=await json(await fetcher(USERINFO,{method:'GET',redirect:'error',cache:'no-store',
   headers:{Authorization:'Bearer '+data.access_token,Accept:'application/json'},signal:AbortSignal.timeout(8000)}));
  if(identity.email_verified!==true||email(identity.email)!==email(config.sender)||!safe(identity.sub,1,128))return fail('ACCOUNT_MISMATCH');
  const grant={ownerId:config.practitionerId,verifiedAccount:true,ownerConsent:true,revoked:false,account:email(config.sender),
   recipient:email(config.recipient),clientId:config.clientId,...scopes};
  // Persist refresh only, with field-specific AEAD in server store; do not return
  // identity/sub, token, code, grant contents, or Google response to browser.
  if(await store.saveGrant({practitionerId:config.practitionerId,epoch:c.epoch,grant,refreshToken:data.refresh_token})!==true)
   return fail('GRANT_NOT_SAVED');
  return {status:'GMAIL_CONNECTED'};
 }catch{return fail('OAUTH_PROVIDER_OR_STORE_UNAVAILABLE')}
}
