import test from 'node:test'
import assert from 'node:assert/strict'
import {NativeDuplexCapture,NativeBargeFence} from '../lib/coaching/native-duplex-capture.mjs'
import {GeminiLiveEchoReference} from '../lib/coaching/gemini-live-echo.mjs'
import {CoachLivePcmPace} from '../lib/coaching/coach-live-output.mjs'
const chunk=(n,extras={})=>({samples:new Float32Array([n]),level:n,frameMs:40,blocked:true,audible:true,echoRecent:true,...extras})
test('normal listening forwards the first frame immediately',()=>{const d=new NativeDuplexCapture();const s=chunk(.008,{blocked:false});assert.equal(d.sample(s).frames[0].samples,s.samples)})
test('dominant speaker echo is never admitted and does not duck',()=>{const d=new NativeDuplexCapture();for(let i=0;i<20;i++)assert.deepEqual(d.sample(chunk(.06,{residual:.003})),{action:null,frames:[]})})
test('unmatched echo or short incidental sound never changes playback or uploads',()=>{const d=new NativeDuplexCapture();for(let i=0;i<50;i++){assert.deepEqual(d.sample(chunk(.05)),{action:null,frames:[]});assert.deepEqual(d.sample(chunk(.03,{residual:.025})),{action:null,frames:[]});for(let j=0;j<2;j++)assert.deepEqual(d.sample(chunk(.001,{residual:.001})),{action:null,frames:[]})}})
test('strong sustained independent voice cuts within 120 ms and retains first frame',()=>{const d=new NativeDuplexCapture();const first=chunk(.04,{residual:.035});assert.equal(d.sample(first).action,null);assert.deepEqual(d.sample(chunk(.04,{residual:.035})),{action:null,frames:[]});const cut=d.sample(chunk(.04,{residual:.035}));assert.equal(cut.action,'interrupt');assert.equal(cut.frames.length,3);assert.equal(cut.frames[0].samples,first.samples);assert.equal(d.sample(chunk(.004,{residual:.004})).frames.length,1)})
test('speech during silent model generation cuts promptly without a speaker probe',()=>{const d=new NativeDuplexCapture();assert.equal(d.sample(chunk(.03,{audible:false,echoRecent:false})).action,null);assert.equal(d.sample(chunk(.03,{audible:false,echoRecent:false})).action,'interrupt')})
test('post-playback human speech does not wait for entire fixed tail',()=>{const d=new NativeDuplexCapture();for(let i=0;i<3;i++)assert.equal(d.sample(chunk(.025,{audible:false,residual:.024})).frames.length,0);assert.equal(d.sample(chunk(.025,{audible:false,residual:.024})).action,'interrupt')})
test('after a confirmed interruption correlated echo becomes silence',()=>{const d=new NativeDuplexCapture();for(let i=0;i<6;i++)d.sample(chunk(.03,{residual:.028}));const r=d.sample(chunk(.06,{residual:.002}));assert.equal(r.frames[0].level,0);assert.deepEqual([...r.frames[0].samples],[0])})
test('old packets and cancellation boundary cannot erase the new input',()=>{const f=new NativeBargeFence();f.interrupt(true);const inputTranscription={text:'Подождите'};assert.deepEqual(f.filter({inputTranscription,modelTurn:{},outputTranscription:{text:'old'}},{audio:['old'],output:'old'}),{inputTranscription});assert.deepEqual(f.filter({interrupted:true,turnComplete:true,inputTranscription},{interrupted:true,turnComplete:true,audio:[]}),{inputTranscription});assert.deepEqual(f.filter({turnComplete:true},{turnComplete:true,audio:[]}),{});const fresh={outputTranscription:{text:'Слушаю'}};assert.equal(f.filter(fresh,{audio:['fresh'],output:'Слушаю'}),fresh);assert.equal(f.filter({turnComplete:true},{turnComplete:true,audio:[]}).turnComplete,true)})
test('when provider generation already completed, new reply needs no old acknowledgement',()=>{const f=new NativeBargeFence();f.interrupt(false);const fresh={modelTurn:{parts:[]}};assert.equal(f.filter(fresh,{audio:['new']}),fresh)})
test('reset discards buffered microphone onset and fence',()=>{const d=new NativeDuplexCapture();d.sample(chunk(.03,{residual:.028}));d.reset();assert.equal(d.sample(chunk(.03,{residual:.028})).action,null);assert.equal(d.probing,true);const f=new NativeBargeFence();f.interrupt(true);f.reset();const x={turnComplete:true};assert.equal(f.filter(x,{turnComplete:true,audio:[]}),x)})

test('a validated new tool response permits a deliberate silent completion',()=>{const f=new NativeBargeFence();f.interrupt(true);f.markFresh();assert.equal(f.awaitFresh,true);f.filter({interrupted:true},{interrupted:true,audio:[]});f.markFresh();const x={turnComplete:true};assert.equal(f.filter(x,{turnComplete:true,audio:[]}),x)})
test('separate fresh input permits its genuine silent completion, not an empty old boundary',()=>{const f=new NativeBargeFence();f.interrupt(true);f.filter({turnComplete:true},{turnComplete:true,audio:[]});assert.deepEqual(f.filter({turnComplete:true},{turnComplete:true,audio:[]}),{});const input={inputTranscription:{text:'Дайте подумать'}};assert.deepEqual(f.filter(input,{input:'Дайте подумать',audio:[]}),input);const end={turnComplete:true};assert.equal(f.filter(end,{turnComplete:true,audio:[]}),end)})

test('quiet gap in cancelled acoustic tail does not interrupt again',()=>{const d=new NativeDuplexCapture();for(let i=0;i<6;i++)d.sample(chunk(.03,{residual:.028}));for(let i=0;i<6;i++)assert.equal(d.sample(chunk(.002,{residual:.002})).action,null);for(let i=0;i<6;i++)assert.equal(d.sample(chunk(.03,{residual:.028})).action,null);assert.equal(d.sample(chunk(.03,{blocked:false})).frames.length,1)})

test('persistent contaminated residual cannot cut without clean human evidence',()=>{const d=new NativeDuplexCapture();for(let i=0;i<30;i++)assert.deepEqual(d.sample(chunk(.05,{residual:.018})),{action:null,frames:[]});assert.deepEqual(d.sample(chunk(.05)),{action:null,frames:[]});d.reset();for(let i=0;i<3;i++)assert.equal(d.sample(chunk(.025,{residual:.024,audible:false})).action,null);const r=d.sample(chunk(.025,{residual:.024,audible:false}));assert.equal(r.action,'interrupt');assert.equal(r.frames.length,4)})

test('moderate clean voice cuts within 160 ms, weak overlap never cuts by elapsed time alone',()=>{const clean=new NativeDuplexCapture();for(let i=0;i<3;i++)assert.equal(clean.sample(chunk(.04,{residual:.028})).action,null);assert.equal(clean.sample(chunk(.04,{residual:.028})).action,'interrupt');const weak=new NativeDuplexCapture();for(let i=0;i<20;i++)assert.equal(weak.sample(chunk(.05,{residual:.018})).action,null)})
test('short loud noise cannot use fast path across an echo-only gap',()=>{const d=new NativeDuplexCapture();for(let i=0;i<3;i++){assert.equal(d.sample(chunk(.05,{residual:.045})).action,null);for(let j=0;j<2;j++)assert.equal(d.sample(chunk(.05,{residual:.002})).action,null)}assert.equal(d.admitted,false)})

// Deterministic wideband PCM: delayed speaker audio, not real microphone data.
function syntheticPcm(length,seed){let s=seed;return Float32Array.from({length},()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s/4294967296-.5)*.2})}
test('late mobile speaker feedback remains protected and correlated through the acoustic tail',()=>{
 const ref=new GeminiLiveEchoReference(),speaker=syntheticPcm(3000,19)
 ref.schedule(speaker,0,3000)
 const mic=Float32Array.from(speaker.subarray(1704,1800),x=>x*.8)
 assert.ok(ref.residualLevel(mic,3000,1)<.003)
 assert.equal(ref.recent(1.4),true)
 assert.equal(ref.recent(1.66),false)
})
for(const caller of [false,true])test('silent microphone before delayed room reflections, caller='+caller,()=>{
 const ref=new GeminiLiveEchoReference(),d=new NativeDuplexCapture(),speaker=syntheticPcm(6000,37)
 ref.schedule(speaker,0,3000)
 // The speaker was already playing during eight silent microphone blocks.
 // None of its four delayed paths dominates the earliest mixed samples.
 const paths=[[768,.45],[778,.42],[787,.34],[801,.30]]
 let cut=null
 for(let i=0;i<25;i++){
  const samples=Float32Array.from({length:96},(_,j)=>{
   const person=caller&&i>=8 ? .22*Math.sin(2*Math.PI*375*j/3000) : 0
   return paths.reduce((sum,[delay,gain])=>sum+(speaker[i*96+j-delay]||0)*gain,person)
  })
  const level=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length)
  const residual=ref.residualLevel(samples,3000,(i+1)*.032)
  const r=d.sample({samples,level,residual,frameMs:32,blocked:true,audible:true,echoRecent:true,weakSpeech:ref.weakSpeech})
  if(r.action==='interrupt'){cut=i;break}
  assert.equal(r.frames.length,0)
 }
 assert.equal(cut,caller?11:null)
})
test('a loud pre-playback capture cannot grant trust to unrelated sound once speaker starts',()=>{
 const ref=new GeminiLiveEchoReference(),speaker=syntheticPcm(3000,71),mic=syntheticPcm(96,8)
 ref.schedule(speaker,.2,3000)
 assert.ok(ref.residualLevel(mic,3000,.05)>.012)
 assert.equal(ref.residualLevel(mic,3000,.4),null)
})
test('contaminated tail cannot cut even if a few frames appear clean',()=>{
 const d=new NativeDuplexCapture()
 for(let i=0;i<12;i++){
  assert.equal(d.sample(chunk(.05,{audible:false,residual:.018})).action,null)
  assert.equal(d.sample(chunk(.05,{audible:false,residual:.04})).action,null)
 }
})

test('calibrated coherent weak residual can cut without uploading contaminated onset',()=>{
 const d=new NativeDuplexCapture()
 for(let i=0;i<5;i++)assert.equal(d.sample(chunk(.05,{residual:.018,weakSpeech:true})).action,null)
 assert.deepEqual(d.sample(chunk(.05,{residual:.018,weakSpeech:true})),{action:'interrupt',frames:[]})
 assert.deepEqual(d.sample(chunk(.05,{residual:.002})),{action:null,frames:[]})
 assert.equal(d.sample(chunk(.025,{residual:.024,audible:false})).action,'onset')
})

test('scattered weak residuals never combine across echo, unknown audio or unconfirmed overlap',()=>{
 for(const residual of [.001,null,.015]){
  const d=new NativeDuplexCapture()
  for(let i=0;i<24;i++){
   const partial=i%3!==2
   const r=d.sample(chunk(.05,{residual:partial ? .018 : residual,weakSpeech:partial}))
   assert.deepEqual(r,{action:null,frames:[]})
  }
 }
})

test('a stray clean frame before a mixed interruption cannot provide microphone evidence',()=>{
 const d=new NativeDuplexCapture()
 d.sample(chunk(.04,{residual:.038}))
 const weak=chunk(.05,{residual:.018,weakSpeech:true})
 for(let i=0;i<5;i++)assert.equal(d.sample(weak).action,null)
 assert.deepEqual(d.sample(weak),{action:'interrupt',frames:[]})
 assert.deepEqual(d.sample(chunk(.05,{residual:.002})),{action:null,frames:[]})
 const onset=chunk(.03,{residual:.028,audible:false})
 const r=d.sample(onset)
 assert.equal(r.action,'onset')
 assert.equal(r.frames[0].samples,onset.samples)
})

test('clean interruption forwards only the continuous onset after an echo gap',()=>{
 const d=new NativeDuplexCapture()
 d.sample(chunk(.04,{residual:.038}))
 d.sample(chunk(.04,{residual:.001}))
 const voice=Array.from({length:3},()=>chunk(.03,{residual:.028}))
 const result=voice.map(f=>d.sample(f)).at(-1)
 assert.equal(result.action,'interrupt')
 assert.equal(result.frames.length,3)
 voice.forEach((v,i)=>assert.equal(result.frames[i].samples,v.samples))
})

test('a new clear voice keeps its entire onset despite earlier unconfirmed overlap',()=>{
 const d=new NativeDuplexCapture()
 for(let i=0;i<9;i++)assert.equal(d.sample(chunk(.05,{residual:.014})).action,null)
 const first=chunk(.05,{residual:.046})
 assert.equal(d.sample(first).action,null)
 assert.equal(d.sample(chunk(.05,{residual:.046})).action,null)
 const r=d.sample(chunk(.05,{residual:.046}))
 assert.equal(r.action,'interrupt')
 assert.equal(r.frames[0].samples,first.samples)
})

test('a contaminated acoustic tail does not count towards the silent generation threshold',()=>{
 const d=new NativeDuplexCapture()
 for(let i=0;i<4;i++)assert.equal(d.sample(chunk(.05,{residual:.014,audible:false})).action,null)
 const voice=chunk(.05,{audible:false,echoRecent:false})
 assert.equal(d.sample(voice).action,null)
 assert.equal(d.sample(voice).action,'interrupt')
})

// Deterministic scheduled PCM at 24 kHz and 32 ms capture blocks at 48 kHz.
// The acoustic paths match the separate real-component playback fixtures.
function scheduledVoice(t){
 if(t<.035||t>=2.035)return 0
 t-=.035
 const p=2*Math.PI*(171*t+13*t*t)
 return (.65+.25*Math.sin(2*Math.PI*4*t))*(.22*Math.sin(p)+.09*Math.sin(3*p)+.04*Math.sin(5*p))
}
// An AEC-clean mic can begin a different sentence on a harmonic of the
// coach. A single ambiguous frame is withheld, not evidence for the entire
// phrase. No room impulse or speaker waveform is present on this mic.
for(const fundamental of [198,222])test('independent speech after a one-frame vowel match on a quiet route at '+fundamental+' Hz',()=>{
 const ref=new GeminiLiveEchoReference(),duplex=new NativeDuplexCapture()
 const speaker=Float32Array.from({length:96000},(_,i)=>{
  const t=i/48000,p=2*Math.PI*(90*t+10*t*t)
  return fundamental===198?scheduledVoice(t):.10*Math.sin(p)+.10*Math.sin(2*p)+.065*Math.sin(3*p)
 })
 ref.schedule(speaker,0,48000)
 let cut=null
 for(let i=0;i<44;i++){
  const samples=Float32Array.from({length:1536},(_,j)=>{
   const t=(i*1536+j)/48000-1
   if(t<0)return 0
   const p=2*Math.PI*(fundamental*t+150*t*t)
   return .08*Math.sin(p)+.025*Math.sin(2*p)
  })
  const level=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length)
  const residual=ref.residualLevel(samples,48000,(i+1)*.032)
  const r=duplex.sample({samples,level,residual,frameMs:32,blocked:true,audible:true,echoRecent:true,weakSpeech:ref.weakSpeech})
  if(r.action==='interrupt'){cut=(i+1)*32;assert.ok(r.frames.length>0);break}
  assert.equal(r.frames.length,0)
 }
 assert.ok(cut!==null&&cut>=1120&&cut<=1320,'independent voice must interrupt after a clean onset')
})

function waveformCase(scenario){
 const ref=new GeminiLiveEchoReference(),duplex=new NativeDuplexCapture()
 const speaker=Float32Array.from({length:48000},(_,i)=>scheduledVoice(i/24000+.035))
 ref.schedule(speaker,.035,24000)
 let cut=null,voiced=[]
 for(let i=0;i<75;i++){
  const time=i*.032
  const paths=scenario==='noecho'?[]:scenario==='room'||scenario==='roomonly'?[[.07,.48],[.079,.155],[.093,.085]]:scenario==='late'?[[.43,.48]]:[[.07,.48]]
  const human=scenario==='noecho'&&i<9?[.1,320]:i>=18&&i<42&&['quiet','room'].includes(scenario)?[.025,i===18?1125:scenario==='room'?625:375]:scenario==='sneeze'&&i>=12&&i<18?[.28,750+(i-12)*50]:[0,0]
  const samples=Float32Array.from({length:1536},(_,j)=>paths.reduce((sum,[delay,gain])=>sum+gain*(cut!==null&&time+j/48000-delay>=cut*.032?0:scheduledVoice(time+j/48000-delay)),0)+human[0]*Math.sin(2*Math.PI*human[1]*j/48000))
  const end=time+.032,residual=ref.residualLevel(samples,48000,end),level=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length)
  const result=duplex.sample({samples,level,residual,frameMs:32,blocked:cut===null||ref.recent(end),audible:cut===null,echoRecent:ref.recent(end),weakSpeech:ref.weakSpeech})
  if(result.action==='interrupt'&&cut===null){cut=i+1;ref.confirmHumanCut(end);ref.stop(end)}
  if(result.frames.some(x=>x.level>.012))voiced.push(i)
 }
 return {cut,voiced}
}
for(const scenario of ['echo','roomonly','late','sneeze'])test('speaker-only or brief noise never cuts: '+scenario,()=>{
 const result=waveformCase(scenario)
 assert.equal(result.cut,null);assert.deepEqual(result.voiced,[])
})
for(const scenario of ['quiet','room'])test('quiet independent waveform interrupts and continues after the actual echo tail: '+scenario,()=>{
 const result=waveformCase(scenario)
 assert.ok(result.cut!==null&&result.cut>=19&&result.cut<=30)
 assert.ok(result.voiced.length>0&&result.voiced[0]>=result.cut&&result.voiced[0]<42)
})
test('the same independent waveform continues through the speaker lead-in',()=>{
 const result=waveformCase('noecho')
 assert.ok(result.cut!==null&&result.cut<=5);assert.ok(result.voiced.length>0)
})

// Reproduce the actual player time tags and PCM16 quantization across TWO
// replies. The second turn's mixed residual can be near, but not identical
// to the subsequent clean caller's shape after the room tail decays.
function repeatedRoomCase(rate,mode){
 const ref=new GeminiLiveEchoReference(),duplex=new NativeDuplexCapture()
 const paths=[[.07,.48],[.079,.155],[.093,.085]]
 const pcm=Float32Array.from({length:48000},(_,i)=>Math.round(32767*scheduledVoice(i/24000+.035))/32768)
 const replies=[];let now=0,cut=null,accepted=[],cuts=0
 function schedule(){
  const start=now+.035
  for(let i=0;i<4;i++)ref.schedule(pcm.subarray(i*12000,(i+1)*12000),start+i*.5,24000)
  replies.push({start,end:start+2,cut:null})
 }
 function block(amp=0,frequency=0){
  const audio=Float32Array.from({length:Math.round(rate*.032/128)*128},(_,i)=>{
   let value=amp*Math.sin(2*Math.PI*frequency*i/rate)
   for(const [delay,gain] of paths){
    const t=now+i/rate-delay
    const reply=replies.find(p=>t>=p.start&&t<Math.min(p.end,p.cut??Infinity))
    if(reply)value+=gain*pcm[Math.min(47999,Math.floor((t-reply.start)*24000))]
   }
   return value
  })
  now+=audio.length/rate
  const audible=replies.some(p=>now<p.end&&p.cut===null),recent=ref.recent(now)
  const level=Math.sqrt(audio.reduce((sum,x)=>sum+x*x,0)/audio.length)
  const residual=recent?ref.residualLevel(audio,rate,now):null
  const result=duplex.sample({samples:audio,level,residual,frameMs:audio.length/rate*1000,blocked:audible||recent,audible,echoRecent:recent,weakSpeech:ref.weakSpeech})
  if(result.action==='interrupt'&&audible){
   cuts++;cut=now;ref.confirmHumanCut(now);ref.stop(now);replies.at(-1).cut=now
  }
  for(const frame of result.frames.filter(f=>f.level>.012)){
   let sine=0,cosine=0
   for(let i=0;i<frame.samples.length;i++){
    const phase=2*Math.PI*625*i/rate
    sine+=frame.samples[i]*Math.sin(phase);cosine+=frame.samples[i]*Math.cos(phase)
   }
   accepted.push({at:now,amplitude:2*Math.hypot(sine,cosine)/frame.samples.length})
  }
 }
 schedule();for(let i=0;i<75;i++)block()
 assert.equal(cuts,0);assert.equal(accepted.length,0)
 schedule();for(let i=0;i<18;i++)block()
 for(let i=0;i<24;i++){
  const amp=mode==='speaker-only'||mode==='silent-after-cut'&&cut!==null?0:.025
  const frequency=mode==='different-after-cut'&&cut!==null?950:i===0?1125:625
  block(amp,frequency)
 }
 return {cut,cuts,accepted}
}
for(const rate of [48000,96000]){
 test('second quiet caller through multiple reflections is admitted at '+rate+' Hz',()=>{
  const r=repeatedRoomCase(rate,'human')
  assert.equal(r.cuts,1)
  assert.ok(r.accepted.length>0)
  assert.ok(r.accepted.every(f=>f.at-r.cut>=.128&&f.amplitude>.012))
  assert.ok(r.accepted[0].at-r.cut<.256)
 })
 for(const mode of ['speaker-only','silent-after-cut','different-after-cut'])test('second room reply never forwards an unproven waveform '+mode+' '+rate+' Hz',()=>{
  const r=repeatedRoomCase(rate,mode)
  assert.equal(r.cuts,mode==='speaker-only'?0:1)
  assert.equal(r.accepted.length,0)
 })
}

// A short vowel crossing the coach's pitch can fit a different part of the
// speaker history in every 32 ms worklet block. Test genuine double talk
// alongside a similarly loud return on one path and a changing room gain.
function shortVoicedOverlap({rate,room,mode,base=185,slope=24,stream}){
 const ref=new GeminiLiveEchoReference(),capture=new NativeDuplexCapture()
 const voice=stream?stream(ref):scheduledVoice
 if(!stream)ref.schedule(Float32Array.from({length:48000},(_,i)=>voice(i/24000)),0,24000)
 const size=rate*.032
 for(let i=0;i<48;i++){
  const input=Float32Array.from({length:size},(_,j)=>{
   const t=(i*size+j)/rate,u=t-1
   const p=2*Math.PI*(base*u+slope*u*u)
   const vowel=mode==='person'&&u>=0&&u<.22 ? .19*Math.sin(p)+.035*Math.sin(2*p) : 0
   const echo=room ? .09*voice(t-.07)+.03*voice(t-.079)+.018*voice(t-.093):0
   if(mode==='late-speaker'&&u>=0)return .78*voice(t-.248)
   if(mode==='louder-room'&&u>=0)return 6*echo
   if(mode==='brief'&&u>=0&&u<.09)return .25*Math.sin(p)+echo
   return vowel+echo
  })
  const level=Math.sqrt(input.reduce((s,v)=>s+v*v,0)/size)
  const residual=ref.residualLevel(input,rate,(i+1)*.032)
  const result=capture.sample({samples:input,level,residual,frameMs:32,blocked:true,audible:true,echoRecent:true,weakSpeech:ref.weakSpeech})
  if(result.action==='interrupt')return {ms:(i+1)*32-1000,frames:result.frames}
  assert.equal(result.frames.length,0)
 }
 return null
}

// At 24 kHz a packet can end partway through a 3 kHz reference sample.
// Merlin's 92% pace produces such boundaries even with regular 20 ms input.
function streamedVoice(packet,percent){
 return ref=>{
  const pace=percent===100?null:new CoachLivePcmPace(percent)
  const raw=Float32Array.from({length:48000},(_,j)=>scheduledVoice(j/24000+.035))
  const pcm=new Float32Array(pace?pace.maxOutputLength(raw.length):raw.length)
  let start=.035,offset=0
  for(let i=0;i<raw.length;i+=packet){
   const input=raw.subarray(i,i+packet),chunk=pace?pace.push(input):input
   ref.schedule(chunk,start,24000)
   pcm.set(chunk,offset);offset+=chunk.length;start+=chunk.length/24000
  }
  return t=>pcm[Math.floor((t-.035)*24000)]||0
 }
}
for(const [packet,percent,base,slope] of [[4801,100,185,24],[480,92,175,-20],[5760,92,175,-20]]){
 test('fractional PCM boundaries preserve short interruptions and reject room echo at '+percent+'% with '+packet+' samples',()=>{
  const options={rate:48000,room:true,base,slope,stream:streamedVoice(packet,percent)}
  const cut=shortVoicedOverlap({...options,mode:'person'})
  assert.ok(cut&&cut.ms>=120&&cut.ms<=220)
  assert.ok(cut.frames.length>=4)
  assert.equal(shortVoicedOverlap({...options,mode:'speaker'}),null)
 })
}
test('fractional packets preserve a real playback gap and do not shift the scheduled tail',()=>{
 const ref=new GeminiLiveEchoReference(),packet=new Float32Array(4801).fill(.08)
 const start=.035,duration=packet.length/24000,gap=.04
 for(let i=0;i<8;i++)ref.schedule(packet,start+i*duration+(i>=4?gap:0),24000)
 const boundary=Math.round((start+4*duration)*3000)
 const end=Math.round((start+8*duration+gap)*3000)
 for(let i=Math.round(start*3000);i<end;i++){
  const silence=i>=boundary&&i<boundary+gap*3000
  assert.equal(ref.at[i],silence?-1:i)
  assert.ok(Number.isFinite(ref.wave[i]))
 }
 assert.equal(ref.recent(end/3000+.649),true)
 assert.equal(ref.recent(end/3000+.651),false)
})
for(const rate of [48000,96000]){
 test('a short independent vowel survives accidental one-block speaker matches at '+rate+' Hz',()=>{
  for(const room of [false,true])for(const [base,slope] of [[185,24],[196,-24]]){
   const cut=shortVoicedOverlap({rate,room,mode:'person',base,slope})
   assert.ok(cut&&cut.ms>=120&&cut.ms<=220)
   assert.ok(cut.frames.length>=4&&cut.frames.every(frame=>frame.level>.04))
  }
 })
 test('volume jumps, a delayed speaker and brief noise alone cannot authorize interruption at '+rate+' Hz',()=>{
  for(const mode of ['late-speaker','louder-room','brief','speaker'])for(const room of [false,true])
   assert.equal(shortVoicedOverlap({rate,room,mode})?.ms,undefined,mode+' room='+room)
 })
}

// The first audible output follows a very quiet, mixed-frequency preamble.
// A caller starts before four speaker-only blocks can calibrate the route.
function firstPhraseOverlap(rate,mode,delay){
 const reference=new GeminiLiveEchoReference(),duplex=new NativeDuplexCapture()
 const hz=24000,block=128*Math.round(rate*.032/128)
 const speaker=Float32Array.from({length:hz},(_,i)=>{
  const t=i/hz,x=2*Math.PI*t
  if(t<.24)return .001*(Math.sin(96*x)+Math.sin(152*x)+Math.sin(194*x)+Math.sin(280*x))
  const a=(215*t+11*t*t)*2*Math.PI
  return .26*Math.sin(a)+.09*Math.sin(3*a)+.035*Math.sin(4*a)
 })
 reference.schedule(speaker,0,hz)
 for(let i=0;i<24;i++){
  const samples=Float32Array.from({length:block},(_,j)=>{
   const t=(i*block+j)/rate,u=t-.356
   const k=Math.round((t-delay)*hz)
   const echo=.11*(speaker[k]||0)+.017*(speaker[k-216]||0)
   const b=2*Math.PI*(143*u+12*u*u)
   const person=.19*Math.sin(b)+.032*Math.sin(2*b)
   if(mode==='noise'&&u>=0&&u<.064)return echo+person
   if(mode==='caller'&&u>=0&&u<.224)return echo+person
   if(mode==='loud'&&u>=0)return echo*6
   return echo
  })
  const level=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/block)
  const at=(i+1)*block/rate
  const residual=reference.residualLevel(samples,rate,at)
  const r=duplex.sample({samples,level,residual,frameMs:block/rate*1000,blocked:true,audible:true,echoRecent:true,weakSpeech:reference.weakSpeech})
  if(r.action==='interrupt'){
   assert.ok(r.frames.length>=4)
   return Math.round(1000*(at-.356))
  }
  assert.equal(r.frames.length,0)
 }
 return null
}
for(const rate of [44100,48000,96000]){
 test('an early caller can interrupt during first-phrase calibration at '+rate+' Hz',()=>{
  for(const delay of [.05,.26,.48]){
   const cut=firstPhraseOverlap(rate,'caller',delay)
   assert.ok(cut>=120&&cut<=220)
   for(const mode of ['speaker','loud','noise'])assert.equal(firstPhraseOverlap(rate,mode,delay),null)
  }
 })
}

for(const path of ['clipped','distant'])test('changing speaker harmonics never accumulate as one quiet caller: '+path,()=>{
 const ref=new GeminiLiveEchoReference(),capture=new NativeDuplexCapture()
 // 32 ms frames. Vary pitch every two frames. A clipped speaker creates
 // harmonics; a distant reflection carries a previous syllable across a gap.
 const pcm=Float32Array.from({length:40*768},(_,i)=>{
  const frame=Math.floor(i/768),alternate=Math.floor(frame/2)%2
  const cycles=path==='clipped'?(frame<10?5:5+alternate):(frame<12?7+alternate:5)
  const gain=path==='clipped'?(frame<10?.10:.54):(frame<9?.34:frame<12?0:.54)
  return gain*Math.sin(2*Math.PI*cycles*(i%768)/768)
 })
 ref.schedule(pcm,0,24000)
 for(let frame=0;frame<36;frame++){
  const samples=Float32Array.from({length:1536},(_,i)=>{
   const delayed=pcm[(frame-3)*768+Math.floor(i/2)]||0
   if(path==='clipped')return .36*.34*Math.tanh(8*delayed)
   return .36*(delayed+.55*(pcm[(frame-15)*768+Math.floor(i/2)]||0))
  })
  const level=Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length)
  const residual=ref.residualLevel(samples,48000,(frame+1)*.032)
  const result=capture.sample({samples,level,residual,frameMs:32,blocked:true,audible:true,echoRecent:true,weakSpeech:ref.weakSpeech})
  assert.equal(result.action,null,'frame '+frame)
  assert.equal(result.frames.length,0)
 }
})

test('a changing quiet caller remains interruptible when the residual is not echo-dominated',()=>{
 const ref=new GeminiLiveEchoReference(),capture=new NativeDuplexCapture()
 // Stable room path, then a separate voiced tone with changing pitch.
 const pcm=Float32Array.from({length:40*768},(_,i)=>{
  return .30*Math.sin(2*Math.PI*5*(i%768)/768)
 })
 ref.schedule(pcm,0,24000)
 for(let frame=0;frame<36;frame++){
  const samples=Float32Array.from({length:1536},(_,i)=>{
   const delayed=pcm[(frame-3)*768+Math.floor(i/2)]||0
   const voice=frame<15?0:.055*Math.sin(2*Math.PI*(7+Math.floor(frame/2)%2)*i/1536)
   return .36*delayed+voice
  })
  const level=Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length)
  const residual=ref.residualLevel(samples,48000,(frame+1)*.032)
  const result=capture.sample({samples,level,residual,frameMs:32,blocked:true,audible:true,echoRecent:true,weakSpeech:ref.weakSpeech})
  if(result.action==='interrupt'){assert.ok(frame>=22&&frame<26);return}
  assert.equal(result.frames.length,0)
 }
 assert.fail('lost changing caller')
})
