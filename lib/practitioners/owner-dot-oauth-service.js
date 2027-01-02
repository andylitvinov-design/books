import 'server-only';
import {getAppConfig} from '../app/config.js';
import {transaction} from '../app/database.js';
import {seal,openSealed} from '../app/crypto.js';
import {PRACTITIONER_ID} from '../../data/app-services.js';
import {ownerDotOAuthStore} from './owner-dot-oauth-store.mjs';
import {DOT_PATH,DOT_CALLBACK} from './owner-dot-oauth-navigation.mjs';
export {DOT_ORIGIN} from './owner-dot-oauth-navigation.mjs';
export const DOT_COOKIE='hh_dots_google_oauth';
export const DOT_COOKIE_OPTIONS={httpOnly:true,secure:true,sameSite:'lax',path:DOT_PATH,maxAge:600};
export const DOT_HEADERS={'cache-control':'no-store','referrer-policy':'no-referrer'};
const context={accountId:PRACTITIONER_ID,recordId:PRACTITIONER_ID,field:'owner_dots_oauth_browser'};
export function dotOAuthService(env=process.env){
 const dbConfig=getAppConfig();
 const config={enabled:env.VERCEL_ENV==='production'&&env.HH_DOTS_GMAIL_SETUP_ENABLED==='true',
  practitionerId:PRACTITIONER_ID,sender:env.HH_DOTS_GMAIL_SENDER,recipient:env.HH_DOTS_GMAIL_RECIPIENT,
  clientId:env.HH_DOTS_GOOGLE_CLIENT_ID,clientSecret:env.HH_DOTS_GOOGLE_CLIENT_SECRET,
  redirectUri:DOT_CALLBACK};
 const encrypt=(v,c)=>seal(v,c,dbConfig),decrypt=(v,c)=>openSealed(v,c,dbConfig);
 const store=ownerDotOAuthStore({tx:fn=>transaction(dbConfig,null,fn,{server:true}),seal:encrypt,openSealed:decrypt,practitionerId:PRACTITIONER_ID});
 return {config,store,sealBrowser:v=>encrypt(v,context),openBrowser:v=>decrypt(v,context)};
}
export const normalizedDotActor=actor=>actor?{id:actor.id,email:actor.email,sessionId:actor.claims?.session_id,ownerVerified:true}:null;

// Called only by authorized existing delivery invocation; setup switch and
// delivery switch are separate. No secret appears in UI or caller-visible JSON.
export async function resolveOwnerDotGmailBinding(env=process.env,fetcher=fetch){
 if(env.VERCEL_ENV!=='production'||env.HH_DOTS_GMAIL_DELIVERY_ENABLED!=='true')return null;
 const svc=dotOAuthService(env),stored=await svc.store.loadGrant();
 if(!stored)return null;
 const {createOwnerDotGmailBinding}=await import('./owner-dot-gmail-binding.mjs');
 return createOwnerDotGmailBinding({grant:stored.grant,ownerId:PRACTITIONER_ID,
  sender:svc.config.sender,recipient:svc.config.recipient,
  secrets:{clientId:svc.config.clientId,clientSecret:svc.config.clientSecret,refreshToken:stored.refreshToken},
  enabled:true,fetcher});
}
