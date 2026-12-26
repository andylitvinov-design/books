import test from 'node:test';
import assert from 'node:assert/strict';
import {beginDotOAuth,finishDotOAuth,normalizeDotOAuthScopes} from '../lib/practitioners/owner-dot-oauth.mjs';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',actor={id,sessionId:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',ownerVerified:true,email:'owner@example.com'};
const config={enabled:true,practitionerId:id,sender:actor.email,recipient:'director@example.net',clientId:'synthetic-test.apps.googleusercontent.com',clientSecret:'fake-secret-only-test-123',redirectUri:'https://holistichouse.pro/api/admin/dots-gmail-oauth/callback'};
const scope='openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/gmail.send';
const response=x=>({ok:true,text:async()=>JSON.stringify(x)});
function harness({token={},userinfo={},save=true}={}){
 let c,used=false,grant,calls=0;
 const store={saveChallenge:async x=>(c=x,true),consumeChallenge:async x=>{if(used||!c||x.actorId!==c.actorId||x.sessionHash!==c.sessionHash||x.stateHash!==c.stateHash||x.now>=c.expiresAt)return null;used=true;return c},saveGrant:async x=>{if(!save||x.epoch!==c.epoch)return false;grant=x;return true}};
 const fetcher=async(url,req)=>{calls++;assert.equal(req.redirect,'error');if(url==='https://oauth2.googleapis.com/token'){assert.equal(req.body.get('code_verifier'),c.verifier);return response({scope,token_type:'Bearer',access_token:'synthetic-access-1234',refresh_token:'synthetic-refresh-1234',...token})}assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo');return response({email:actor.email,email_verified:true,sub:'subject',...userinfo})};
 const begin=opts=>beginDotOAuth({config,actor,consent:true,store,now:1000,...opts});
 const finish=(state,opts)=>finishDotOAuth({config,actor,callback:{state,code:'mock-code'},store,fetcher,now:2000,...opts});
 return {begin,finish,get calls(){return calls},get grant(){return grant},get c(){return c}};
}
test('consent and verified owner required before setup',async()=>{let h=harness();assert.equal((await h.begin({consent:false})).status,'OWNER_CONSENT_REQUIRED');assert.equal((await h.begin({actor:{...actor,ownerVerified:false}})).status,'OWNER_CONSENT_REQUIRED');assert.equal(h.c,undefined)});
test('authorization URL fixed, PKCE, offline and no broad grants',async()=>{let h=harness(),r=await h.begin(),u=new URL(r.authorizationUrl);assert.equal(u.origin,'https://accounts.google.com');assert.equal(u.searchParams.get('access_type'),'offline');assert.equal(u.searchParams.get('code_challenge_method'),'S256');assert.equal(u.searchParams.get('include_granted_scopes'),'false');assert.notEqual(h.c.stateHash,u.searchParams.get('state'));assert.equal(u.searchParams.has('client_secret'),false)});
test('wrong state and actor cannot exchange',async()=>{let h=harness(),r=await h.begin(),state=new URL(r.authorizationUrl).searchParams.get('state');assert.equal((await h.finish('A'.repeat(43))).status,'CALLBACK_DENIED');assert.equal((await h.finish(state,{actor:{...actor,id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'}})).status,'CALLBACK_DENIED');assert.equal(h.calls,0)});
test('valid account and scopes connects once, no token in result',async()=>{let h=harness(),r=await h.begin(),state=new URL(r.authorizationUrl).searchParams.get('state');assert.deepEqual(await h.finish(state),{status:'GMAIL_CONNECTED'});assert.equal(h.grant.grant.scope,'https://www.googleapis.com/auth/gmail.send');assert.equal(h.calls,2);assert.equal((await h.finish(state)).status,'CALLBACK_DENIED');assert.equal(h.calls,2)});
test('broader scopes or missing offline token denied',async()=>{for(const token of [{scope:scope+' https://mail.google.com/'},{refresh_token:undefined}]){let h=harness({token}),r=await h.begin();assert.equal((await h.finish(new URL(r.authorizationUrl).searchParams.get('state'))).status,'GRANT_SCOPE_OR_OFFLINE_DENIED');assert.equal(h.grant,undefined)}});
test('wrong or unverified Google account denied',async()=>{for(const userinfo of [{email:'wrong@example.com'},{email_verified:false}]){let h=harness({userinfo}),r=await h.begin();assert.equal((await h.finish(new URL(r.authorizationUrl).searchParams.get('state'))).status,'ACCOUNT_MISMATCH');assert.equal(h.grant,undefined)}});
test('denied consent burns state with no external call',async()=>{let h=harness(),r=await h.begin(),state=new URL(r.authorizationUrl).searchParams.get('state');assert.equal((await h.finish(state,{callback:{state,error:'access_denied'}})).status,'CONSENT_NOT_GRANTED');assert.equal((await h.finish(state)).status,'CALLBACK_DENIED');assert.equal(h.calls,0)});
test('expired challenge never reaches Google',async()=>{let h=harness(),r=await h.begin();assert.equal((await h.finish(new URL(r.authorizationUrl).searchParams.get('state'),{now:700000})).status,'CALLBACK_DENIED');assert.equal(h.calls,0)});
test('stale grant epoch or failed persistence does not claim connected',async()=>{let h=harness({save:false}),r=await h.begin();assert.equal((await h.finish(new URL(r.authorizationUrl).searchParams.get('state'))).status,'GRANT_NOT_SAVED')});
test('scope normalization accepts aliases, rejects read, profile and missing identity',()=>{assert.ok(normalizeDotOAuthScopes('openid email https://www.googleapis.com/auth/gmail.send'));for(const s of [scope+' profile','openid email',scope+' https://www.googleapis.com/auth/gmail.readonly'])assert.equal(normalizeDotOAuthScopes(s),null)});
test('different authenticated admin session cannot consume challenge',async()=>{let h=harness(),r=await h.begin(),state=new URL(r.authorizationUrl).searchParams.get('state');assert.equal((await h.finish(state,{actor:{...actor,sessionId:'dddddddd-dddd-4ddd-8ddd-dddddddddddd'}})).status,'CALLBACK_DENIED');assert.equal(h.calls,0)});

test('owner-only guard denies other authenticated administrators and an unset sender',async()=>{
 const {dotOAuthOwnerMatches}=await import('../lib/practitioners/owner-dot-oauth.mjs')
 assert.equal(dotOAuthOwnerMatches(config.sender,actor),true)
 assert.equal(dotOAuthOwnerMatches(config.sender,{...actor,email:'other-admin@example.test'}),false)
 assert.equal(dotOAuthOwnerMatches(config.sender,{...actor,sessionId:null}),false)
 assert.equal(dotOAuthOwnerMatches(undefined,actor),false)
})
