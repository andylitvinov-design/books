import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const code=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
const start=code.indexOf('  useEffect(()=>{\n    const videos=')
const effect=code.slice(start,code.indexOf('\n\n  function valid',start))
const settle=()=>new Promise(setImmediate)
function fixture({publicGreeting=false,publicHero=false,enabled=true,opening=null,returnClip=null,role='presence'}={}){
 const listeners=new Map(),events=new Map();let calls=0,failures=0,cleanup
 const active={src:'/own-approved.mp4'},target={paused:true,seeking:false,ended:false,readyState:2,currentTime:0,pause(){this.paused=true},play(){calls++;if(calls===1)return Promise.reject(Object.assign(Error('blocked'),{name:'NotAllowedError'}));this.paused=false;return Promise.resolve()},addEventListener(k,f){events.set(k,f)},removeEventListener(k){events.delete(k)}}
 const context={document:{visibilityState:'visible',addEventListener(){},removeEventListener(){}},opening,returnClip,presence:active,active,role,currentSource:active.src,enabled,renderLayers:true,publicGreeting,publicHero,watchdog:false,failed:{},openingRef:{current:role==='opening'?target:null},returnRef:{current:null},presenceRef:{current:role==='presence'?target:null},activeRoleRef:{current:null},visibleRef:{current:null},playbackEpoch:{current:0},progressRef:{current:null},returnStarted:{current:false},coachVideoSourceMatches:()=>true,presenceRetryGeneration:0,metadataMatches:()=>true,fail(){failures++},onOpeningDone(){},onReturnDone(){},useEffect(fn){cleanup=fn()},window:{addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)}}}
 return {run(){runInNewContext(effect,context)},gesture(){listeners.get('pointerdown')?.()},canplay(){events.get('canplay')?.()},clean(){cleanup?.()},read(){return {calls,failures,listening:listeners.has('pointerdown'),paused:target.paused}}}
}
test('session reserve blocked muted autoplay recovers on existing call gesture without replacing source',async()=>{
 const f=fixture();f.run();await settle();assert.equal(f.read().calls,1);assert.equal(f.read().failures,0);assert.equal(f.read().listening,true)
 f.gesture();await settle();assert.equal(f.read().calls,2);assert.equal(f.read().paused,false)
 f.gesture();f.canplay();assert.equal(f.read().calls,2)
 f.clean();assert.equal(f.read().listening,false);f.gesture();assert.equal(f.read().calls,2)
})
test('session reserve can also recover on canplay without another explicit gesture',async()=>{
 const f=fixture();f.run();await settle();f.canplay();await settle();assert.equal(f.read().calls,2);assert.equal(f.read().paused,false)
})
test('public hero, inactive layers and disabled motion do not attach a recovery listener',async()=>{
 for(const opts of [{publicHero:true},{enabled:false},{opening:{src:'/opening.mp4'},role:'opening'}]){
  const f=fixture(opts);f.run();await settle();assert.equal(f.read().listening,false);const calls=f.read().calls;f.gesture();assert.equal(f.read().calls,calls);f.clean()
 }
})
test('existing public greeting gesture retry remains enabled',async()=>{
 const f=fixture({publicGreeting:true,opening:{src:'/opening.mp4'},role:'opening'});f.run();await settle();assert.equal(f.read().listening,true);f.gesture();await settle();assert.equal(f.read().calls,2)
})
