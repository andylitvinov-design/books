// My Coach live voice is admitted only through verified Gemini Live Free
// entries. Legacy supplementary Groq STT flags cannot reopen private dictation
// or review. Ali and Studio retain their independent provider gates.
export function coachSpeechReviewEnabled(){
 return false
}
export function isCoachSpeechReviewRequest({purpose,filename,review}={}){
 return purpose==='my_coach'&&(filename==='coach-review.wav'||review==='yes')
}

// Retain the independent observation API; private review admission stays closed.
export function coachOrdinarySpeechReviewEnabled(env={}){
 return coachSpeechReviewEnabled(env)&&env.HH_MY_COACH_STT_ORDINARY_REVIEW_ENABLED==='true'
}
