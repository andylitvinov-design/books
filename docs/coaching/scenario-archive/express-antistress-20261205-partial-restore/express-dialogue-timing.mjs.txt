// Current Express runtime only. Historical private protocol editions stay immutable.
export const EXPRESS_DIALOGUE_TIMING=Object.freeze({
 durationSeconds:180,stageBounds:Object.freeze([0,25,35,42,50,160,180]),phaseBounds:Object.freeze([0,12,22,25,32,35,42,43,50,160,180]),blockBounds:Object.freeze([0,25,50,160,180]),
 targetPracticeSeconds:110,minPracticeSeconds:30,maxPracticeSeconds:110,practiceEndSeconds:160,closingReserveSeconds:20,latestPracticeStartSeconds:130,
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
 return 'EXPRESS DIALOGUE TIMEBOX: 180 seconds total. Ten flexible phases: 0–25 contact (welcome, readiness, authorial perspective, reception and natural reaction); 25–50 attunement (current state, brief reflection, desired experience with a specific neutral variant, optional private screen rating without waiting, exact separate practice consent); 50–160 guided immersion; 160–180 gentle return and optional feedback. These are soft targets, not deadlines for the participant or the authored warm welcome. Preserve the full opening and natural listening pace; 25 seconds of contact may be exceeded. A typical longer contact naturally reduces practice to the actual remaining budget. Never compress the greeting or accelerate speech to hit 110 seconds. Aim for 110 seconds when consent arrives by 50 seconds; use the real remaining budget if it arrives later. Minimum 30 seconds and 20 seconds reserved for closure. No forced speech deadlines, pressure, inferred answers or skipped consent. If insufficient time, close warmly. At most three sensory cues with real quiet and no questions during practice.'
}
