// Current Express runtime only. Historical private protocol editions stay immutable.
export const EXPRESS_DIALOGUE_TIMING=Object.freeze({
 durationSeconds:180,stageBounds:Object.freeze([0,42,60,70,85,160,180]),phaseBounds:Object.freeze([0,22,37,42,54,60,70,73,85,160,180]),
 targetPracticeSeconds:75,minPracticeSeconds:30,maxPracticeSeconds:110,practiceEndSeconds:160,closingReserveSeconds:20,latestPracticeStartSeconds:130,
 quietPauseMs:28000,returnLeadMs:7000
})
export const expressQuietPauseMs=id=>({mira:22000,max:18000,harry:20000,genie:24000,alex:28000,sofia:30000,merlin:34000}[id]??EXPRESS_DIALOGUE_TIMING.quietPauseMs)
export function expressPracticeBudget(elapsedSeconds,remainingSeconds){
 const p=EXPRESS_DIALOGUE_TIMING
 if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0||!Number.isFinite(remainingSeconds)||remainingSeconds<0)return null
 const available=Math.min(p.practiceEndSeconds-elapsedSeconds,remainingSeconds-p.closingReserveSeconds)
 return available<p.minPracticeSeconds?null:Math.min(p.maxPracticeSeconds,available)
}
export function expressDialogueTimingInstruction({compactExpress=true}={}){
 if(!compactExpress)return 'Historical private ten-phase dialogue: retain pinned timing and required consent and evidence. Never rush, interrupt or invent answers.'
 return 'EXPRESS DIALOGUE TIMEBOX: 180 seconds total. Ten flexible phases: 0–22 warm welcome and consent; 22–37 authorial perspective and reception; 37–42 natural reaction; 42–54 gentle current-state invitation; 54–60 empathetic reflection; 60–70 tentative desired experience and specific neutral variant; 70–73 optional private on-screen rating, never wait for it; 73–85 separate practice invitation and consent; 85–160 guided immersion; 160–180 gentle return and optional feedback. Nominal practice 75 seconds, up to 110 if consent arrives earlier. Minimum 30 seconds and 20 seconds reserved for closure. No forced speech deadlines, pressure, inferred answers or skipped consent. If insufficient time, close warmly. At most three sensory cues with real quiet and no questions during practice.'
}
