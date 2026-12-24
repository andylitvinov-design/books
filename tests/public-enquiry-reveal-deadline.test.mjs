import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const s=readFileSync(new URL('../components/app/public-enquiry-operator-reply.jsx',import.meta.url),'utf8');
const a=s.indexOf(' async function reveal(){'),b=s.indexOf(' const links=',a);
assert.ok(a>=0&&b>a);
function setup(){
 const requests=[],states=[],timers=new Map();let next=0;
 const active={current:null};
 const window={setTimeout:(fn,ms)=>{const id=++next;timers.set(id,{fn,ms});return id},clearTimeout:id=>timers.delete(id)};
 const reveal=runInNewContext(s.slice(a,b)+';reveal',{
  valid:true,hasDraft:true,view:{phase:'idle'},identity:'owner:synthetic-request',
  accountId:'11111111-1111-1111-1111-111111111111',request:{id:'22222222-2222-2222-2222-222222222222'},
  AbortController,active,window,encodeURIComponent,validContact:v=>Boolean(v),
  setState:v=>states.push(JSON.parse(JSON.stringify(v))),
  fetch:(url,opts)=>new Promise(resolve=>requests.push({url,opts,resolve}))
 });
 return {requests,states,timers,active,reveal};
}
test('two immediate taps admit only one audited request',async()=>{
 const x=setup(),first=x.reveal(),second=x.reveal();
 assert.equal(x.requests.length,1);
 x.requests[0].resolve({ok:true,json:async()=>({contact:{email:'demo@example.invalid',phone:''}})});
 await Promise.all([first,second]);
 assert.equal(x.states.at(-1).phase,'ready');assert.equal(x.timers.size,0);
});
test('timeout shows retryable error and old completion cannot resurrect contact',async()=>{
 const x=setup(),first=x.reveal();
 const timer=[...x.timers.values()][0];assert.equal(timer.ms,15000);timer.fn();
 assert.equal(x.requests[0].opts.signal.aborted,true);
 assert.equal(x.states.at(-1).phase,'error');assert.equal(x.states.at(-1).contact,null);
 const second=x.reveal();assert.equal(x.requests.length,2);
 x.requests[0].resolve({ok:true,json:async()=>({contact:{email:'old@example.invalid',phone:''}})});
 await first;assert.equal(x.states.at(-1).phase,'busy');
 x.requests[1].resolve({ok:true,json:async()=>({contact:{email:'new@example.invalid',phone:''}})});
 await second;assert.equal(x.states.at(-1).contact.email,'new@example.invalid');
});
test('aborted hidden-tab request never publishes contact',async()=>{
 const x=setup(),first=x.reveal();x.active.current.abort();x.active.current=null;
 x.requests[0].resolve({ok:true,json:async()=>({contact:{email:'demo@example.invalid',phone:''}})});
 await first;assert.equal(x.states.filter(v=>v.phase==='ready').length,0);
 assert.equal(x.timers.size,0);
});
