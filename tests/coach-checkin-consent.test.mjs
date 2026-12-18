import test from 'node:test';
import assert from 'node:assert/strict';
import {changeCoachCheckinConsent} from '../lib/app/coach-checkin-consent.mjs';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
function fixture(){
 let current=null,now=1000,writes=0;
 return {advance:()=>now+=1000,writes:()=>writes,repository:{
  async withVerifiedAccountLock(owner,fn){
   assert.equal(owner,id);
   return fn({accountId:id,readConsent:async()=>({accountActive:true,current,now}),
    compareAndSetConsent:async(expected,next)=>{
     if(expected!==(current?.generation??0))return false;
     current=next;writes++;return true;
    }});
  }
 }};
}
test('disabled and unverified never access consent store',async()=>{
 const repository={withVerifiedAccountLock:()=>assert.fail('unexpected read')};
 for(const items of [{verifiedAccountId:id},{featureEnabled:true,verifiedAccountId:'bad'}])
  assert.deepEqual(await changeCoachCheckinConsent({...items,repository}),{status:'unavailable'});
});
test('explicit opt-in, single revoke and fresh re-enable invalidate prior grants',async()=>{
 const h=fixture();
 const go=request=>changeCoachCheckinConsent({featureEnabled:true,verifiedAccountId:id,repository:h.repository,request});
 assert.deepEqual(await go({enabled:true,expectedGeneration:0}),{status:'confirmation-required'});
 assert.deepEqual(await go({enabled:false,expectedGeneration:0}),{status:'unchanged'});
 assert.deepEqual(await go({enabled:true,expectedGeneration:0,confirmed:true}),{status:'committed',enabled:true,generation:1});
 h.advance();
 assert.deepEqual(await go({enabled:false,expectedGeneration:1}),{status:'committed',enabled:false,generation:2});
 assert.deepEqual(await go({enabled:true,expectedGeneration:1,confirmed:true}),{status:'stale'});
 h.advance();
 assert.deepEqual(await go({enabled:true,expectedGeneration:2,confirmed:true}),{status:'committed',enabled:true,generation:3});
 assert.equal(h.writes(),3);
});
test('backend races and wrong scoped lock do not claim a committed preference',async()=>{
 const request={enabled:true,expectedGeneration:0,confirmed:true};
 const call=repository=>changeCoachCheckinConsent({featureEnabled:true,verifiedAccountId:id,repository,request});
 const tx={accountId:id,readConsent:async()=>({accountActive:true,current:null,now:1000}),compareAndSetConsent:async()=>false};
 assert.deepEqual(await call({withVerifiedAccountLock:(_,fn)=>fn(tx)}),{status:'stale'});
 assert.deepEqual(await call({withVerifiedAccountLock:(_,fn)=>fn({...tx,accountId:'wrong'})}),{status:'unavailable'});
});
