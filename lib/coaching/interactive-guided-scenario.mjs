// A reviewed descriptor of an existing interactive guided format. All clients,
// archive bindings and audio resolution are derived; no provider admission.
import {interactiveGuidedHref} from './interactive-guided-navigation.mjs'
import {createInteractiveGuidedFlow,DREAM_LOCAL_REVIEW_VERSION} from './new-year-dream-local.mjs'
import {createInteractiveGuidedNarration} from './new-year-dream-guidance.mjs'
export function defineInteractiveGuidedScenario({id,release,time,topic,programType='coaching',art='health',clock,card,scenario,blueprint,timeGuidance,instruction,guideText,guideStages,closeOrder=null,voiceVersion,slidePrefix=id+'-',cachePrefix='guided-practice-v1-',music=null,intro=null,published=false}){
 const stages=Object.freeze(guideStages.slice())
 const flow=createInteractiveGuidedFlow({id,release,scenario,blueprint,guideText,closeOrder})
 const audio=createInteractiveGuidedNarration({release,slidePrefix,guideText,stages,version:voiceVersion,cachePrefix})
 return Object.freeze({id,release,time,topic,programType,art,clock,card,scenario,blueprint,timeGuidance,instruction,flow,audio,music,intro,published,
  renderer:'interactive-guided-v1',execution:'local-authored-guidance',personalLiveAdmission:'not-granted',access:'free',reviewVersion:DREAM_LOCAL_REVIEW_VERSION,
  guideStage:stage=>stages.includes(stage),href:(locale,coach)=>interactiveGuidedHref(id,locale,coach)})
}
