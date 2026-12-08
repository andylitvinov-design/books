'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createOwnerSession}=require('../commander-codex-pr-control');
const ok={ok:true,status:200,json:async()=>({authenticated:true,owner:true})};
test('expired access restores the existing cookie once then retries read',async()=>{
 let refreshes=0,reads=0;
 const s=createOwnerSession(async(url)=>{assert.equal(url,'/api/commander-session');refreshes++;return ok});
 const result=await s.read(async()=>({status:++reads===1?401:200}));
 assert.equal(result.status,200);assert.equal(reads,2);assert.equal(refreshes,1);
});
test('valid access needs no additional sign-in or refresh',async()=>{
 const s=createOwnerSession(async()=>{throw Error('unexpected refresh')});
 assert.equal((await s.read(async()=>({status:200}))).status,200);
});
test('concurrent recovery shares one session request',async()=>{
 let count=0;const s=createOwnerSession(async()=>{count++;return ok});
 await Promise.all([s.refresh(),s.refresh(),s.refresh()]);assert.equal(count,1);
});
test('revoked or expired refresh refuses read replay',async()=>{
 let reads=0;const s=createOwnerSession(async()=>({ok:false,status:401,json:async()=>({error:'OWNER_SESSION_EXPIRED'})}));
 await assert.rejects(s.read(async()=>{reads++;return {status:401}}),{message:'OWNER_SESSION_EXPIRED',status:401});
 assert.equal(reads,1);
});
test('permission errors are not reauthentication',async()=>{
 const s=createOwnerSession(async()=>{throw Error('unexpected refresh')});
 assert.equal((await s.read(async()=>({status:403}))).status,403);
});
test('temporary session outage is not an expired login',async()=>{
 const s=createOwnerSession(async()=>({ok:false,status:503,json:async()=>({error:'OWNER_CHECK_UNAVAILABLE'})}));
 await assert.rejects(s.read(async()=>({status:401})),{status:503});
});
