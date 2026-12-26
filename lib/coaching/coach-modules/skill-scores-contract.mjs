import {COACH_SKILL_KEYS} from '../coach-skill-catalog.mjs'

export function validCoachModuleSkillScores(scores) {
  return Boolean(scores && Object.keys(scores).length === COACH_SKILL_KEYS.length &&
    COACH_SKILL_KEYS.every(key => Object.hasOwn(scores, key) && Number.isInteger(scores[key]) && scores[key] >= 1 && scores[key] <= 10))
}
