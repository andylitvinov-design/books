import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const s=readFileSync(new URL('../components/app/public-enquiry-operator-reply.jsx',import.meta.url),'utf8');
function setup(phase,hasDraft=true){
 const a=s.indexOf(' // A one-off contact lookup'),b=s.indexOf(' async function reveal()',a);
 assert.ok(a>=0&&b>a);
 const states=[],aborts=[],timers=[],events=new Map();
 let cleanup;
 const document={visibilityState:'visible',addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
 const active={current:{abort:()=>aborts.push(true)}};
 const window={setTimeout:(fn,ms)=>{timers.push({fn,ms});return 1},clearTimeout:()=>timers.push('cleared')};
 runInNewContext(s.slice(a,b),{view:{phase},identity:'owner:request',hasDraft,active,document,window,
  setState:v=>states.push(JSON.parse(JSON.stringify(v))),useEffect:fn=>{cleanup=fn()}});
 return {states,aborts,events,timers,active,document,cleanup};
}
test('cleared draft revokes transient contact and aborts lookup',()=>{
 const x=setup('busy',false);
 assert.deepEqual(x.aborts,[true]);assert.equal(x.active.current,null);
 assert.deepEqual(x.states,[{key:'owner:request',phase:'idle',contact:null}]);
});
test('backgrounding removes revealed contact without storing it',()=>{
 const x=setup('ready');
 x.document.visibilityState='hidden';x.events.get('visibilitychange')();
 assert.equal(x.states[0].contact,null);assert.equal(x.states[0].phase,'idle');
 x.cleanup();assert.equal(x.events.size,0);
});
test('one-off reveal expires after five minutes',()=>{
 const x=setup('ready');
 assert.equal(x.timers[0].ms,300000);x.timers[0].fn();
 assert.equal(x.states[0].phase,'idle');assert.equal(x.states[0].contact,null);
});
test('idle phase makes no lookup or disclosure',()=>{
 const x=setup('idle');assert.equal(x.states.length,0);assert.equal(x.events.size,0);assert.equal(x.timers.length,0);
});
