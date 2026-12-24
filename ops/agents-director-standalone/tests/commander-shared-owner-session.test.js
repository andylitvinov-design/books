'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createSharedOwnerSession}=require('../project-management-nav');
const ok={status:200,ok:true,json:async()=>({authenticated:true,owner:true})};
test('same-page clients share one refresh and serialize cross-tab rotations',async()=>{
 let calls=0,locks=0;const s=createSharedOwnerSession(async()=>{calls++;return ok},{request:async(name,run)=>{assert.equal(name,'hh-commander-owner-session');locks++;return run()}});
 await Promise.all([s.refresh(),s.refresh(),s.refresh()]);assert.equal(calls,1);assert.equal(locks,1);
});
test('read after expiry recovers once; uses existing cookie',async()=>{
 let n=0;const s=createSharedOwnerSession(async(url,opts)=>{assert.equal(opts.credentials,'same-origin');if(url==='/api/commander-session')return ok;return {status:++n===1?401:200}});
 assert.equal((await s.request('/api/commander-drafts?action=status')).status,200);assert.equal(n,2);
});
test('mutations are preflighted and never replayed',async()=>{
 const calls=[];const s=createSharedOwnerSession(async(url)=>{calls.push(url);return url==='/api/commander-session'?ok:{status:401}});
 assert.equal((await s.request('/api/pm-agent-chat?action=council',{method:'POST'})).status,401);
 assert.deepEqual(calls,['/api/commander-session','/api/pm-agent-chat?action=council']);
});
test('temporary outage prevents writes without forcing login',async()=>{
 let writes=0;const s=createSharedOwnerSession(async(url)=>{if(url!=='/api/commander-session')writes++;return {ok:false,status:503,json:async()=>({error:'OWNER_CHECK_UNAVAILABLE'})}});
 await assert.rejects(s.request('/api/commander-codex?action=pr-control',{method:'POST'}),{status:503});assert.equal(writes,0);
});
test('external URLs and other API routes rejected before fetch',async()=>{
 const s=createSharedOwnerSession(async()=>{throw Error('unexpected fetch')});
 for(const url of ['https://example.com/api/commander-chats','/api/seo-auth','/api/commander-chats-other'])await assert.rejects(s.request(url),/OWNER_API_NOT_ALLOWED/);
});
