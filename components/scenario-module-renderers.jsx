// One reviewed host per supported format, not per scenario ID.
import NewYearDreamPractice from './new-year-dream-practice'
const renderers=new Map([['interactive-guided-v1',NewYearDreamPractice]])
export function resolveScenarioModuleRenderer(scenario){return renderers.get(scenario?.renderer)||null}
