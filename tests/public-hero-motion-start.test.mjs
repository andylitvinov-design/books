import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {schedulePublicHeroMotionAfterPaint} from '../lib/public-coach-directory-media.mjs';

function fixture(readyState='loading'){
 const events=new Map(),timers=new Map(),frames=new Map();
 let id=0,starts=0;
 const win={addEventListener:(type,fn)=>events.set(type,fn),removeEventListener:(type,fn)=>{if(events.get(type)===fn)events.delete(type);},setTimeout:fn=>{const n=++id;timers.set(n,fn);return n;},clearTimeout:n=>timers.delete(n),requestAnimationFrame:fn=>{const n=++id;frames.set(n,fn);return n;},cancelAnimationFrame:n=>frames.delete(n)};
 const step=map=>{const pending=[...map.values()];map.clear();pending.forEach(fn=>fn());};
 const stop=schedulePublicHeroMotionAfterPaint(win,{readyState},()=>starts++);
 return {stop,load:()=>events.get('load')?.(),timeout:()=>step(timers),frame:()=>step(frames),starts:()=>starts,pending:()=>events.size+timers.size+frames.size};
}

test('passive hero waits for load or bounded fallback, then two frames; starts once',()=>{
 for(const trigger of ['load','timeout','complete']){
  const f=fixture(trigger==='complete'?'complete':'loading');
  assert.equal(f.starts(),0);
  if(trigger!=='complete'){f.frame();assert.equal(f.starts(),0);f[trigger]();}
  f.frame();assert.equal(f.starts(),0);
  f.frame();assert.equal(f.starts(),1);
  f.load();f.timeout();f.frame();assert.equal(f.starts(),1);
  assert.equal(f.pending(),0);f.stop();assert.equal(f.pending(),0);
 }
});
test('unmount or coach change cancels listeners, timeout and either frame',()=>{
 for(const cancelAt of [0,1,2]){
  const f=fixture();if(cancelAt>=1)f.load();if(cancelAt>=2)f.frame();
  f.stop();f.load();f.timeout();f.frame();f.frame();
  assert.equal(f.starts(),0);assert.equal(f.pending(),0);
 }
});
test('only the passive public hero waits; poster, selected coach, greeting and live session remain independent',()=>{
 const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8');
 assert.ok(source.includes("const deferPassiveHero=context==='hero'&&deferHiddenHeroMedia&&!pilotActivated"));
 assert.ok(source.includes('(!deferPassiveHero||publicHeroPaintReady)&&'));
 assert.ok(source.includes('return schedulePublicHeroMotionAfterPaint(window,document,()=>setPublicHeroPaintReady(true))'));
 assert.match(source,/\{requestPoster&&(?:poster&&)?<img src=\{poster\}/,'the SSR poster must not wait for passive motion');
 assert.doesNotMatch(source,/\{[^}\n]*publicHeroPaintReady[^}\n]*<img\b/,'no image may be gated by passive video readiness');
});
