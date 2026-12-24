import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createProfilePracticePlayback} from '../lib/coaching/profile-practice-playback.mjs'
const source='https://example.invalid/immutable-ru-video.mp4'
function fixture(){
 let seq=0,timers=new Map(),errors=[],requests=[],promises=[]
 const el={attribute:null,currentSrc:'',paused:true,error:null,muted:true,
  getAttribute(){return this.attribute},removeAttribute(){this.attribute=null},
  set src(v){this.attribute=v;this.currentSrc=v;this.error=null;requests.push(v)},
  pause(){this.paused=true},load(){this.currentSrc='';this.error=null},
  play(){return new Promise((resolve,reject)=>promises.push({resolve,reject}))}}
 const c=createProfilePracticePlayback({onError:v=>errors.push(v),schedule:(fn,ms)=>{assert.equal(ms,12000);timers.set(++seq,fn);return seq},cancel:id=>timers.delete(id)})
 return {c,el,errors,requests,promises,timers,timeout(){assert.equal(timers.size,1);[...timers.values()][0]()}}
}
test('hung first Play expires, shows explicit retry; no extra fetch before another tap',async()=>{
 const f=fixture();assert.equal(f.c.start(f.el,source),true);assert.equal(f.c.start(f.el,source),false)
 assert.deepEqual(f.requests,[source]);f.timeout();assert.equal(f.el.attribute,null);assert.equal(f.errors.at(-1),true)
 assert.deepEqual(f.requests,[source]);assert.equal(f.c.start(f.el,source),true)
 assert.deepEqual(f.requests,[source,source]);assert.equal(f.errors.at(-1),false)
 f.promises[0].reject(Object.assign(Error('old'),{name:'AbortError'}));await Promise.resolve()
 assert.equal(f.errors.at(-1),false);assert.equal(f.el.attribute,source)
 f.el.paused=false;f.c.playing(f.el);assert.equal(f.timers.size,0)
})
test('stop on leaving invalidates pending requests and late media events; retry stays same source',async()=>{
 const f=fixture();f.c.start(f.el,source);f.c.stop();f.promises[0].reject(Error('old'));await Promise.resolve()
 assert.equal(f.el.attribute,null);assert.equal(f.el.paused,true);assert.equal(f.timers.size,0)
 assert.deepEqual(f.errors,[false])
 f.c.mediaError(f.el);assert.deepEqual(f.errors,[false])
 f.c.start(f.el,source);f.el.error={code:4};f.c.mediaError(f.el);assert.equal(f.errors.at(-1),true)
 assert.deepEqual(f.requests,[source,source])
})
test('actual profile tile invokes the bounded lifecycle only on explicit play and disposes on visibility/exit',()=>{
 const s=readFileSync(new URL('../components/my-coach-social-profile.jsx',import.meta.url),'utf8')
 const tile=s.slice(s.indexOf('function ProfilePracticeTile'),s.indexOf('export default function MyCoachSocialProfile'))
 assert.match(tile,/createProfilePracticePlayback\(\{onError:setError\}\)/)
 assert.match(tile,/controller.current.start\(video.current,item.src\)/)
 assert.match(tile,/onPlaying=\{event=>controller.current.playing\(event.currentTarget\)\}/)
 assert.match(tile,/onError=\{event=>controller.current.mediaError\(event.currentTarget\)\}/)
 assert.match(tile,/if\(!open\)\{controller.current.stop\(\)/)
 assert.match(tile,/error\?c.retry:c.play/)
 assert.match(tile,/visibilitychange/)
})

test('old resolved play and stale ended event cannot settle a newer pending attempt',async()=>{
 const f=fixture();f.c.start(f.el,source);f.timeout();f.c.start(f.el,source)
 f.el.paused=false;f.promises[0].resolve();await Promise.resolve()
 assert.equal(f.timers.size,1);assert.equal(f.c.ended(f.el),false)
 f.c.playing(f.el);assert.equal(f.timers.size,0)
 f.el.ended=true;assert.equal(f.c.ended(f.el),true);assert.equal(f.el.attribute,null)
})
