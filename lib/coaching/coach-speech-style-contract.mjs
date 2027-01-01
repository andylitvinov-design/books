// Closed editorial vocabulary, shared by module validation and Live rendering.
export const COACH_SPEECH_STYLE_CHOICES=Object.freeze([
 Object.freeze(['connected','crisp','reflective','measured']),
 Object.freeze(['gentle','nuanced','lively','restrained']),
 Object.freeze(['reflective','direct','flowing'])
])
export function validCoachModuleSpeechStyle(value){
 return Array.isArray(value)&&value.length===3&&COACH_SPEECH_STYLE_CHOICES.every((choices,i)=>choices.includes(value[i]))
}
