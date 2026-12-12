// Source-owned renderer binding; a catalog entry cannot execute arbitrary code or a mismatched scenario.
import NewYearDreamPractice from './new-year-dream-practice'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE} from '@/lib/coaching/new-year-dream-session.mjs'
const renderers=new Map([[NEW_YEAR_DREAM_ID,Object.freeze({release:NEW_YEAR_DREAM_RELEASE,renderer:'new-year-guided',Component:NewYearDreamPractice})]])
export function resolveScenarioModuleRenderer(module){
 const binding=renderers.get(module?.id)
 return binding&&binding.release===module.release&&binding.renderer===module.renderer?binding.Component:null
}
