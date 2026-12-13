// One source-owned descriptor. Registering a scenario does not grant provider admission.
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME,newYearDreamInstruction} from '../new-year-dream-session.mjs'
import {NEW_YEAR_DREAM_TOPIC,newYearDreamCard} from '../new-year-dream-entry.mjs'
import {newYearDreamBlueprint,newYearDreamTimeGuidance} from '../new-year-dream-protocol.mjs'
import {newYearDreamScenario} from '../new-year-dream-session.mjs'
import {dreamGuideText,DREAM_RECORDED_VOICE_VERSION} from '../new-year-dream-guidance.mjs'
import {defineInteractiveGuidedScenario} from '../interactive-guided-scenario.mjs'
import {NEW_YEAR_DREAM_MUSIC,findApprovedDreamMusic,createNewYearDreamMusic} from '../new-year-dream-music.mjs'
const labels=Object.freeze({ru:'Новогодняя медитация',en:'New Year Meditation',es:'Meditación de Año Nuevo'})
export const newYearDreamModule=defineInteractiveGuidedScenario({
 id:NEW_YEAR_DREAM_ID,release:NEW_YEAR_DREAM_RELEASE,time:NEW_YEAR_DREAM_TIME,
 topic:NEW_YEAR_DREAM_TOPIC,programType:'coaching',art:'health',published:true,scenario:newYearDreamScenario,
 guideText:dreamGuideText,guideStages:['ground','archetype','resource','embody','future'],closeOrder:['reflection','readiness_after','next_action','action_timing','practice_status'],
 voiceVersion:DREAM_RECORDED_VOICE_VERSION,slidePrefix:'new-year-dream-',cachePrefix:'dream-practice-v1-',
 music:Object.freeze({track:NEW_YEAR_DREAM_MUSIC,find:findApprovedDreamMusic,create:createNewYearDreamMusic}),
 intro:Object.freeze({ru:'Сегодня можно уделить время одному желанию. Выберите то, что важно вам, и внутренний ресурс для реального шага. Не нужно добиваться особого состояния.',en:'Make a little time for one wish today. Choose what matters to you and an inner resource for a realistic step. There is no need to achieve a particular feeling.',es:'Dedique un poco de tiempo a un deseo. Elija lo que le importa y un recurso interior para un paso realista. No necesita alcanzar un estado particular.'}),
 clock:Object.freeze({exploration:120,integration:540,closing:630,wrapUp:630,
  prompt:'The 12-minute New Year target is advisory. Keep grounding and return safe; after reflection ask if the client is ready to finish. Never infer consent or completion from time.'}),
 card:locale=>Object.freeze({...newYearDreamCard(locale),cta:labels[locale]}),
 blueprint:newYearDreamBlueprint,timeGuidance:newYearDreamTimeGuidance,instruction:newYearDreamInstruction
})
