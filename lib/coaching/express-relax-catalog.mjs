// A presentation projection of the executable release, never a grant of access.
// Spanish keeps the existing self-guided catalogue. Historical journals and the
// independent exercise library keep their own ordered lesson identities.
import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
import {GUIDED_IMMERSION_EXISTING_COURSE_IDS,GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_PACING,guidedImmersionPractice} from './express-relax-guided-immersion.mjs'
import {VARIED_REST_COURSE_IDS,variedRestCourseCard} from './express-relax-varied-practices.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {EXPRESS_RELAX_LIVE_TIMING} from './express-dialogue-timing.mjs'

export function expressRelaxCatalogDurationSeconds(locale){
 const release=resolveExpressScenarioRelease('mira',locale,FRESH_EXPRESS_SCENARIO_RELEASE)
 return release?.durationSeconds??EXPRESS_RELAX_LIVE_TIMING.durationSeconds
}

export function expressRelaxCatalogCard(coachId,locale,release=resolveExpressScenarioRelease(coachId,locale,FRESH_EXPRESS_SCENARIO_RELEASE)){
 const current=variedRestCourseCard(coachId,locale)
 if(release?.id!==GUIDED_IMMERSION_RELEASE||release.durationSeconds!==GUIDED_IMMERSION_PACING.durationSeconds||
   !release.coachIds?.includes(coachId)||!release.locales?.includes(locale)||
   !resolveExpressScenarioRelease(coachId,locale,release.id))return current
 const practice=guidedImmersionPractice(coachId,locale)
 return practice?.status==='course'?{title:practice.title,description:practice.perspective,methodId:practice.method}:current
}
export function expressRelaxCatalogIds(locale){
 if(locale==='es')return VARIED_REST_COURSE_IDS
 if(!['ru','en'].includes(locale))return []
 const ids=FRESH_EXPRESS_SCENARIO_RELEASE===GUIDED_IMMERSION_RELEASE?GUIDED_IMMERSION_EXISTING_COURSE_IDS:VARIED_REST_COURSE_IDS
 return ids.filter(id=>PUBLIC_COACH_PERSONA_IDS.includes(id)&&resolveExpressScenarioRelease(id,locale,FRESH_EXPRESS_SCENARIO_RELEASE))
}
