import test from 'node:test'
import assert from 'node:assert/strict'
import {GeminiLivePcmResampler as Resampler} from '../lib/coaching/gemini-live-transport.mjs'
function reference(rate){
 let offset=0,previous=null
 return {push(frame){
  const stride=rate/16000,extended=new Float32Array(frame.length+1)
  extended[0]=previous===null?frame[0]:previous;extended.set(frame,1)
  let pos=offset;const samples=[]
  while(pos<frame.length){const before=Math.floor(pos),f=pos-before,sample=extended[before]*(1-f)+extended[before+1]*f
   samples.push(Number.isFinite(sample)?Math.max(-1,Math.min(1,sample)):0);pos+=stride}
  offset=pos-frame.length;previous=frame[frame.length-1]
  const out=new Uint8Array(samples.length*2),view=new DataView(out.buffer)
  for(let i=0;i<samples.length;i++)view.setInt16(i*2,Math.round(samples[i]<0?samples[i]*32768:samples[i]*32767),true)
  return {out,offset,previous}
 }}
}
test('integer and fractional PCM rates preserve reference bytes, exact buffer length and streaming phase',()=>{
 let seed=93174
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(const rate of [16000,16000.000001,16000.5,22050,32000,44100,48000,88200,96000,192000]){
  const p=new Resampler(rate),ref=reference(rate)
  for(let j=0;j<250;j++){
   const size=j<8?j+1:j%71===0?16384:1+Math.floor(rand()*4096)
   const frame=Float32Array.from({length:size},()=>rand()*2.8-1.4)
   if(j%31===0)frame[0]=NaN;if(j%47===0)frame[size-1]=Infinity
   const actual=p.push(frame),expected=ref.push(frame)
   assert.deepEqual(actual,expected.out,rate+' frame '+j)
   assert.equal(actual.byteLength,actual.buffer.byteLength)
   assert.equal(p.offset,expected.offset);assert.ok(Object.is(p.previous,expected.previous))
  }
 }
})
test('invalid rates and frames still fail closed; empty high-rate output has an exact zero-byte buffer',()=>{
 for(const rate of [NaN,15999,192001])assert.throws(()=>new Resampler(rate),/GEMINI_LIVE_SAMPLE_RATE_INVALID/)
 const p=new Resampler(192000)
 for(const frame of [null,[],new Float32Array(0),new Float32Array(16385)])assert.throws(()=>p.push(frame),/GEMINI_LIVE_FRAME_INVALID/)
 assert.equal(p.push(new Float32Array([.5])).byteLength,2)
 const empty=p.push(new Float32Array([-.5]));assert.equal(empty.byteLength,0);assert.equal(empty.buffer.byteLength,0)
})
