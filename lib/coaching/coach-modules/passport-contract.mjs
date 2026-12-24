export const COACH_CHARACTER_V4_FIELDS = Object.freeze(["philosophy", "values", "relationshipRole", "expression"])
export const COACH_MODULE_LOCALES = Object.freeze(['ru', 'en', 'es'])
export const COACH_MODULE_PERSONA_FIELDS = Object.freeze(['name', 'role', 'description', 'approach', 'suitable', 'opening'])
export const COACH_MODULE_PASSPORT_FIELDS = Object.freeze(['archetype', 'style', 'workStyle', 'mission', 'emotionalTone', 'signatureQuestion', 'guardrail'])
export const COACH_MODULE_PROMPT_STAGES = Object.freeze(['goal', 'reality', 'resources', 'options', 'action'])
export const COACH_MODULE_METHODS = Object.freeze(['GROW', 'TGROW', 'WOOP', 'OSKAR', 'Solution-focused', 'Appreciative inquiry'])
export const COACH_MODULE_COMPACT_LISTS = Object.freeze(['tags', 'focus', 'features'])

const localized = value => COACH_MODULE_LOCALES.every(locale => nonblank(value?.[locale]))
const nonblank = value => typeof value === 'string' && Boolean(value.trim())

export function validCoachModulePublicContent(content) {
  const {persona, passport, characterV4, compact} = content ?? {}
  return Boolean(persona && passport && compact &&
    COACH_MODULE_PERSONA_FIELDS.every(key => localized(persona[key])) &&
    Array.isArray(persona.methods) && persona.methods.length > 0 &&
    persona.methods.every(method => COACH_MODULE_METHODS.includes(method)) &&
    COACH_MODULE_LOCALES.every(locale => COACH_MODULE_PROMPT_STAGES.every(key => nonblank(persona.prompts?.[locale]?.[key]))) &&
    COACH_MODULE_PASSPORT_FIELDS.every(key => localized(passport[key])) &&
    Array.isArray(characterV4) && characterV4.length === COACH_CHARACTER_V4_FIELDS.length &&
    characterV4.every(row => Array.isArray(row) && row.length === COACH_MODULE_LOCALES.length && row.every(nonblank)) &&
    localized(compact.character) && localized(compact.quote) &&
    COACH_MODULE_COMPACT_LISTS.every(key => Array.isArray(compact[key]) && compact[key].length > 0 && compact[key].every(localized)))
}
