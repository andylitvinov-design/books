// Runtime quality overlay; published scenario source archives are immutable.
import {expressTimingForCoach,expressPracticeBudget,isFiveMinuteExpressCoach} from './express-dialogue-timing.mjs'
export const MIN_GUIDED_PRACTICE_SECONDS=120
export function livePracticeTiming(coachId){
 const original=expressTimingForCoach(coachId)
 return isFiveMinuteExpressCoach(coachId)?{...original,minPracticeSeconds:MIN_GUIDED_PRACTICE_SECONDS,latestPracticeStartSeconds:original.practiceEndSeconds-MIN_GUIDED_PRACTICE_SECONDS}:original
}
export function livePracticeBudget(elapsed,remaining,coachId){
 const available=expressPracticeBudget(elapsed,remaining,coachId)
 return available!==null&&available>=livePracticeTiming(coachId).minPracticeSeconds?available:null
}
export function livePracticeQualityInstruction(coachId){
 if(!isFiveMinuteExpressCoach(coachId))return 'Guide at the slowest comfortable pace within the authorized time. Do not claim a completed meditation if time is too short.'
 return 'LIVE PRACTICE QUALITY — takes precedence over earlier shorter timing advice. The guided rest must last at least 120 seconds after consent, with a target of 155 seconds or more if time permits. Deliver the assigned character-specific sensory image in three spacious beats, soft voice and real quiet pauses. Do not speak all beats in one turn. After each beat stop speaking without questions and wait for the application pacing cue or actual human speech. Return to the room only on the application return cue or when the participant requests a stop or safety requires it. If less than 120 seconds remain for practice plus closure, explain that the time is insufficient and ask whether to finish or pause; never squeeze in a pretend completed meditation. Preserve the approved consent and privacy boundaries.'
}
