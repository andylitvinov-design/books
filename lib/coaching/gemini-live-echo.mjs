// Compare mic audio with the PCM actually scheduled on this AudioContext.
// A short, low-rate copy stays in the tab. Time tags exclude gaps, future
// playback and parts cancelled by barge-in. No microphone history is stored here.
const RATE=3000
const RING_SIZE=16384
// Match the entire existing acoustic tail, including delayed mobile routes.
const MAX_DELAY=Math.ceil(RATE*.65)

function average(samples,start,end){
  let sum=0
  for(let i=start;i<end;i++)sum+=samples[i]
  return sum/(end-start)
}

// Fit a delayed, gain-scaled copy of the speaker to the centered mic block.
// Rolling reference energy keeps the delay search bounded on the audio clock.
function bestPath(mic,ref,first,last,minVariance=1e-8){
  const count=mic.length
  let sum=0,power=0,best=null
  for(let i=0;i<count;i++){sum+=ref[first+i];power+=ref[first+i]*ref[first+i]}
  for(let offset=first;offset<=last;offset++){
    const variance=power-sum*sum/count
    if(variance>minVariance){
      let dot=0
      for(let i=0;i<count;i++)dot+=mic[i]*ref[offset+i]
      const explained=dot*dot/variance
      if(!best||explained>best.explained)
        best={offset,mean:sum/count,gain:dot/variance,variance,explained}
    }
    if(offset<last){
      const a=ref[offset],b=ref[offset+count]
      sum+=b-a;power+=b*b-a*a
    }
  }
  return best
}

function subtractPath(mic,ref,path){
  let power=0
  for(let i=0;i<mic.length;i++){
    mic[i]-=path.gain*(ref[path.offset+i]-path.mean)
    power+=mic[i]*mic[i]
  }
  return power
}

// Local phase-independent waveform shape, not raw residual energy.
function signature(samples){
  const values=[]
  for(let lag=1;lag<=32;lag++){
    let dot=0,a=0,b=0
    for(let i=lag;i<samples.length;i++){const x=samples[i],y=samples[i-lag];dot+=x*y;a+=x*x;b+=y*y}
    values.push(a*b>1e-12?dot/Math.sqrt(a*b):0)
  }
  return values
}
const periodic=values=>Math.max(...values.slice(3))>.65
function signatureDistance(a,b){
  return a&&b&&a.length===b.length?a.reduce((sum,x,i)=>sum+(x-b[i])**2,0)/a.length:Infinity
}
function sameSignature(a,b){return signatureDistance(a,b)<.055}
export class GeminiLiveEchoReference{
  constructor(){
    this.wave=new Float32Array(RING_SIZE)
    this.at=new Int32Array(RING_SIZE).fill(-1)
    this.end=-Infinity
    this.echoGain=0;this.echoFrames=0;this.echoFloor=0;this.floorFrames=0;this.clearMicFrames=0;this.clearMicUntil=-Infinity
    this.leadIn=null;this.weakSpeech=false;this.candidate=null;this.cutVoice=null
    this.lastRoomMatch=-Infinity
    this.vowel=null;this.startupUntil=-Infinity
  }
  schedule(samples,start,sampleRate){
    this.cutVoice=null
    const stride=sampleRate/RATE
    // Pace interpolation can end a packet between two reference ticks.
    // Quantize shared AudioContext boundaries identically, including ties.
    // Rounding each packet's length down left holes in continuous speech.
    // A real playback gap still has no time tags.
    const first=Math.round(start*RATE+1e-7)
    const end=Math.round((start+samples.length/sampleRate)*RATE+1e-7)
    const length=end-first
    for(let i=0;i<length;i++){
      const time=first+i,index=time%RING_SIZE
      this.wave[index]=average(samples,Math.floor(i*stride),Math.min(samples.length,Math.floor((i+1)*stride)))
      this.at[index]=time
    }
    this.end=Math.max(this.end,first+length)
  }
  stop(now){
    this.vowel=null;this.startupUntil=-Infinity
    const first=Math.max(0,Math.ceil(now*RATE))
    for(let t=first;t<this.end;t++)this.at[t%RING_SIZE]=-1
    this.end=Math.min(first,this.end)
    this.clearMicFrames=0;this.clearMicUntil=-Infinity;this.lastRoomMatch=-Infinity;this.leadIn=null;this.weakSpeech=false;this.candidate=null
    if(!this.cutVoice||now>this.cutVoice.until)this.cutVoice=null
  }
  // Only a locally confirmed human interruption can carry its acoustic
  // identity through the cancelled speaker tail. No text or PCM is persisted.
  confirmHumanCut(now){this.cutVoice=this.candidate?{...this.candidate,until:now+.65}:null}
  recent(now){return now*RATE<=this.end+MAX_DELAY}
  residualLevel(audio,sampleRate,now){
    const previous=this.vowel
    const priorWeak=this.weakSpeech&&this.candidate?.echoDominant?this.candidate.shape:null
    this.vowel=null
    this.weakSpeech=false;this.candidate=null
    if(!this.recent(now))return null
    // Up to 32 ms is enough to compare one capture block. Allow variable
    // worklet delivery, device latency and the acoustic path to the mic.
    const stride=sampleRate/RATE
    const count=Math.min(96,Math.floor(audio.length/stride))
    if(count<20)return null
    const mic=new Float32Array(count)
    const offset=audio.length-Math.floor(count*stride)
    let micMean=0
    for(let i=0;i<count;i++){
      mic[i]=average(audio,offset+Math.floor(i*stride),offset+Math.floor((i+1)*stride))
      micMean+=mic[i]/count
    }
    let micPower=0
    for(let i=0;i<count;i++){mic[i]-=micMean;micPower+=mic[i]*mic[i]}
    const start=Math.floor(now*RATE)-count-MAX_DELAY
    const ref=new Float32Array(count+MAX_DELAY)
    let refPeak=0,valid=0
    for(let i=0;i<ref.length;i++){
      const t=start+i,index=t%RING_SIZE
      if(t>=0&&this.at[index]===t){ref[i]=this.wave[index];refPeak=Math.max(refPeak,Math.abs(ref[i]));valid++}
    }
    const rms=Math.sqrt(micPower/count)
    // A silent output window (including the scheduled lead-in) cannot
    // generate current loudspeaker feedback. A short proven clean onset or
    // a recently quiet mic on a sounding output permits independent speech.
    if(refPeak<.002&&(valid||this.end>now*RATE)){
      // Continue a voiced lead-in only on matching acoustic shape, not
      // blanket trust in subsequent unmatched energy from the speaker.
      const shape=rms>=.012?signature(mic):null
      this.leadIn=shape&&periodic(shape)?{shape,rms,until:now+.32}:null
      this.candidate=this.leadIn
      this.clearMicFrames=0;this.clearMicUntil=-Infinity
      return rms
    }
    if(rms<.003){
      if(this.cutVoice)this.cutVoice.pending=null
      this.leadIn=null
      if(refPeak>.03&&valid<ref.length)this.startupUntil=now+.32
      if(refPeak>.03){if(++this.clearMicFrames>=4)this.clearMicUntil=now+.6}
      else this.clearMicFrames=0
      return 0
    }
    this.clearMicFrames=0
    const direct=bestPath(mic,ref,0,MAX_DELAY)
    // At the start of the first phrase, the mic can be quiet for less
    // than the usual four calibration blocks. A near-silent preamble can
    // then win the correlation search at an implausible gain. Only after
    // a quiet mic during audible output, check loud voiced blocks against
    // ALL paths with enough power to explain the mic at up to 8x gain.
    // Keep ordinary overlap thresholds and require continuous evidence.
    if(!this.cutVoice&&valid>count&&valid<ref.length&&count>=60&&rms>.05&&refPeak>.03&&
       this.end>=now*RATE&&now<=this.startupUntil&&this.echoFrames<4&&this.echoGain<.2&&
       direct&&direct.variance<micPower/64&&direct.explained<micPower*.55){
      const shape=signature(mic)
      if(Math.max(...shape.slice(6))>.87){
        const plausible=bestPath(mic,ref,0,MAX_DELAY,micPower/64)
        if(plausible&&plausible.explained<micPower*.25){
          this.candidate={shape,rms}
          return rms
        }
      }
    }
    // A short voiced syllable can match a different speaker vowel in
    // every 32 ms block. An acoustic return has a consistent delay. Only
    // consider this after a full echo window on an already measured route.
    // Retain shape and fit metadata locally, never microphone samples.
    if(!this.cutVoice&&direct&&valid===ref.length&&count>=60&&rms>=.03&&
       direct.explained>=.55*micPower&&direct.explained<.96*micPower){
      const recent=previous&&now>previous.at&&now-previous.at<=.05&&now-previous.start<=.4?previous:null
      const gain=recent?.gain??(now<=this.clearMicUntil?0:this.echoFrames>=4?this.echoGain:null)
      if(gain!==null&&gain<.25){
        const shape=signature(mic)
        if(Math.max(...shape.slice(3))>.82){
          const prior=recent&&signatureDistance(recent.shape,shape)<.12?recent:null
          const offsets=[...(prior?.offsets.slice(-3)??[]),direct.offset]
          this.vowel={at:now,start:recent?.start??now,gain,shape,offsets}
          // A change of gain can move the best fit between reflections in
          // one room. Require drift outside the entire 50 ms fit window.
          const shifts=Math.max(...offsets)-Math.min(...offsets)>.05*RATE
          if(shifts&&rms>Math.max(.05,gain*refPeak*1.5+.012)){
            this.candidate={shape,rms}
            return rms
          }
        }
      }
    }
    const cut=this.cutVoice
    if(cut){
      // The fitted residual at a confirmed cut can retain a small room
      // reflection. Keep the strict one-frame match; for a near match,
      // require two consecutive coherent, weakly speaker-correlated blocks
      // before releasing raw mic audio. Never extend this to pre-cut input.
      if(now<=cut.until&&(!direct||direct.explained<.25*micPower)&&rms>=cut.rms*.5&&rms<=cut.rms*2){
        const shape=signature(mic)
        if(sameSignature(cut.shape,shape)){cut.pending=null;return rms}
        if(periodic(shape)&&signatureDistance(cut.shape,shape)<.10){
          const previous=cut.pending
          cut.pending={shape,at:now}
          if(previous&&now>previous.at&&now-previous.at<=.08&&sameSignature(previous.shape,shape))return rms
          return null
        }
      }
      cut.pending=null
    }
    // A quiet mic during playback can precede a delayed speaker return.
    // Several reflections may jointly dominate even when no single path
    // reaches 55%. Use the same 25% correlation guard as the cut tail and
    // check those paths before granting the quiet-mic shortcut.
    const possibleRoomEcho=now<=this.clearMicUntil&&direct?.explained>=.25*micPower
    if(!direct||(!possibleRoomEcho&&direct.explained<.55*micPower)){
      const lead=this.leadIn
      if(lead&&now<=lead.until&&rms>=lead.rms*.5&&rms<=lead.rms*2&&sameSignature(lead.shape,signature(mic))){this.candidate=lead;return rms}
      this.leadIn=null
      if(now<=this.clearMicUntil){const shape=signature(mic);if(periodic(shape))this.candidate={shape,rms};return rms}
      // Unmatched sound alone is not proof of a human. Only a calibrated
      // path and energy beyond a conservative echo envelope may admit it.
      if(this.echoFrames<4||!valid)return null
      let power=0,maxPower=0
      for(let i=0;i<ref.length;i++){
        power+=ref[i]**2
        if(i>=count)power-=ref[i-count]**2
        if(i>=count-1)maxPower=Math.max(maxPower,power)
      }
      const limit=Math.sqrt(maxPower/count)*this.echoGain*1.6+.012
      return rms>limit*1.25&&rms>.035?Math.sqrt(Math.max(0,rms*rms-limit*limit)):null
    }
    this.leadIn=null
    let residual=subtractPath(mic,ref,direct)
    const paths=[direct]
    // A loudspeaker may return via the room as well as directly. Subtract
    // at most two correlated reflections in a 50 ms neighborhood before
    // testing for quiet independent speech. Never upload the fitted signal.
    const first=Math.max(0,direct.offset-Math.ceil(.05*RATE))
    const last=Math.min(MAX_DELAY,direct.offset+Math.ceil(.05*RATE))
    for(let i=0;i<2&&residual>count*.009**2;i++){
      const reflection=bestPath(mic,ref,first,last)
      if(!reflection||reflection.explained<.18*residual)break
      residual=subtractPath(mic,ref,reflection)
      paths.push(reflection)
      // Reflections can be correlated with the direct sound. Refit the
      // selected gains so that one path does not leave part of another.
      for(const path of paths){
        let dot=0
        for(let j=0;j<count;j++)dot+=mic[j]*(ref[path.offset+j]-path.mean)
        path.gain=dot/path.variance
        residual=subtractPath(mic,ref,path)
      }
    }
    const remainder=Math.sqrt(residual/count)
    // A shared vowel can match one short block on an otherwise quiet
    // headset. Do not trust that block, but allow the following clean
    // onset. A well fitted echo or repeated matches revoke the quiet path.
    if(now<=this.clearMicUntil&&remainder<rms*.65){
      if(remainder<rms*.4||now-this.lastRoomMatch<=.075)this.clearMicUntil=-Infinity
      this.lastRoomMatch=now
    }
    if(direct.explained<.55*micPower){
      if(remainder<rms*.65)return null
      const shape=signature(mic)
      if(periodic(shape))this.candidate={shape,rms:remainder}
      return remainder
    }
    // Do not learn a new, much louder acoustic path from the very first
    // vowel match. A stable return can recalibrate on the next blocks.
    if(residual<micPower*.16&&(!this.vowel||this.vowel.offsets.length>=3)){
      const gain=Math.sqrt(micPower/direct.variance)
      this.echoGain=Math.max(gain,this.echoGain*.995);this.echoFrames++
    }
    // Calibrate only on quiet, correlated echo. A coherent residual above
    // that floor permits a slower weak-overlap cut, never raw mixed PCM.
    const shape=remainder>=.012?signature(mic):null
    // Clipped playback and late echoes can leave a series of unrelated
    // periodic residuals. Require a consistent shape while the same
    // speaker dominates consecutive blocks.
    const echoDominant=direct.explained>=.84*micPower
    this.weakSpeech=this.floorFrames>=4&&remainder>=Math.max(.012,this.echoFloor*1.4+.003)&&
      shape!==null&&periodic(shape)&&(!priorWeak||!echoDominant||sameSignature(priorWeak,shape))&&
      !sameSignature(shape,signature(ref.subarray(direct.offset,direct.offset+count)))
    if(shape&&periodic(shape)&&(this.weakSpeech||remainder>=rms*.65))this.candidate={shape,rms:remainder,echoDominant}
    if(remainder<.011&&direct.explained>=.7*micPower){
      this.echoFloor=Math.max(remainder,this.echoFloor*.98);this.floorFrames++
    }
    return remainder
  }
}


// Strict speaker-safe turn taking. A browser may report echoCancellation=true
// while still leaking loudspeaker audio (especially iOS and Bluetooth routes).
// Do not promote uncorrelated residual energy to a human interruption.
export const GEMINI_LIVE_SPEAKER_TAIL_MS=650
export class GeminiLiveSpeakerGuard {
  constructor(tailMs=GEMINI_LIVE_SPEAKER_TAIL_MS){this.tailMs=tailMs;this.resumeAt=-Infinity}
  protect(now){if(Number.isFinite(now))this.resumeAt=Math.max(this.resumeAt,now+this.tailMs)}
  blocks(now,outputActive=false){
    if(outputActive)this.protect(now)
    return outputActive||!Number.isFinite(now)||now<this.resumeAt
  }
}
