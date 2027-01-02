import {normalizeDotOAuthScopes} from './owner-dot-oauth.mjs';
// Server-only credential boundary. Never load a ChatGPT connector token.
// The grant must be read from a trusted, owner-approved provisioning record;
// neither Telegram nor a Dots email can supply it.
const SEND='https://www.googleapis.com/auth/gmail.send';
const TOKEN='https://oauth2.googleapis.com/token';
const EMAIL=/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const safe=(v,min=16,max=4096)=>typeof v==='string'&&v.length>=min&&v.length<=max&&!/\s/.test(v);
const exactScope=v=>typeof v==='string'&&v.trim()===SEND;
const grantScopesOk=v=>v===undefined||normalizeDotOAuthScopes(v)!==null;
const refreshScopeOk=(v,g)=>exactScope(v)||(g.providerScopes!==undefined&&normalizeDotOAuthScopes(v)?.providerScopes===g.providerScopes);
const sameEmail=(a,b)=>typeof a==='string'&&typeof b==='string'&&EMAIL.test(a)&&EMAIL.test(b)&&a.toLowerCase()===b.toLowerCase();
export function createOwnerDotGmailBinding({grant,ownerId,sender,recipient,secrets,enabled=false,fetcher=fetch}={}){
 if(enabled!==true||!uuid.test(ownerId||'')||grant?.ownerId!==ownerId||
    grant?.verifiedAccount!==true||grant?.ownerConsent!==true||grant?.revoked!==false||
    !sameEmail(grant.account,sender)||!sameEmail(grant.recipient,recipient)||sameEmail(sender,recipient)||
    !exactScope(grant.scope)||!grantScopesOk(grant.providerScopes)||!safe(secrets?.clientId)||!secrets.clientId.endsWith('.apps.googleusercontent.com')||
    grant.clientId!==secrets.clientId||!safe(secrets?.clientSecret)||!safe(secrets?.refreshToken))return null;
 let cached=null,flight=null;
 async function refresh(){
  try{
   const response=await fetcher(TOKEN,{method:'POST',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},
    body:new URLSearchParams({client_id:secrets.clientId,client_secret:secrets.clientSecret,
     refresh_token:secrets.refreshToken,grant_type:'refresh_token'}),
    signal:AbortSignal.timeout(8000)});
   if(!response?.ok)throw Error('DOT_GMAIL_REFRESH_DENIED');
   // Cap response size; do not log OAuth responses, error bodies or secrets.
   const raw=await response.text();
   if(typeof raw!=='string'||raw.length>16000)throw Error('DOT_GMAIL_REFRESH_DENIED');
   const data=JSON.parse(raw);
   if(!safe(data.access_token)||typeof data.token_type!=='string'||data.token_type.toLowerCase()!=='bearer'||
      !Number.isSafeInteger(data.expires_in)||data.expires_in<120||data.expires_in>86400||
      (data.scope!==undefined&&!refreshScopeOk(data.scope,grant)))throw Error('DOT_GMAIL_REFRESH_DENIED');
   // Omitted scope is allowed only because this refresh token's original
   // authenticated grant was independently checked for the exact send scope.
   cached={token:data.access_token,expiresAt:Date.now()+data.expires_in*1000};
   return cached.token;
  }catch{cached=null;throw Error('DOT_GMAIL_REFRESH_DENIED');}
 }
 return Object.freeze({enabled:true,senderVerified:true,scope:SEND,sender:sender.toLowerCase(),recipient:recipient.toLowerCase(),
  getAccessToken:async()=>{
   if(cached&&cached.expiresAt>Date.now()+60000)return cached.token;
   if(!flight)flight=refresh().finally(()=>{flight=null;});
   return flight;
  }});
}
