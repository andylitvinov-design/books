import {validCoachModuleSkillScores} from './coach-modules/skill-scores-contract.mjs'
import {COACH_SKILL_KEYS} from './coach-skill-catalog.mjs'
import {
  COACH_CHARACTER_V4_FIELDS, COACH_MODULE_COMPACT_LISTS, COACH_MODULE_LOCALES,
  COACH_MODULE_METHODS, COACH_MODULE_PASSPORT_FIELDS, COACH_MODULE_PERSONA_FIELDS,
  COACH_MODULE_PROMPT_STAGES, validCoachModulePublicContent,
} from './coach-modules/passport-contract.mjs'

const textLimit = 2000
const fromKeys = (keys, read) => Object.fromEntries(keys.map(key => [key, read(key)]))
export const COACH_STUDIO_SLUG = /^[a-z][a-z0-9-]{1,63}$/
export const COACH_STUDIO_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/

export function readCoachStudioDraft(form) {
  function read(name) {
    const value = form.get(name)
    if (value === null) return ''
    if (typeof value !== 'string' || value.length > textLimit || value.includes('\0')) throw new Error('INVALID_FIELD')
    return value.trim()
  }

  const id = read('id')
  const revision = Number(read('revision'))
  const slug = read('slug')
  if (!COACH_STUDIO_ID.test(id) || !/^\d+$/.test(read('revision')) ||
    !Number.isSafeInteger(revision) || revision >= 2147483647 ||
    !COACH_STUDIO_SLUG.test(slug) || ['constructor', 'prototype', '__proto__'].includes(slug)) {
    throw new Error('INVALID_IDENTITY')
  }

  const localized = name => fromKeys(COACH_MODULE_LOCALES, locale => read(name + '.' + locale))
  const persona = {
    id: slug,
    ...fromKeys(COACH_MODULE_PERSONA_FIELDS, key => localized('persona.' + key)),
    prompts: fromKeys(COACH_MODULE_LOCALES, locale =>
      fromKeys(COACH_MODULE_PROMPT_STAGES, key => read('prompts.' + locale + '.' + key))),
    methods: COACH_MODULE_METHODS.filter(method => form.has('method.' + method)),
  }
  const publicContent = {
    persona,
    passport: fromKeys(COACH_MODULE_PASSPORT_FIELDS, key => localized('passport.' + key)),
    characterV4: COACH_CHARACTER_V4_FIELDS.map(key =>
      ['en', 'ru', 'es'].map(locale => read('characterV4.' + key + '.' + locale))),
    compact: {
      character: localized('compact.character'),
      quote: localized('compact.quote'),
      ...fromKeys(COACH_MODULE_COMPACT_LISTS, key => {
        const item = localized('compact.' + key)
        return Object.values(item).some(Boolean) ? [item] : []
      }),
    },
  }
  const skillScores = {}
  for (const key of COACH_SKILL_KEYS) {
    const value = read('skill.' + key)
    if (!value) continue
    if (!/^(?:[1-9]|10)$/.test(value)) throw new Error('INVALID_SCORE')
    skillScores[key] = Number(value)
  }

  return {id, revision, slug, draft: {publicContent, skillScores}}
}

export function inspectCoachStudioDraft({publicContent, skillScores}) {
  return {
    passportComplete: validCoachModulePublicContent(publicContent),
    scoresComplete: validCoachModuleSkillScores(skillScores),
    missingSkills: COACH_SKILL_KEYS.filter(key => !Object.hasOwn(skillScores, key)),
  }
}

/** Create an unsaved settings template, not a copy of a coach identity or release. */
export function coachStudioSettingsTemplate(content) {
  const source=content?.publicContent
  const text=value=>typeof value==='string'&&value.length<=textLimit&&!value.includes('\0')?value:''
  const localized=value=>fromKeys(COACH_MODULE_LOCALES,locale=>text(value?.[locale]))
  const publicContent={
    persona:{
      methods:COACH_MODULE_METHODS.filter(method=>Array.isArray(source?.persona?.methods)&&source.persona.methods.includes(method)),
      prompts:fromKeys(COACH_MODULE_LOCALES,locale=>fromKeys(COACH_MODULE_PROMPT_STAGES,key=>text(source?.persona?.prompts?.[locale]?.[key]))),
    },
    passport:fromKeys(COACH_MODULE_PASSPORT_FIELDS,key=>localized(source?.passport?.[key])),
    characterV4:COACH_CHARACTER_V4_FIELDS.map((_,index)=>['en','ru','es'].map((locale,i)=>text(source?.characterV4?.[index]?.[i]))),
  }
  const skillScores={}
  for(const key of COACH_SKILL_KEYS){
    const value=content?.skillScores?.[key]
    if(Number.isSafeInteger(value)&&value>=1&&value<=10)skillScores[key]=value
  }
  return {publicContent,skillScores}
}
