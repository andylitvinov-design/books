// Backward-compatible full registry. Public entry surfaces import the lightweight module directly.
import {coachSkillsCompactInstruction} from './coach-dialogue-skills.mjs'
import { buildCoachBiographyInstruction } from './coach-biographies.mjs'
import { buildCoachPersonalityMemoryInstruction } from './coach-personality-memory.mjs'
import { getCoachPresentation } from './persona-presentations.mjs'
import { getCoachStylePassport } from './coach-style-passports.mjs'
import { GENIE_BEHAVIOR_STANDARDS } from './genie-coach-identity.mjs'
import { coachPersonalityBaseInstruction } from './coach-personality-dialogue.mjs'
import {COACH_PERSONA_VERSION,COACH_LOCALES,COACH_SAFETY_RULES,getCoachPersona,normalizeCoachSettings,localCoachText} from './persona-registry-public.mjs'
export * from './persona-registry-public.mjs'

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
      coachSkillsCompactInstruction(id),
      ...COACH_SAFETY_RULES,
    ].join('\n'),
  });
}
