// Current Express runtime only. Historical private protocol editions stay immutable.
export const EXPRESS_DIALOGUE_TIMING=Object.freeze({
 durationSeconds:180,stageBounds:Object.freeze([0,15,20,25,50,160,180]),phaseBounds:Object.freeze([0,25,50,160,180]),
 targetPracticeSeconds:110,minPracticeSeconds:30,maxPracticeSeconds:110,practiceEndSeconds:160,closingReserveSeconds:20,latestPracticeStartSeconds:130,
 quietPauseMs:28000,returnLeadMs:7000
})
export const expressQuietPauseMs=id=>({mira:22000,max:18000,harry:20000,genie:24000,alex:28000,sofia:30000,merlin:34000}[id]??EXPRESS_DIALOGUE_TIMING.quietPauseMs)
export function expressPracticeBudget(elapsedSeconds,remainingSeconds){
 const p=EXPRESS_DIALOGUE_TIMING
 if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0||!Number.isFinite(remainingSeconds)||remainingSeconds<0)return null
 const available=Math.min(p.practiceEndSeconds-elapsedSeconds,remainingSeconds-p.closingReserveSeconds)
 return available<p.minPracticeSeconds?null:Math.min(p.targetPracticeSeconds,available)
}
export function expressDialogueTimingInstruction({compactExpress=true}={}){
 if(!compactExpress)return 'Historical private ten-phase dialogue: retain pinned timing and required consent and evidence. Never rush, interrupt or invent answers.'
 return 'EXPRESS DIALOGUE TIMEBOX: 180 seconds total. Advisory windows: 0–25 brief contact and topic consent; 25–50 one character perspective, neutral variant and separate practice permission; 50–160 guided immersion; 160–180 gentle return and optional single feedback. Practice target 110 seconds including comfortable silence, minimum 30; reserve 20 seconds for closure. At most three short sensory cues, not a continuous speech. Later consent shortens practice; never hurry, interrupt, skip consent or invent answers. Latest new practice start 130 seconds only if effective remaining time permits. If insufficient time close kindly without practice. No questions during guidance. The application enforces time independently.'
}
