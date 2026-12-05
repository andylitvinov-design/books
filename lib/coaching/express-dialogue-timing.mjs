// Express-only runtime policy; historical unscoped Mini and private template versions stay immutable.
export const EXPRESS_DIALOGUE_TIMING=Object.freeze({
 durationSeconds:180,
 stageBounds:Object.freeze([0,55,80,100,115,155,180]),
 phaseBounds:Object.freeze([0,25,50,55,70,80,95,105,115,155,180]),
 targetPracticeSeconds:40,minPracticeSeconds:30,maxPracticeSeconds:45,
 practiceEndSeconds:155,closingReserveSeconds:25,latestPracticeStartSeconds:125,
 quietPauseMs:14000,returnLeadMs:10000
})
// Neither time nor an application event is consent.
export function expressPracticeBudget(elapsedSeconds,remainingSeconds){
 const p=EXPRESS_DIALOGUE_TIMING
 if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0||!Number.isFinite(remainingSeconds)||remainingSeconds<0)return null
 const available=Math.min(p.practiceEndSeconds-elapsedSeconds,remainingSeconds-p.closingReserveSeconds)
 return available<p.minPracticeSeconds?null:Math.min(p.targetPracticeSeconds,available)
}
export function expressDialogueTimingInstruction(){
 return 'EXPRESS DIALOGUE TIMEBOX: 180 seconds total. Advisory windows (not mandatory speech deadlines): 0–25 introduction and topic consent; 25–50 authorial view and response; 50–55 character reaction; 55–70 state; 70–80 reflection; 80–95 focus; 95–105 baseline; 105–115 offer and separate consent; 115–155 practice; 155–180 integration and close. Use one concise observation and one question, not a speech. Listen fully; never accelerate speech, interrupt or skip consent to fit the clock. Practice target 40 seconds including pauses, minimum 30 seconds, reserve 25 seconds for integration. Latest new practice start 125 seconds, only if effective remaining time also permits. If insufficient time remains, close without technique or invented feedback; an unfinished session is valid. The application enforces time independently.'
}
