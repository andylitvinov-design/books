// Editorial dialogue policy selected from the admitted session type. No I/O.
import {LEGACY_GOAL_TOPIC_SUFFIXES} from './goal-entry-link.mjs'

// Business Daybook, archived Business and the original "Goal Achievement
// (Business Coaching)" track. My Goal v2 has its own personal curriculum.
// Do not load the full courses in the native audio client or infer a mode
// from an utterance, persona, presentation title or URL alias.
const businessSessions=new Set(['business_strategy','business_design','business_transformation','business_execution',
 ...Array.from({length:8},(_,i)=>'business_daybook_'+(i+1)),...LEGACY_GOAL_TOPIC_SUFFIXES.map(s=>'goal_'+s)])
export const isBusinessCoachingSession=id=>businessSessions.has(id)
export const coachStageDialogueInstruction=id=>isBusinessCoachingSession(id)
 ?'BUSINESS COACHING: respond to the client first, then return directly to the earliest open stage objective. Separate facts from assumptions. Seek concrete evidence for each required outcome before advancing. Vary follow-ups, one per turn, with no stage quota. Honor skips, consent, safety and closing.'
 :'Follow the client within the agreed stage. Reflect what matters in their words, answer questions first and explore only as useful. No fixed question count per stage. Ask at most one at a time. Return gently to open objectives before advancing. Honor listening, skips, consent, safety and closing.'
export const COACH_LIVE_INTERRUPTION_RULE='Yield immediately to a human interruption. Listen through the end of their thought, then respond directly to their latest words or correction. Do not finish your cut-off sentence or replay a question by default. Preserve the open stage. An interruption alone supplies no answer or permission.'

export const COACHING_STAGE_COVERAGE_RULE='COACHING MODE: follow registered stages and required question meanings. Address all required points of the current stage before moving on. Clarify gaps naturally; do not repeat resolved points. Wording and reactions are flexible except for evidence-bound questions, measurements and consent. Respect explicit skips, safety and time limits; report unresolved coverage honestly. Never wait for a Director cue.'
export const RELAX_DIALOGUE_PRIORITY_RULE='RELAX MODE: prioritize living, responsive conversation, empathy and space over optional questions. Preserve authored phase order and required practice, consent, safety and closing gates. Let ordinary wording and relevant digressions be natural; return gently to the next phase. Do not force optional questions or fill silence. Never wait for a Director cue.'

// Read only the priority from the admitted authored Clarity schema. Historical
// editions use either spelling. Missing/unknown metadata stays required;
// Relax and its separate practice/consent gates retain their existing policy.
export const nativeCoachingFieldRequired=(spec,field)=>spec?.program!=='clarity'||!['P2','optional'].includes(field?.priority)
