// Editorial dialogue policy selected from the admitted session type. No I/O.
export const COACHING_STAGE_COVERAGE_RULE='COACHING MODE: follow registered stages and required question meanings. Address all required points of the current stage before moving on. Clarify gaps naturally; do not repeat resolved points. Wording and reactions are flexible except for evidence-bound questions, measurements and consent. Respect explicit skips, safety and time limits; report unresolved coverage honestly. Never wait for a Director cue.'
export const RELAX_DIALOGUE_PRIORITY_RULE='RELAX MODE: prioritize living, responsive conversation, empathy and space over optional questions. Preserve authored phase order and required practice, consent, safety and closing gates. Let ordinary wording and relevant digressions be natural; return gently to the next phase. Do not force optional questions or fill silence. Never wait for a Director cue.'

// Read only the priority from the admitted authored Clarity schema. Historical
// editions use either spelling. Missing/unknown metadata stays required;
// Relax and its separate practice/consent gates retain their existing policy.
export const nativeCoachingFieldRequired=(spec,field)=>spec?.program!=='clarity'||!['P2','optional'].includes(field?.priority)
