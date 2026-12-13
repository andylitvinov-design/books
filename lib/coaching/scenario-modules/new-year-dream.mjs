// One source-owned descriptor. Registering a scenario does not grant provider admission.
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME,newYearDreamInstruction} from '../new-year-dream-session.mjs'
import {NEW_YEAR_DREAM_TOPIC,newYearDreamCard,newYearDreamHref} from '../new-year-dream-entry.mjs'
import {newYearDreamBlueprint,newYearDreamTimeGuidance} from '../new-year-dream-protocol.mjs'
import {newYearDreamScenario,newYearDreamMusicMode} from '../new-year-dream-session.mjs'
import {newYearDreamFlow} from '../new-year-dream-local.mjs'
import {newYearDreamNarration} from '../new-year-dream-guidance.mjs'
import {NEW_YEAR_DREAM_MUSIC,findApprovedDreamMusic,createNewYearDreamMusic} from '../new-year-dream-music.mjs'
const labels=Object.freeze({ru:'Новогодняя медитация',en:'New Year Meditation',es:'Meditación de Año Nuevo'})
export const newYearDreamModule=Object.freeze({
 id:NEW_YEAR_DREAM_ID,release:NEW_YEAR_DREAM_RELEASE,time:NEW_YEAR_DREAM_TIME,
 topic:NEW_YEAR_DREAM_TOPIC,programType:'coaching',renderer:'interactive-guided-v1',
 art:'health',access:'free',scenario:newYearDreamScenario,flow:newYearDreamFlow,audio:newYearDreamNarration,
 music:Object.freeze({track:NEW_YEAR_DREAM_MUSIC,find:findApprovedDreamMusic,create:createNewYearDreamMusic}),
 intro:Object.freeze({ru:'Сегодня можно уделить время одному желанию. Выберите то, что важно вам, и внутренний ресурс для реального шага. Не нужно добиваться особого состояния.',en:'Make a little time for one wish today. Choose what matters to you and an inner resource for a realistic step. There is no need to achieve a particular feeling.',es:'Dedique un poco de tiempo a un deseo. Elija lo que le importa y un recurso interior para un paso realista. No necesita alcanzar un estado particular.'}),
 execution:'local-authored-guidance',personalLiveAdmission:'not-granted',
 reviewVersion:'hh-coach-thematic-transcript-review-v2',
 clock:Object.freeze({exploration:120,integration:540,closing:630,wrapUp:630,
  prompt:'The 12-minute New Year target is advisory. Keep grounding and return safe; after reflection ask if the client is ready to finish. Never infer consent or completion from time.'}),
 card:locale=>Object.freeze({...newYearDreamCard(locale),cta:labels[locale]}),
 guideStage:id=>newYearDreamMusicMode(id)==='ambient',
 href:newYearDreamHref,blueprint:newYearDreamBlueprint,timeGuidance:newYearDreamTimeGuidance,instruction:newYearDreamInstruction
})
