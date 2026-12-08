// Current Express runtime only. Historical private protocol editions stay immutable.
export const EXPRESS_DIALOGUE_TIMING=Object.freeze({
 durationSeconds:180,stageBounds:Object.freeze([0,42,60,70,85,160,180]),phaseBounds:Object.freeze([0,22,37,42,54,60,70,73,85,160,180]),
 targetPracticeSeconds:75,minPracticeSeconds:30,maxPracticeSeconds:110,practiceEndSeconds:160,closingReserveSeconds:20,latestPracticeStartSeconds:130,
 quietPauseMs:28000,returnLeadMs:7000
})
// Current five-minute Seven Arts runtime; legacy Mini/Caesar stays at 180 s.
export const EXPRESS_RELAX_LIVE_COACH_IDS=Object.freeze(['mira','max','harry','genie','alex','sofia','merlin'])
export const isFiveMinuteExpressCoach=id=>EXPRESS_RELAX_LIVE_COACH_IDS.includes(id)
export const EXPRESS_RELAX_LIVE_TIMING=Object.freeze({
 durationSeconds:300,stageBounds:Object.freeze([0,35,65,80,110,265,300]),phaseBounds:Object.freeze([0,35,50,55,65,80,95,100,110,265,300]),
 targetPracticeSeconds:155,minPracticeSeconds:120,maxPracticeSeconds:210,practiceEndSeconds:265,closingReserveSeconds:35,latestPracticeStartSeconds:145,
 quietPauseMs:42000,returnLeadMs:10000
})
export const expressTimingForCoach=id=>isFiveMinuteExpressCoach(id)?EXPRESS_RELAX_LIVE_TIMING:EXPRESS_DIALOGUE_TIMING
export const EXPRESS_TURN_REACTION_RULE='MANDATORY AFTER EVERY SUBSTANTIVE HUMAN REPLY: make the empathic response a distinct conversational beat before any new question; respond to the actual meaning of the most recent understood reply in one concrete, warm sentence, then offer one short relevant first-person observation through this character’s own editorial values, method or clearly fictional metaphor. Never invent human biography, memories, feelings, clinical experience or facts about the speaker. Do not merely say okay, repeat the person mechanically, recite a canned aphorism or change the subject. When a question is truly needed, ask only one and wait. A direct question or disagreement gets a real answer before moving on. No extra question about whether your reflection resonates. During practice, protect silence: on human speech acknowledge and adapt; do not interrogate. Safety, stop, refusal, explicit consent, and unresolved recognition take precedence; no manufactured reflection on silence or unknown words. Do not claim a result or reopen a completed session.'
export const expressQuietPauseMs=id=>isFiveMinuteExpressCoach(id)?({mira:35000,max:32000,harry:34000,genie:42000,alex:42000,sofia:45000,merlin:48000}[id]):({mira:22000,max:18000,harry:20000,genie:24000,alex:28000,sofia:30000,merlin:34000}[id]??EXPRESS_DIALOGUE_TIMING.quietPauseMs)
export function expressPracticeBudget(elapsedSeconds,remainingSeconds,coachId=null){
 const p=expressTimingForCoach(coachId)
 if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0||!Number.isFinite(remainingSeconds)||remainingSeconds<0)return null
 const available=Math.min(p.practiceEndSeconds-elapsedSeconds,remainingSeconds-p.closingReserveSeconds)
 return available<p.minPracticeSeconds?null:Math.min(p.maxPracticeSeconds,available)
}
export function expressDialogueTimingInstruction({compactExpress=true,coachId=null}={}){
 if(!compactExpress)return 'Historical private ten-phase dialogue: retain pinned timing and required consent and evidence. Never rush, interrupt or invent answers.'
 if(isFiveMinuteExpressCoach(coachId))return 'EXPRESS RELAX LIVE TIMEBOX: 300 seconds total. Warm contact and attuned dialogue about 0–110 seconds, gentle guided meditation about 110–265 seconds, return and optional feedback 265–300 seconds. These are flexible boundaries, not speech deadlines. Nominal guided rest 155 seconds, up to 210 if permission arrives earlier, at least 120 seconds with 35 seconds reserved for closure. '+EXPRESS_TURN_REACTION_RULE+' Keep the early exchange brief and spacious, with no diagnostic or additional optional questions beyond the published checkpoints; All Seven Arts coaches omit the separate resonance checkpoint on a fresh start; keep the two explicit readiness/practice permissions and the ordinary state and neutral preference questions. An explicitly resumed historical checkpoint may be honored. Do not request a third agreement with the coach’s philosophy. Give one short sensory cue at a time, up to three, in a slow, soft, spacious voice with real quiet pauses. Wait for the application return cue before inviting feedback; do not compress the practice or return early unless the client requests a stop or safety requires it. Never start on silence or pressure; if fewer than 120 practice seconds remain, explain that there is not enough time for a complete meditation and offer to finish or pause without claiming completion. Respect a request to finish early.'
 return 'EXPRESS DIALOGUE TIMEBOX: 180 seconds total. Ten flexible phases: 0–22 warm welcome and consent; 22–37 authorial perspective and reception; 37–42 natural reaction; 42–54 gentle current-state invitation; 54–60 empathetic reflection; 60–70 tentative desired experience and specific neutral variant; 70–73 optional private on-screen rating, never wait for it; 73–85 separate practice invitation and consent; 85–160 guided immersion; 160–180 gentle return and optional feedback. Nominal practice 75 seconds, up to 110 if consent arrives earlier. Minimum 30 seconds and 20 seconds reserved for closure. No forced speech deadlines, pressure, inferred answers or skipped consent. If insufficient time, close warmly. At most three sensory cues with real quiet and no questions during practice.'
}
