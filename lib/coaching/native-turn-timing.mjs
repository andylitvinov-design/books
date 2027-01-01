// A local-only, bounded diagnostic reducer for an already admitted voice turn.
// Call it only from existing capture/transport gates; it does not admit input,
// change timers, send data, retain audio/text, or affect dialogue decisions.
export function createNativeTurnTiming({limit=5,onAccounting}={}){
 const capacity=Number.isInteger(limit)?Math.max(1,Math.min(12,limit)):5
 let turn=null,records=[]
 // Count local admitted onsets, not confirmed human words. Successful timing
 // rows stay bounded and never hide retired or unfinished attempts.
 const counts={attempted:0,finalAsr:0,providerAudio:0,playbackScheduled:0,providerCompleted:0,micReopened:0,retired:0}
 const accounting=()=>({...counts,pending:turn?1:0})
 const report=()=>{try{onAccounting?.(accounting())}catch{}}
 const valid=at=>Number.isFinite(at)&&at>=0
 const metric=(end,start)=>valid(end)&&valid(start)&&end>=start?Math.round(end-start):null
 const setOnce=(key,at,countKey)=>{
  if(turn&&valid(at)&&at>=turn.firstVoice&&turn[key]===null){
   turn[key]=at
   if(countKey){counts[countKey]++;report()}
  }
 }
 return {
  begin(at){
   if(!valid(at))return false
   if(turn)counts.retired++
   counts.attempted++
   turn={firstVoice:at,lastVoice:at,finalAsr:null,firstProviderAudio:null,firstGateRelease:null,firstPlayback:null,lastPlaybackEnd:null,providerComplete:null}
   report()
   return true
  },
  voiced(at){
   // Freeze the utterance edge after provider-final input. Later residual
   // energy must not change that turn's latency baseline.
   if(turn&&turn.finalAsr===null&&valid(at)&&at>=turn.lastVoice)turn.lastVoice=at
  },
  finalAsr(at){setOnce('finalAsr',at,'finalAsr')},
  providerAudio(at){setOnce('firstProviderAudio',at,'providerAudio')},
  gateRelease(at){setOnce('firstGateRelease',at)},
  playbackStart(at){
   if(!turn||!valid(at)||at<turn.firstVoice)return
   setOnce('firstPlayback',at,'playbackScheduled')
   turn.lastPlaybackEnd=null
  },
  playbackEnd(at){
   if(turn&&valid(at)&&valid(turn.firstPlayback)&&at>=turn.firstPlayback)turn.lastPlaybackEnd=at
  },
  providerComplete(at){setOnce('providerComplete',at,'providerCompleted')},
  micEligible(at){
   // The host invokes this only after the actual PCM gate has reopened.
   // No receipt for unanswered, interrupted, or incomplete playback.
   if(!turn||!valid(at)||!valid(turn.providerComplete)||!valid(turn.lastPlaybackEnd)||!valid(turn.firstProviderAudio)||!valid(turn.firstPlayback)||at<Math.max(turn.providerComplete,turn.lastPlaybackEnd))return null
   const row=Object.freeze({
    voiceToFinalAsrMs:metric(turn.finalAsr,turn.lastVoice),
    voiceToProviderAudioMs:metric(turn.firstProviderAudio,turn.lastVoice),
    providerAudioToGateMs:metric(turn.firstGateRelease,turn.firstProviderAudio),
    gateToPlaybackMs:metric(turn.firstPlayback,turn.firstGateRelease),
    providerAudioToPlaybackMs:metric(turn.firstPlayback,turn.firstProviderAudio),
    playbackToMicMs:metric(at,turn.lastPlaybackEnd),
    providerCompleteToMicMs:metric(at,turn.providerComplete),
    voiceToPlaybackMs:metric(turn.firstPlayback,turn.lastVoice),
   })
   records=[...records,row].slice(-capacity);turn=null
   counts.micReopened++;report()
   return row
  },
  discard(){if(turn){turn=null;counts.retired++;report()}},
  accounting,
  snapshot(){return records.map(row=>({...row}))},
 }
}
