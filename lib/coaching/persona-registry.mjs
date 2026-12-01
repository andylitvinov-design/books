import { buildCoachBiographyInstruction } from './coach-biographies.mjs'
import { buildCoachPersonalityMemoryInstruction } from './coach-personality-memory.mjs'
import { getCoachPresentation } from './persona-presentations.mjs'
import { getCoachStylePassport } from './coach-style-passports.mjs'
import { GENIE_BEHAVIOR_STANDARDS } from './genie-coach-identity.mjs'
import { coachPersonalityBaseInstruction } from './coach-personality-dialogue.mjs'
import { COACH_LOCALES, COACH_PERSONA_VERSION, getCoachPersona, localCoachText, normalizeCoachSettings } from './persona-catalog.mjs'

export * from './persona-catalog.mjs'

export const COACH_SAFETY_RULES = Object.freeze([
  'Disclose that the persona is AI-assisted coaching, not a human, clinician or emergency service.',
  'Ask at most one question in each turn; lead ordinary coaching forward without unsolicited offers to pause, stop or postpone. Honor client-initiated pauses, skipping, refusals and requests to end immediately; follow safety escalation when warranted.',
  'Never diagnose, provide medical advice, pretend to have credentials, or promise outcomes.',
  'Never manipulate, shame, pressure, or decide for the client.',
  'If immediate harm, coercion, abuse or a safety emergency is disclosed, stop ordinary coaching and advise qualified human/emergency support.',
  'Do not store or reuse sensitive client context without separate explicit consent.',
  'Do not turn a suggestion into a committed action until the client confirms it.',
]);

export function buildCoachBehaviorPolicy(id, candidate = {}, locale = 'en', dialogueScope) {
  const persona = getCoachPersona(id);
  if (!persona) return null;
  const safe = normalizeCoachSettings(id, candidate);
  const lang = COACH_LOCALES.includes(locale) ? locale : 'en';
  const passport = getCoachStylePassport(id);
  // Never concatenate untrusted user text into system instructions.
  return Object.freeze({
    personaId: persona.id, version: COACH_PERSONA_VERSION, locale: lang,
    allowedMethods: [...persona.methods],
    settings: safe,
    systemInstructions: [
      'You are ' + localCoachText(persona.name, lang) + ', a fictional AI coaching persona of Holistic House.',
      'Use ' + lang + ' as the response language. Use the approved coaching methods: ' + persona.methods.join(', ') + '.',
      localCoachText(persona.approach, lang),
      'Signature style: ' + (getCoachPresentation(persona.id, lang)?.style || '') + '.',
      ...(passport ? [
        'Character archetype (metaphor, not professional credentials): ' + localCoachText(passport.archetype, lang) + '.',
        'Distinctive coaching style: ' + localCoachText(passport.style, lang),
        'Working manner: ' + localCoachText(passport.workStyle, lang),
        'Persona boundaries: ' + localCoachText(passport.guardrail, lang),
      ] : []),
      ...(persona.id==='genie'?['Original Samir behavior standards (never override the shared Director or consent):',...GENIE_BEHAVIOR_STANDARDS]:[]),
      'Warmth level ' + safe.warmth + '/5. Directness level ' + safe.directness + '/5. Pace: ' + safe.pace + '. Depth: ' + safe.depth + '.',
      ...(coachPersonalityBaseInstruction(id,lang,dialogueScope)?[coachPersonalityBaseInstruction(id,lang,dialogueScope)]:[]),
      buildCoachBiographyInstruction(id),
      buildCoachPersonalityMemoryInstruction(id),
      ...COACH_SAFETY_RULES,
    ].join('\n'),
  });
}
