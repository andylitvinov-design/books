import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createCoachScreenWakeLock,coachScreenNeedsWake} from '../lib/coaching/coach-screen-wake-lock.mjs'
const turn=()=>new Promise(resolve=>setImmediate(resolve))
const sentinel=()=>({released:false,releases:0,release(){this.releases++;this.released=true;return Promise.resolve()}})
test('voice and quiet listening hold screen; explicit pause releases; resume reacquires',async()=>{
 const documentLike={visibilityState:'visible'}, locks=[]
 const navigatorLike={wakeLock:{request:async type=>{assert.equal(type,'screen');const lock=sentinel();locks.push(lock);return lock}}}
 const c=createCoachScreenWakeLock({navigatorLike,documentLike})
 for(const phase of ['speaking','listening','thinking','listening'])c.setActive(coachScreenNeedsWake(phase))
 await turn()
 assert.equal(locks.length,1)
 c.setActive(coachScreenNeedsWake('paused'));assert.equal(locks[0].releases,1)
 c.setActive(true);await turn();assert.equal(locks.length,2)
 c.release();c.release();assert.equal(locks[1].releases,1)
})
test('late wake lock grant after pause is released, and cannot steal a newer lock',async()=>{
 const documentLike={visibilityState:'visible'}, resolvers=[]
 const c=createCoachScreenWakeLock({documentLike,navigatorLike:{wakeLock:{request:()=>new Promise(resolve=>resolvers.push(resolve))}}})
 c.setActive(true);c.release();c.setActive(true)
 const old=sentinel(),fresh=sentinel()
 resolvers[1](fresh);resolvers[0](old);await turn()
 assert.equal(old.releases,1);assert.equal(fresh.releases,0)
 c.release();assert.equal(fresh.releases,1)
})
test('hidden, denied or unsupported APIs never request repeatedly or break a call',async()=>{
 const documentLike={visibilityState:'hidden'};let requests=0
 const c=createCoachScreenWakeLock({documentLike,navigatorLike:{wakeLock:{request:()=>{requests++;return Promise.reject(Error('denied'))}}}})
 c.setActive(true);assert.equal(requests,0)
 documentLike.visibilityState='visible'
 for(let i=0;i<20;i++)c.setActive(true)
 await turn();assert.equal(requests,1)
 c.release();c.setActive(true);await turn();assert.equal(requests,2)
 assert.doesNotThrow(()=>createCoachScreenWakeLock({documentLike}).setActive(true))
})
test('OS release is respected, with no automatic reacquire loop',async()=>{
 const documentLike={visibilityState:'visible'}, lock=sentinel();let requests=0
 const c=createCoachScreenWakeLock({documentLike,navigatorLike:{wakeLock:{request:async()=>{requests++;return lock}}}})
 c.setActive(true);await turn()
 lock.released=true;c.setActive(true);c.setActive(true)
 assert.equal(requests,1)
 c.release();assert.equal(lock.releases,0)
})
test('hide during pending request releases the late sentinel even before pause callback',async()=>{
 const documentLike={visibilityState:'visible'};let resolve
 const c=createCoachScreenWakeLock({documentLike,navigatorLike:{wakeLock:{request:()=>new Promise(r=>{resolve=r})}}})
 c.setActive(true);documentLike.visibilityState='hidden'
 const lock=sentinel();resolve(lock);await turn()
 assert.equal(lock.releases,1);c.release()
})
test('both existing runtimes hold only active calls and preserve hidden-page privacy',()=>{
 for(const p of ['components/anti-stress-native-rehearsal.jsx','components/my-coach-gemini-live.jsx']){
  const source=readFileSync(new URL('../'+p,import.meta.url),'utf8')
  assert.match(source,/createCoachScreenWakeLock\(\{navigatorLike:navigator,documentLike:document\}\)/)
  assert.match(source,/screenWakeLock\?\.setActive\(coachScreenNeedsWake/)
  assert.match(source,/screenWakeLock\?\.release\(\)/)
  assert.match(source,/visibilityState==='hidden'\)(?:r\.park\(\{keepPractice:|pauseSession\(\))/)
 }
})
