import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coachMotionRequested} from '../lib/public-coach-directory-media.mjs';

test('passive landing and course heroes stay poster-only until the exact coach is selected',()=>{
 for(const value of [undefined,null,0,false,'true',1,{}])assert.equal(coachMotionRequested('hero',value),false)
 assert.equal(coachMotionRequested('hero',true),true)
 for(const context of ['session','greeting','card','avatar']){
  assert.equal(coachMotionRequested(context,false),true)
 }
 for(const file of ['my-coach-catalog','my-coach-course-launch']){
  const host=readFileSync(new URL('../components/'+file+'.jsx',import.meta.url),'utf8')
  assert.ok(host.includes('const activation=useRef(null)'))
  assert.ok(host.includes('activation.current?.activate(id)'))
  assert.ok(host.includes('<MyCoachHero activation={activation}>{activatedCoach=>'))
  assert.ok(host.includes('context="hero" pilotActivated={activatedCoach===selected.id} deferHiddenHeroMedia'))
  assert.equal(host.match(/pilotActivated=/g)?.length,1)
 }
 {
  const host=readFileSync(new URL('../components/my-coach-hero.jsx',import.meta.url),'utf8')
  assert.ok(host.includes('useImperativeHandle(activation,()=>({'))
  assert.ok(host.includes('activate(id){startTransition(()=>setActivatedCoach(id))}'))
  assert.ok(host.includes('[activatedCoach,setActivatedCoach]=useState(null)'))
  assert.ok(host.includes('return children(activatedCoach)'))
 }
 const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.match(source,/const shouldPlay=[^;]+coachMotionRequested\(context,pilotActivated\)&&/)
 assert.doesNotMatch(source,/publicHeroPaintReady|schedulePublicHeroMotionAfterPaint/)
 assert.match(source,/\{requestPoster&&(?:poster&&)?<img src=\{poster\}/,'SSR poster remains independent of motion')
})

test('symbol-only cards render in SSR without claiming a deferred image',async()=>{
 const {hasDirectoryArtwork}=await import('../lib/public-coach-directory-media.mjs');
 const {coachModuleStaticMedia,coachModuleMotionMedia}=await import('../lib/coaching/coach-module-media.mjs');
 const symbol={symbol:'♛',directoryPortrait:null,poster:null};
 assert.equal(hasDirectoryArtwork(symbol,null),false);
 assert.equal(hasDirectoryArtwork(symbol,{poster:'/motion.webp'}),true);
 assert.equal(hasDirectoryArtwork({...symbol,directoryPortrait:'/portrait.webp'},null),true);
 assert.equal(hasDirectoryArtwork(null,null),true);
 for(const id of ['cleopatra','dion','caesar','carmen']){
  const media=coachModuleStaticMedia(id),motion=coachModuleMotionMedia(id);
  if(media&&!motion&&!media.directoryPortrait){
   assert.ok(media.symbol);
   assert.equal(hasDirectoryArtwork(media,motion),false);
  }
 }
 const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8');
 assert.ok(source.includes("const deferPoster=context==='card'&&deferDirectoryPoster&&hasDirectoryArtwork(moduleStatic,moduleMotion)"));
 assert.ok(source.includes('{requestPoster&&!poster&&moduleStatic&&<span'));
});
