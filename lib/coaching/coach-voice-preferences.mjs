// Relative acoustic preferences: 5 retains each approved coach's original delivery.
export const COACH_VOICE_KEYS=Object.freeze(['warmth','energy','pace','expression','volume'])
export const COACH_VOICE_DEFAULT=5
export function validCoachVoicePreferences(value){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length<=COACH_VOICE_KEYS.length&&Object.entries(value).every(([key,n])=>COACH_VOICE_KEYS.includes(key)&&Number.isInteger(n)&&n>=0&&n<=10)
}
export function normalizeCoachVoicePreferences(value){
 if(!validCoachVoicePreferences(value))return {}
 return Object.fromEntries(COACH_VOICE_KEYS.filter(k=>Object.hasOwn(value,k)&&value[k]!==5).map(k=>[k,value[k]]))
}
export function coachPreferredPace(profile,value){
 const pace=normalizeCoachVoicePreferences(value).pace??5
 if(pace===5)return profile
 const factor=1+(pace-5)*.04
 return {...profile,wpmMin:Math.round(profile.wpmMin*factor),wpmMax:Math.round(profile.wpmMax*factor)}
}
const targets={warmth:['more reserved vocal colour','more warmly supportive vocal colour'],energy:['calmer grounded vocal energy','livelier supported vocal energy'],expression:['restrained pitch contour and emphasis','more varied natural intonation and emphasis']}
export function coachVoicePreferenceInstruction(value){
 const selected=normalizeCoachVoicePreferences(value)
 const parts=Object.keys(targets).filter(k=>Object.hasOwn(selected,k)).map(k=>targets[k][selected[k]>5?1:0]+' ('+Math.abs(selected[k]-5)+'/5 relative intensity)')
 return parts.length?'ACCOUNT VOICE DELIVERY: In ordinary speech, '+parts.join('; ')+'. Apply to audible delivery, not wording. Preserve approved timbre and language; never shout, whisper or exaggerate. Vulnerability, safety and consented meditation override these preferences.':''
}
// Actual PCM after reference leveling, before echo/video mirroring. +/-6 dB.
// Neutral returns the exact original samples; bounded peak, no duration change.
export function applyCoachVoiceVolume(samples,value){
 const level=normalizeCoachVoicePreferences(value).volume??5
 if(level===5)return samples
 const gain=10**((level-5)*1.2/20)
 for(let i=0;i<samples.length;i++){
  const x=(Number.isFinite(samples[i])?samples[i]:0)*gain,a=Math.abs(x)
  samples[i]=a<=.8?x:Math.sign(x)*(.8+.18*(a-.8)/(.18+a-.8))
 }
 return samples
}
