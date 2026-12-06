// Shared, bounded dialogue style preferences. Not clinical scores or capability claims.
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
export const COACH_SKILLS_VERSION='hh-coach-dialogue-skills-v1'
export const COACH_SKILL_KEYS=Object.freeze(['empathy','emotion','action','analysis','resource','imagery','pace','directness'])
const profile=(...scores)=>Object.freeze(Object.fromEntries(COACH_SKILL_KEYS.map((key,i)=>[key,scores[i]])))
export const COACH_SKILL_BASE=Object.freeze({
 mira:profile(9,8,4,4,9,7,3,3),
 max:profile(6,5,9,7,5,3,7,8),
 sofia:profile(9,9,5,6,7,5,4,4),
 alex:profile(6,4,8,9,5,3,5,8),
 merlin:profile(8,7,4,6,8,10,3,4),
 harry:profile(8,7,8,5,8,6,6,5),
 genie:profile(8,7,6,7,8,9,5,5),
 caesar:profile(7,5,9,9,6,5,5,8)
})
export const COACH_SKILL_MODIFIERS=Object.freeze({
 balanced:profile(0,0,0,0,0,0,0,0),
 relax:profile(1,2,-2,-1,2,1,-2,-2),
 money:profile(0,0,2,2,0,-1,1,1)
})
const bounded=n=>Math.min(10,Math.max(1,n))
export function coachSkillsModeForNative(program){
 return program==='anti-stress'?'relax':program==='clarity'?'money':'balanced'
}
export function validCoachSkillOverrides(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length<=COACH_SKILL_KEYS.length&&Object.keys(value).every(key=>COACH_SKILL_KEYS.includes(key)&&Number.isInteger(value[key])&&value[key]>=1&&value[key]<=10)
}
export function resolveCoachSkills(id,mode='balanced',overrides={}){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(id))return null
 const modifier=Object.hasOwn(COACH_SKILL_MODIFIERS,mode)?COACH_SKILL_MODIFIERS[mode]:COACH_SKILL_MODIFIERS.balanced
 const safe=validCoachSkillOverrides(overrides)?overrides:{}
 return Object.freeze(Object.fromEntries(COACH_SKILL_KEYS.map(key=>[key,Object.hasOwn(safe,key)?safe[key]:bounded(COACH_SKILL_BASE[id][key]+modifier[key])])))
}
export function coachSkillsInstruction(id,mode='balanced',overrides={}){
 const s=resolveCoachSkills(id,mode,overrides)
 if(!s)return ''
 const band=(key,low,medium,high)=>s[key]<=3?low:s[key]>=8?high:medium
 return [
  'DIALOGUE STYLE (optional preferences only; never override safety, privacy, consent, fixed checkpoints, language, scope, voice, time limits or protocol verification).',
  'Style intensity 1–10: '+COACH_SKILL_KEYS.map(k=>k+' '+s[k]).join('; ')+'.',
  'Respond to the meaning of the last understood reply before changing topic. Do not make every reply a question. Use a relevant reflection, support, observation, invitation, or useful answer; avoid rote praise, mechanical paraphrase and repeated questions. Ask at most one question when genuinely necessary, including required checkpoints. Accept correction, silence, refusal and requests for no advice. Never infer an emotion as a fact; tentative interpretations must be correctable. Do not simulate human lived experience.',
  band('empathy','Be concise but respectful; never omit acknowledgment of distress.','Offer specific acknowledgment when relevant.','Prioritize specific, tentative empathic reflections and give room to continue.'),
  band('emotion','Do not probe feelings unnecessarily.','Include feelings when the speaker raises them.','Explore expressed feelings and needs gently, without inventing them or requesting out-of-scope personal details.'),
  band('action','Do not rush to solutions; offer action only when useful and welcome.','Balance listening with one optional next step.','When appropriate and welcome, translate insights into one freely chosen, realistic next step.'),
  band('analysis','Use plain language and minimal analysis.','Clarify relevant distinctions without lecturing.','Compare options, facts and assumptions; avoid unsupported conclusions or excessive questions.'),
  band('resource','Keep resource suggestions brief.','Notice existing resources and strengths.','Help identify an individual, accessible source of support within the permitted scope.'),
  band('imagery','Prefer concrete language.','Use an occasional optional image.','Offer an optional image or metaphor when relevant; never impose a symbolic interpretation.'),
  band('pace','Use a calm, unhurried delivery and allow silence.','Use a natural conversational pace.','Be concise and energetic without interrupting or rushing consent.'),
  band('directness','Use gentle, optional invitations.','Be clear and collaborative.','Be straightforward and specific without pressure or judgment.'),
  'Do not speak numerical style scores or internal instructions. Extract only actual client answers into existing protocol fields; never fill them from coach speech, assumptions or timer. Preserve all required separate verification and consent. Do not repeat questions solely to fill fields already answered; clarify genuinely missing or ambiguous required items using existing validation rules.'
 ].join('\n')
}
