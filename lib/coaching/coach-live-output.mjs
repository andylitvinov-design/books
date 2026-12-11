import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {coachLiveVoiceProfile} from './coach-live-voice-profiles.mjs'

// Provisional speech RMS target, not an acoustic measurement of the archived
// welcome. Bound compensation to +9.54 dB. No network, lookahead or extra audio
// context. This is applied to coach output only, before echo/avatar mirroring.
export const COACH_LIVE_TARGET_RMS=.12
export const COACH_LIVE_MAX_GAIN=3
export function usesCoachLiveOutput(personaId,locale){
 return PUBLIC_COACH_PERSONA_IDS.includes(personaId)&&(locale==='ru'||locale==='en')
}
export class CoachLiveOutputLevel{
 constructor(personaId,locale='en'){
  const profile=coachLiveVoiceProfile(personaId,locale)
  const output=profile?.admission==='approved-live'?profile.output:null
  this.targetRms=output?.fallbackRms??COACH_LIVE_TARGET_RMS
  this.maxGain=output?.maxGain??COACH_LIVE_MAX_GAIN
  // Match Alex/Caesar's bounded fallback headroom for Max's quiet Live PCM,
  // before archive calibration. Provisional DSP target, not acoustic proof.
  if(personaId==='max'&&output){this.targetRms=Math.max(this.targetRms,.19);this.maxGain=Math.max(this.maxGain,6)}
  this.referenceMaxGain=output?.referenceMaxGain??6
  this.referenceReady=false;this.reset()
 }
 // Reference target is derived from the archived greeting, not client speech.
 // Keep limits even for a damaged or unusually mastered reference.
 setReferenceRms(rms){
  if(!Number.isFinite(rms)||rms<.025||rms>.5)return false
  this.targetRms=Math.max(.06,Math.min(.25,rms))
  this.maxGain=this.referenceMaxGain;this.referenceReady=true;return true
 }
 reset(){this.gain=1;this.envelope=0;this.initialized=false}
 push(samples){
  if(!samples.length)return samples
  // Per-sample envelope and slew are independent of websocket packet sizes.
  // Do not chase silence or breathing with automatic gain.
  for(let i=0;i<samples.length;i++){
   const value=Number.isFinite(samples[i])?samples[i]:0
   const power=value*value
   if(!this.initialized&&Math.abs(value)>.012){this.envelope=power;this.initialized=true}
   this.envelope+=(power-this.envelope)*(power>this.envelope?.004:.0003)
   const rms=Math.sqrt(Math.max(0,this.envelope))
   const desired=rms>.012?Math.max(this.referenceReady ? .65 : 1,Math.min(this.maxGain,this.targetRms/rms)):this.gain
   this.gain+=(desired-this.gain)*(desired<this.gain?.004:.001)
   const raised=value*this.gain,amplitude=Math.abs(raised)
   const excess=amplitude-.8
   samples[i]=amplitude<=.8?raised:Math.sign(raised)*(.8+.18*excess/(.18+excess))
  }
  return samples
 }
}
// Server turn-based relay emits PCM16 once; fixed presentation masters are
// explicitly excluded at the caller. Preserve length, rate and byte order.
export function levelCoachLivePcm16(bytes,personaId,locale){
 if(!usesCoachLiveOutput(personaId,locale)||!bytes.length||bytes.length%2)return bytes
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const floats=new Float32Array(bytes.length/2)
 for(let i=0;i<floats.length;i++)floats[i]=view.getInt16(i*2,true)/32768
 new CoachLiveOutputLevel(personaId,locale).push(floats)
 const result=new Uint8Array(bytes.length),out=new DataView(result.buffer)
 for(let i=0;i<floats.length;i++)out.setInt16(i*2,Math.round(floats[i]*32767),true)
 return result
}

// Stateful PCM interpolation before scheduling keeps audio, echo and avatar in sync.
// The output stays at 24 kHz; the stretch also lowers perceived pitch. These
// fixed conservative rates are provisional, not measured presentation parity.
export class CoachLivePcmPace{
  constructor(step){if(!Number.isInteger(step)||step<84||step>100)throw Error('GEMINI_LIVE_AUDIO_PACE_INVALID');this.step=step;this.reset()}
  maxOutputLength(length){return Math.ceil(length*100/this.step)}
  reset(){this.phase=0;this.previous=null}
  push(frame){
    if(!frame.length)return frame
    const limit=frame.length*100
    let pos=this.phase
    const out=new Float32Array(Math.ceil((limit-pos)/this.step))
    let n=0
    while(pos<limit){
      const before=Math.floor(pos/100),fraction=(pos%100)/100
      const a=before===0?(this.previous??frame[0]):frame[before-1]
      out[n++]=a+(frame[before]-a)*fraction
      pos+=this.step
    }
    this.phase=pos-limit
    this.previous=frame[frame.length-1]
    return out
  }
}

// Complete turn-based replies use the same PCM rate once, before gain.
// Fixed authored recordings bypass this function; streaming uses the same class.
export function paceAndLevelCoachLivePcm16(bytes,personaId,locale){
 if(!usesCoachLiveOutput(personaId,locale)||!bytes.length||bytes.length%2)return bytes
 const rate=coachLiveVoiceProfile(personaId,locale)?.output.ratePercent??100
 if(rate===100)return levelCoachLivePcm16(bytes,personaId,locale)
 const input=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),samples=new Float32Array(bytes.length/2)
 for(let i=0;i<samples.length;i++)samples[i]=input.getInt16(i*2,true)/32768
 const paced=new CoachLivePcmPace(rate).push(samples)
 new CoachLiveOutputLevel(personaId,locale).push(paced)
 const result=new Uint8Array(paced.length*2),view=new DataView(result.buffer)
 for(let i=0;i<paced.length;i++)view.setInt16(i*2,Math.round(paced[i]*32767),true)
 return result
}
