import {EXPRESS_RELAX_LESSONS,EXPRESS_RELAX_VERSION} from './express-relax.mjs'
import {expressRelaxScript} from './express-relax-scripts.mjs'
import {GOAL_V2_WEEKS,MY_GOAL_V2_VERSION,goalV2TapPractice} from './my-goal-v2.mjs'
import {clarityPracticeSteps,clarityPracticeTag} from '../app/clarity-practice.mjs'
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {antiStressScenario,MY_GROUND_TEMPLATE_VERSION} from './anti-stress-course.mjs'
import {psychosomaticsDraftTemplates} from './psychosomatics-draft-templates.mjs'
import {lessonEditorialPassports} from '../inner-growth/course-editorial-passports.js'
import {makePracticeSourceInventory,lookupPracticeSource} from './practice-source-inventory-core.mjs'

// Read-only source adapter for the existing Practice Registry/Protocol Studio.
// Existing published source != automatic recommendation approval.
export function practiceSourceInventory(){
 return makePracticeSourceInventory({
  express:EXPRESS_RELAX_LESSONS,expressVersion:EXPRESS_RELAX_VERSION,expressScript:expressRelaxScript,
  goalWeeks:GOAL_V2_WEEKS,goalVersion:MY_GOAL_V2_VERSION,goalPractice:goalV2TapPractice,
  claritySteps:clarityPracticeSteps,clarityTag:clarityPracticeTag,
  deepSessions:ANTI_STRESS_SESSION_IDS,deepScenario:antiStressScenario,deepGroundVersion:MY_GROUND_TEMPLATE_VERSION,
  psychosomatics:psychosomaticsDraftTemplates(),oporaPassports:lessonEditorialPassports
 })
}
export const resolvePracticeSource=scope=>lookupPracticeSource(practiceSourceInventory(),scope)
