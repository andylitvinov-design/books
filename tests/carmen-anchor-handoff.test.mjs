import test from 'node:test'
import assert from 'node:assert/strict'
import {createCarmenAnchorHandoff} from '../lib/coaching/carmen-anchor-handoff.mjs'
function fixture(){
 const ops=[]
 const m=createCarmenAnchorHandoff({prepare:(...a)=>ops.push(['prepare',...a]),show:(...a)=>ops.push(['show',...a]),stop:(...a)=>ops.push(['stop',...a]),cancel:(...a)=>ops.push(['cancel',...a]),onReady:(...a)=>ops.push(['ready',...a])})
 m.request('idle');m.enable(true);m.decoded('idle',m.snapshot().pending.token,0)
 ops.length=0
 return {m,ops}
}
test('keeps outgoing moving while candidate decodes at real wrap',()=>{
 const {m,ops}=fixture();m.request('listening');m.frame('idle',3,5);m.frame('idle',4.8,5);assert.deepEqual(ops,[])
 m.frame('idle',.02,5);const token=m.snapshot().pending.token
 assert.deepEqual(ops,[['prepare','listening',token]])
 assert.equal(m.snapshot().active,'idle')
 assert.equal(m.decoded('listening',token,.06),true)
 assert.deepEqual(ops,[['prepare','listening',token],['show','listening','idle',token],['ready',true]])
})
test('late decode does not cut mid expression; waits for next wrap',()=>{
 const {m,ops}=fixture();m.request('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5);const token=m.snapshot().pending.token
 m.frame('idle',.6,5);assert.equal(m.decoded('listening',token,.1),false);assert.equal(m.snapshot().active,'idle')
 assert.ok(ops.some(x=>x[0]==='cancel'));m.frame('idle',4.8,5);m.frame('idle',.02,5)
 assert.notEqual(m.snapshot().pending.token,token)
})
test('rapid reversal cancels stale candidate',()=>{
 const {m,ops}=fixture();m.request('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5);const token=m.snapshot().pending.token
 m.request('idle');assert.equal(m.decoded('listening',token,.02),false);assert.equal(m.snapshot().active,'idle');assert.ok(ops.some(x=>x[0]==='cancel'))
})
test('disabled stage stops outgoing and invalidates in-flight candidate',()=>{
 const {m,ops}=fixture();m.request('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5);const token=m.snapshot().pending.token
 m.enable(false);assert.equal(m.decoded('listening',token,.02),false);assert.equal(m.snapshot().active,null);assert.ok(ops.some(x=>x[0]==='stop'));assert.deepEqual(ops.at(-1),['ready',false])
})
test('bad candidate holds current portrait; retry needs a fresh wrap',()=>{
 const {m,ops}=fixture();m.request('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5);m.failed('listening')
 assert.equal(m.snapshot().active,'idle');m.frame('idle',4.9,5);m.frame('idle',.04,5);assert.equal(m.snapshot().pending,null)
 m.retry('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5);assert.equal(m.snapshot().pending.role,'listening')
})
test('initial load cannot reveal non-anchor or stale token',()=>{
 const {m}=fixture();m.enable(false);m.request('listening');m.enable(true);const token=m.snapshot().pending.token
 assert.equal(m.decoded('listening',token,.6),false);assert.equal(m.decoded('listening',token-1,.05),false);assert.equal(m.decoded('listening',token,.05),true)
})

test('failed visible listening falls back to the admitted idle clip',()=>{
 const {m}=fixture();m.request('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5);m.decoded('listening',m.snapshot().pending.token,.02)
 m.failed('listening');assert.equal(m.snapshot().active,null);const pending=m.snapshot().pending
 assert.equal(pending.role,'idle');assert.equal(m.decoded('idle',pending.token,.02),true)
 assert.equal(m.snapshot().active,'idle')
})
test('failure of active clip during pending anchor decode restarts the valid candidate with a fresh token',()=>{
 const {m,ops}=fixture();
 m.request('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5)
 const old=m.snapshot().pending.token
 m.failed('idle')
 assert.equal(m.snapshot().active,null)
 const fresh=m.snapshot().pending
 assert.equal(fresh.role,'listening');assert.notEqual(fresh.token,old)
 assert.deepEqual(ops.slice(-4),[['cancel','listening'],['stop','idle'],['ready',false],['prepare','listening',fresh.token]])
 assert.equal(m.decoded('listening',old,.02),false)
 assert.equal(m.decoded('listening',fresh.token,.02),true)
})
test('if both clips fail, recovering the safe fallback starts it even while listening remains requested',()=>{
 const {m}=fixture()
 m.request('listening');m.frame('idle',4.9,5);m.frame('idle',.04,5)
 m.failed('listening');m.failed('idle')
 assert.equal(m.snapshot().active,null);assert.equal(m.snapshot().pending,null)
 m.retry('idle')
 const recovered=m.snapshot().pending
 assert.equal(recovered.role,'idle');assert.equal(m.decoded('idle',recovered.token,.02),true)
 assert.equal(m.snapshot().active,'idle');assert.equal(m.snapshot().requested,'listening')
})
