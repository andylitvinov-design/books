import test from 'node:test'
import assert from 'node:assert/strict'
import {connectSimliAvatar} from '../lib/coaching/live-avatar-renderers.mjs'

const drain=async()=>{for(let i=0;i<30;i++)await Promise.resolve()}
function clock(){
  let id=0,time=0
  const tasks=new Map()
  return {tasks,scheduleTimer(fn,ms){tasks.set(++id,{fn,due:time+ms});return id},cancelTimer(key){tasks.delete(key)},advance(ms){
    const end=time+ms
    for(;;){const next=[...tasks].sort((a,b)=>a[1].due-b[1].due)[0];if(!next||next[1].due>end)break;tasks.delete(next[0]);time=next[1].due;next[1].fn()}
    time=end
  }}
}
class Media extends EventTarget{
  #muted=false
  get muted(){return this.#muted}
  set muted(value){this.#muted=value}
  paused=true
  readyState=0
  calls=0
  failures=0
  async play(){
    this.calls++;assert.equal(this.muted,true)
    if(this.calls<=this.failures)throw Object.assign(Error('competing playback'),{name:'AbortError'})
    this.paused=false;this.dispatchEvent(new Event('playing'))
  }
  pause(){this.paused=true}
}
function fixture(failures){
  const video=new Media(),audio=new Media(),timer=clock(),controller=new AbortController()
  video.failures=failures
  let starts=0,stops=0,rejectStart
  class Client{
    start(){starts++;return new Promise((resolve,reject)=>{rejectStart=reject;video.addEventListener('playing',resolve,{once:true})})}
    async stop(){stops++;rejectStart(Error('stopped'))}
  }
  const connecting=connectSimliAvatar({sdk:{SimliClient:Client,LogLevel:{ERROR:1}},sessionToken:'synthetic',video,audio,silentOutput:true,signal:controller.signal,...timer})
  let outcome='pending',renderer
  void connecting.then(value=>{renderer=value;outcome='connected'},error=>{outcome=error.message})
  video.readyState=2
  video.dispatchEvent(new Event('loadedmetadata'))
  video.dispatchEvent(new Event('canplay'))
  return {video,audio,timer,controller,connecting,get outcome(){return outcome},get renderer(){return renderer},get starts(){return starts},get stops(){return stops}}
}
async function cleanup(f){
  f.controller.abort();await drain();f.timer.advance(0);await drain()
  await f.connecting.catch(()=>{})
}
test('Caesar retries a transient muted play rejection without a new SDK start or audio output',async()=>{
  const f=fixture(1)
  try{
    await drain();assert.equal(f.video.calls,1);assert.equal(f.outcome,'pending')
    f.timer.advance(249);await drain();assert.equal(f.video.calls,1)
    f.timer.advance(1);await drain()
    assert.equal(f.video.calls,2);assert.equal(f.outcome,'connected')
    assert.equal(f.starts,1);assert.equal(f.audio.calls,0)
    assert.equal(f.timer.tasks.size,0)
  }finally{await cleanup(f)}
})
test('Caesar abort cancels a scheduled local playback retry',async()=>{
  const f=fixture(1)
  await drain();assert.equal(f.video.calls,1)
  await cleanup(f);f.timer.advance(1000);await drain()
  assert.equal(f.outcome,'AVATAR_CANCELLED');assert.equal(f.video.calls,1)
  assert.equal(f.starts,1);assert.equal(f.stops,1);assert.equal(f.timer.tasks.size,0)
})
test('Caesar caps local playback retries and leaves existing startup timeout in control',async()=>{
  const f=fixture(99)
  try{
    await drain()
    for(let i=0;i<5;i++){f.timer.advance(250);await drain()}
    f.video.dispatchEvent(new Event('canplay'));await drain()
    assert.equal(f.video.calls,3);assert.equal(f.outcome,'pending')
    assert.equal(f.starts,1);assert.equal(f.audio.calls,0);assert.equal(f.timer.tasks.size,0)
  }finally{await cleanup(f)}
})
