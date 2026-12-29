import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const s=readFileSync(new URL('../components/use-coach-portrait-practice.js',import.meta.url),'utf8')
const snippet=s.slice(s.indexOf(' function toggle(){'),s.indexOf(' return {active,mode,category'))
function harness(){
 const statuses=[],calls=[],timers=new Map(),src='https://example.com/pinned.mp4';let timer=0
 const el={src:'',currentSrc:src,error:null,paused:true,ended:false,play(){calls.push('play');this.paused=false;return new Promise(()=>{})},pause(){calls.push('pause');this.paused=true},removeAttribute(){calls.push('remove')},load(){calls.push('load')}}
 const run={current:0},source={current:''},video={current:el},loadTimer={current:null}
 const clearLoad=()=>{timers.delete(loadTimer.current);loadTimer.current=null}
 const stop=()=>{run.current++;clearLoad();source.current='';el.pause();el.removeAttribute();el.load();statuses.push('idle')}
 const ctx={video,source,run,loadTimer,active:true,src,document:{visibilityState:'visible'},status:'idle',stop,clearLoad,
 setStatus:v=>statuses.push(v),setTimeout:(fn,ms)=>{assert.equal(ms,12000);timers.set(++timer,fn);return timer}}
 const f=runInNewContext(snippet+'\n;({toggle,events})',ctx)
 return {...f,ctx,el,timers,statuses,calls,src}
}
test('a stalled media load releases the video and offers an explicit retry',()=>{
 const h=harness();h.toggle();assert.equal(h.statuses.at(-1),'loading');assert.equal(h.timers.size,1)
 ;[...h.timers.values()][0]();assert.equal(h.statuses.at(-1),'unavailable')
 assert.equal(h.ctx.source.current,'');assert.deepEqual(h.calls,['play','pause','remove','load'])
 h.toggle();assert.equal(h.calls.at(-1),'play')
})
test('playing clears timeout; an old element or wrong source cannot update the active state',()=>{
 const h=harness();h.toggle();h.events.onPlaying({currentTarget:{currentSrc:h.src}})
 assert.equal(h.statuses.at(-1),'loading')
 h.el.currentSrc='https://example.com/other.mp4';h.events.onPlaying({currentTarget:h.el});assert.equal(h.statuses.at(-1),'loading')
 h.el.currentSrc=h.src;h.events.onPlaying({currentTarget:h.el});assert.equal(h.statuses.at(-1),'playing');assert.equal(h.timers.size,0)
})
test('an invalidated attempt cannot cancel a newer attempt; a real error clears source',()=>{
 const h=harness();h.toggle();const old=[...h.timers.values()][0];h.ctx.stop();h.toggle();old()
 assert.equal(h.statuses.at(-1),'loading')
 h.el.error={code:2};h.events.onError({currentTarget:h.el});assert.equal(h.statuses.at(-1),'unavailable');assert.equal(h.ctx.source.current,'')
})
test('portrait practice errors use current page language and refer to video',()=>{
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 assert.match(gate,/loading:'Loading video…'/)
 assert.match(gate,/loading:'Cargando vídeo…'/)
 assert.match(gate,/\{feedText\[practice.status\]\}/)
})

test('system pause is reflected and one explicit tap resumes without changing source',()=>{
 const h=harness();h.toggle();h.events.onPlaying({currentTarget:h.el});h.ctx.status='playing'
 h.el.paused=true
 h.events.onPause({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'paused')
 // Click may occur before the state update has rendered.
 h.toggle();assert.equal(h.calls.at(-1),'play');assert.equal(h.ctx.source.current,h.src)
 assert.equal(h.calls.filter(x=>x==='play').length,2)
})
test('stale pause, active playback and normal completion do not replace current status',()=>{
 const h=harness();h.toggle();h.events.onPlaying({currentTarget:h.el});h.ctx.status='playing'
 h.events.onPause({currentTarget:{paused:true,currentSrc:h.src}})
 h.events.onPause({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'playing')
 h.el.paused=true;h.el.ended=true;h.events.onPause({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'playing')
 h.events.onEnded({currentTarget:h.el});assert.equal(h.statuses.at(-1),'ended')
 h.el.ended=false;h.ctx.stop();h.events.onPause({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'idle')
})

test('late same-source ended, error and playing events cannot settle a fresh attempt',()=>{
 const h=harness()
 h.toggle();h.ctx.stop();h.toggle()
 assert.equal(h.statuses.at(-1),'loading')
 assert.equal(h.timers.size,1)
 h.el.ended=false;h.events.onEnded({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'loading');assert.equal(h.timers.size,1)
 h.el.error=null;h.events.onError({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'loading');assert.equal(h.timers.size,1)
 h.el.paused=true;h.events.onPlaying({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'loading');assert.equal(h.timers.size,1)
 h.el.paused=false;h.events.onPlaying({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'playing');assert.equal(h.timers.size,0)
 h.el.ended=true;h.events.onEnded({currentTarget:h.el})
 assert.equal(h.statuses.at(-1),'ended')
})
