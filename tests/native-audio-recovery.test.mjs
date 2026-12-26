import test from 'node:test'
import assert from 'node:assert/strict'
import {bindNativeAudioRecovery} from '../lib/coaching/native-audio-recovery.mjs'
class Context extends EventTarget {
 state='interrupted'
 change(state){this.state=state;this.dispatchEvent(new Event('statechange'))}
}
test('buffers the final audio chunk during interruption and schedules it on recovery without more packets',()=>{
 const c=new Context();let queued=1;let scheduled=0
 const p={get playing(){return queued>0},resume(){scheduled+=queued;queued=0}}
 const unbind=bindNativeAudioRecovery(c,p,{active:()=>true,onError:()=>assert.fail()})
 c.change('interrupted');assert.equal(scheduled,0)
 c.change('running');assert.equal(scheduled,1)
 c.change('running');assert.equal(scheduled,1)
 unbind()
})
test('refuses paused, stale, closed and disposed recovery',()=>{
 const c=new Context();let active=false,schedules=0
 const p={playing:true,resume(){schedules++}}
 const unbind=bindNativeAudioRecovery(c,p,{active:()=>active,onError:()=>assert.fail()})
 c.change('running');assert.equal(schedules,0)
 active=true;c.change('suspended');c.change('closed');assert.equal(schedules,0)
 unbind();unbind();c.change('running');assert.equal(schedules,0)
})
test('uses existing playback error path and needs no statechange API on unsupported platform',()=>{
 const c=new Context();let errors=0
 const p={playing:true,resume(){throw new Error('fake')}};const options={active:()=>true,onError:()=>errors++}
 bindNativeAudioRecovery(c,p,options)
 c.change('running');assert.equal(errors,1)
 assert.doesNotThrow(bindNativeAudioRecovery({},p,options))
})

import {GeminiLivePcmPlayer} from '../lib/coaching/gemini-live-transport.mjs'
function audioContext(){
 const c=new Context();c.currentTime=10;c.destination={};c.starts=[]
 c.createBuffer=(_channels,count,rate)=>({duration:count/rate,getChannelData:()=>new Float32Array(count)})
 c.createBufferSource=()=>({connect(){},disconnect(){},stop(){},start:ms=>c.starts.push(ms)})
 return c
}
const audio=Buffer.alloc(2400).toString('base64')
test('real native PCM player schedules a last chunk after suspended audio recovers',()=>{
 const ctx=audioContext();const p=new GeminiLivePcmPlayer(ctx,{bufferDuringInterruption:true})
 bindNativeAudioRecovery(ctx,p,{active:()=>true,onError:()=>assert.fail()})
 assert.equal(p.append(audio),true);assert.equal(ctx.starts.length,0)
 ctx.change('running');assert.equal(ctx.starts.length,1)
 assert.ok(ctx.starts[0]>ctx.currentTime)
})
test('real player keeps legacy rejection, bounded native queue, closed rejection and hard clear',()=>{
 const ctx=audioContext();assert.equal(new GeminiLivePcmPlayer(ctx).append(audio),false)
 const p=new GeminiLivePcmPlayer(ctx,{bufferDuringInterruption:true})
 for(let i=0;i<50;i++)assert.equal(p.append(audio),true)
 assert.equal(p.append(audio),false)
 p.stop();ctx.change('closed');assert.equal(p.append(audio),false)
 ctx.change('running');p.resume();assert.equal(ctx.starts.length,0)
})
