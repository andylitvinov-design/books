import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createNativeTurnTiming} from '../lib/coaching/native-turn-timing.mjs'
const host=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
function fixture(){
 const start=host.indexOf('  function exposeTurnAccounting('),end=host.indexOf('  const notify=text=>',start)
 assert.ok(start>=0&&end>start)
 const attributes=new Map(),runtime={current:null},turnDiagnosticRef={current:{
  setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key)
 }}
 const {exposeTurnAccounting,clearTurnAccounting}=new Function('runtime','turnDiagnosticRef',host.slice(start,end)+';return {exposeTurnAccounting,clearTurnAccounting}')(runtime,turnDiagnosticRef)
 const session=()=>{const r={ended:false};r.turnTiming=createNativeTurnTiming({onAccounting:counts=>exposeTurnAccounting(r,counts)});return r}
 const read=()=>JSON.parse(attributes.get('data-coach-turn-accounting')??'null')
 return {runtime,session,read,clearTurnAccounting,attributes,turnDiagnosticRef}
}
test('direct diagnostic shows admitted and retired turns even with zero completed timing rows',()=>{
 const f=fixture(),r=f.session();f.runtime.current=r
 r.turnTiming.begin(10);r.turnTiming.discard();r.turnTiming.begin(100);r.turnTiming.finalAsr(140);r.turnTiming.providerAudio(150)
 assert.equal(r.turnTiming.snapshot().length,0)
 assert.deepEqual(f.read(),{attempted:2,finalAsr:1,providerAudio:1,playbackScheduled:0,providerCompleted:0,micReopened:0,retired:1,pending:1})
 r.turnTiming.playbackStart(180);r.turnTiming.providerComplete(200);r.turnTiming.playbackEnd(240);r.turnTiming.micEligible(260)
 assert.equal(f.read().micReopened,1);assert.equal(f.read().pending,0)
})
test('retired runtime callbacks cannot restore the previous session diagnostic',()=>{
 const f=fixture(),first=f.session(),second=f.session()
 f.runtime.current=first;first.turnTiming.begin(10);assert.equal(f.read().attempted,1)
 f.clearTurnAccounting();f.runtime.current=second;assert.equal(f.read(),null)
 first.turnTiming.finalAsr(30);first.turnTiming.discard();assert.equal(f.read(),null)
 second.turnTiming.begin(50);assert.equal(f.read().attempted,1)
 second.ended=true;f.clearTurnAccounting();second.turnTiming.discard();assert.equal(f.read(),null)
 f.turnDiagnosticRef.current.removeAttribute=()=>{throw Error('detached renderer')};assert.doesNotThrow(f.clearTurnAccounting)
})
test('real direct transport connects only the numeric local reducer and clears its session-scoped DOM receipt',()=>{
 assert.match(host,/turnTiming:createNativeTurnTiming\(\{onAccounting:counts=>exposeTurnAccounting\(r,counts\)\}\)/)
 assert.match(host,/getTurnAccounting:\(\)=>runtime\.current&&!runtime\.current\.ended\?runtime\.current\.turnTiming\?\.accounting\(\)\?\?null:null/)
 assert.match(host,/clearTurnAccounting\(\)\s+runtime\.current=r/)
 assert.equal((host.match(/runtime\.current=null\s+clearTurnAccounting\(\)/g)||[]).length,2)
 assert.match(host,/ref=\{turnDiagnosticRef\} className=\{styles\.root\}/)
 const scope=host.slice(host.indexOf('  function exposeTurnAccounting'),host.indexOf('  const notify=text=>'))
 assert.doesNotMatch(scope,/fetch\(|socket\.send|localStorage|sessionStorage|console\.|transcript|audioBuffer/)
})
