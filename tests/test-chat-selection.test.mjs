import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifiedTestChatSelection,matchesVerifiedTestChatSelection} from '../lib/app/test-chat-selection.mjs';
const accountId='aa000000-0000-4000-8000-000000000001',planId='aa000000-0000-4000-8000-000000000002';
const now=20000;
const [first,next,third]=['11','22','33'].map(s=>s+'000000-0000-4000-8000-000000000001');
const p={id:planId,status:'active',revision:2,definitionIds:[first,next,third],currentIndex:1,expiresAt:new Date(30000).toISOString()};
const lookup=(id,locale)=>({id,key:'test-sample',version:'v1',instrumentLocale:locale,title:'Confirmed test',selectable:true});
const q={accountId,locale:'ru',now,lookup};
const b={account:{id:accountId,onboardingState:'active'},activeTestPlan:p};
test('uses current server index from existing saved study plan, not an invented test sequence',()=>{
 const x=verifiedTestChatSelection(b,q);
 assert.deepEqual(x,{accountId,locale:'ru',planId,revision:2,index:1,definitionId:next,definitionKey:'test-sample',definitionVersion:'v1',instrumentLocale:'ru',title:'Confirmed test'});
});
test('an expired, absent, completed, invalid or ambiguous plan has no launchable test',()=>{
 for(const plan of [null,{...p,status:'completed'},{...p,expiresAt:new Date(now).toISOString()},{...p,currentIndex:3},{...p,definitionIds:[next,next]}]){
  assert.equal(verifiedTestChatSelection({...b,activeTestPlan:plan},q),null);
 }
});
test('never launches with the wrong owner or an instrument not eligible for this account',()=>{
 assert.equal(verifiedTestChatSelection(b,{...q,accountId:planId}),null);
 assert.equal(verifiedTestChatSelection(b,{...q,lookup:(id,l)=>({...lookup(id,l),selectable:false})}),null);
});
test('a moved next-test index or plan revision forces a refresh rather than starting a stale test',()=>{
 const x=verifiedTestChatSelection(b,q);
 assert.equal(matchesVerifiedTestChatSelection(x,x),true);
 for(const newer of [{...p,revision:3},{...p,currentIndex:2}])
  assert.equal(matchesVerifiedTestChatSelection(x,verifiedTestChatSelection({...b,activeTestPlan:newer},q)),false);
});
test('locked plan must still authorize the exact definition/index immediately before creating a run',async()=>{
 const {currentStoredTestChatStep}=await import('../lib/app/test-chat-selection.mjs');
 const expected={id:planId,revision:2,index:1};
 const row={id:planId,status:'active',revision:2,current_index:1,definition_ids:[first,next],expires_at:new Date(now+1)};
 assert.equal(currentStoredTestChatStep(row,expected,next,now),true);
 for(const changed of [{...row,status:'cancelled'},{...row,current_index:0},{...row,revision:3},{...row,expires_at:new Date(now)}])
  assert.equal(currentStoredTestChatStep(changed,expected,next,now),false);
 assert.equal(currentStoredTestChatStep(row,expected,first,now),false);
});
test('explicit launch uses existing runner with exact scoped receipt and never accepts a mismatched run',async()=>{
 const {launchVerifiedTestChat}=await import('../lib/app/test-chat-selection.mjs');
 const selection=verifiedTestChatSelection(b,q);
 const runId='aa000000-0000-4000-8000-000000000003';
 const response={id:runId,accountId,definitionId:next,definitionKey:'test-sample',definitionVersion:'v1',instrumentLocale:'ru',status:'draft'};
 let calls=0;const args={selection,accountId,locale:'ru',confirmed:true,newOperationId:()=>runId,
  request:(path,body,method,options)=>{
   calls++;assert.equal(path,'runs');assert.equal(options.accountId,accountId);assert.equal(method,'POST');
   assert.deepEqual(body.testChatPlan,{id:planId,revision:2,index:1});return response;
  }};
 assert.equal(await launchVerifiedTestChat({...args,confirmed:false}),null);
 assert.equal(calls,0);
 assert.equal(await launchVerifiedTestChat(args),'/ru/app/runs/'+runId+'?mode=quick&plan='+planId);
 assert.equal(calls,1);
 assert.equal(await launchVerifiedTestChat({...args,request:async()=>({...response,accountId:planId})}),null);
 assert.equal(await launchVerifiedTestChat({...args,request:async()=>({...response,definitionId:third})}),null);
});

test('new account plans start at revision zero and need not expire',()=>{
 const selection=verifiedTestChatSelection({...b,activeTestPlan:{...p,revision:0,expiresAt:null}},q);
 assert.equal(selection?.revision,0);
});


test('corrupted or ambiguous stored plans fail closed under the account lock',async()=>{
 const {currentStoredTestChatStep}=await import('../lib/app/test-chat-selection.mjs');
 const expected={id:planId,revision:2,index:1};
 const row={id:planId,status:'active',revision:2,current_index:1,definition_ids:[first,next],expires_at:null};
 assert.equal(currentStoredTestChatStep(row,expected,next,now),true);
 assert.equal(currentStoredTestChatStep({...row,definition_ids:[next,next]},expected,next,now),false);
 assert.equal(currentStoredTestChatStep({...row,definition_ids:[first,next,...Array(99).fill(third)]},expected,next,now),false);
 assert.equal(currentStoredTestChatStep({...row,revision:-1},{...expected,revision:-1},next,now),false);
 assert.equal(currentStoredTestChatStep({...row,definition_ids:[first,'not-a-uuid']},expected,'not-a-uuid',now),false);
});

test('malformed selection cannot generate an operation or send a run request',async()=>{
 const {launchVerifiedTestChat}=await import('../lib/app/test-chat-selection.mjs');
 const selection=verifiedTestChatSelection(b,q);
 const args={selection,accountId,locale:'ru',confirmed:true,newOperationId:()=>{throw Error('must not allocate operation')},request:()=>{throw Error('must not start run')}};
 for (const bad of [{definitionId:undefined},{definitionId:'not-a-uuid'},{definitionVersion:undefined},{definitionVersion:'arbitrary'}])
  assert.equal(await launchVerifiedTestChat({...args,selection:{...selection,...bad}}),null);
});
