import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const file=name=>readFileSync(new URL('../components/app/'+name+'.jsx',import.meta.url),'utf8');
test('refresh must not be a React key for the conversation editors',()=>{
 const s=file('messages-simple-inbox');
 assert.match(s,/<CrmMessengerPanel key=\{accountId\}[^>]*refreshNonce=\{refreshNonce\}/s);
 assert.match(s,/<DirectMessageInbox key=\{accountId\+':direct'\}[^>]*refreshNonce=\{refreshNonce\}/s);
 assert.doesNotMatch(s,/key=\{[^}]*refreshNonce/);
});
function run(name,end,ctx){
 const source=file(name),start=source.indexOf('  // Parent refresh reloads in place');const stop=source.indexOf(end,start);
 assert.ok(start>=0&&stop>start);
 let pending;
 runInNewContext(source.slice(start,stop),{useEffect:fn=>{pending=fn()},...ctx});
 return pending;
}
test('CRM parent refresh is deferred during send and does not reset draft',()=>{
 const calls=[],parentRefreshSeen= {current:0};
 const ctx={accountId:'owner',refreshNonce:1,busy:true,threadLoading:false,parentRefreshSeen,activeRef:{current:'thread'},refresh:id=>calls.push(id),load:()=>{}};
 run('crm-messenger','  // No always-on push',ctx);assert.deepEqual(calls,[]);
 assert.equal(parentRefreshSeen.current,0);
 run('crm-messenger','  // No always-on push',{...ctx,busy:false});assert.deepEqual(calls,['thread']);
 run('crm-messenger','  // No always-on push',{...ctx,busy:false});assert.deepEqual(calls,['thread']);
});
test('direct refresh reloads list but does not read hidden conversation or discard draft',async()=>{
 const calls=[],seen={current:0};
 const ctx={accountId:'owner',activeId:'thread',refreshNonce:1,busy:false,recording:false,signedOut:false,parentRefreshSeen:seen,
  readGeneration:{current:1},getThreads:async()=>{calls.push('list');return {accountId:'owner'}},
  openThreadRef:{current:async id=>calls.push(id)},shellRef:{current:{closest:()=>({hidden:true})}},setError:()=>{}};
 run('direct-message-inbox','  // Recover new replies',ctx);await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls,['list']);assert.equal(seen.current,1);
});
test('direct visible refresh preserves recording until completed, then reads selected thread',async()=>{
 const calls=[],seen={current:0};
 const ctx={accountId:'owner',activeId:'thread',refreshNonce:1,busy:false,recording:true,signedOut:false,parentRefreshSeen:seen,
  readGeneration:{current:1},getThreads:async()=>{calls.push('list');return {accountId:'owner'}},
  openThreadRef:{current:async id=>calls.push(id)},shellRef:{current:{closest:()=>null}},setError:()=>{}};
 run('direct-message-inbox','  // Recover new replies',ctx);assert.deepEqual(calls,[]);
 run('direct-message-inbox','  // Recover new replies',{...ctx,recording:false});await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls,['list','thread']);
});
