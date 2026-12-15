// Read the actual admitted-reference definitions; never read account tables or responses.
import { buildExplorerEntries } from '../lib/assessments/test-explorer.js'
import { PERSONALITY_ASSESSMENT_V13_SLOTS } from '../lib/app/personality-assessment-v13.mjs'
import { v13LibraryHref } from '../lib/app/personality-v13-journey.mjs'
import { PHQ_RU } from '../lib/app/wellbeing-golden.mjs'
import { GAD7_RU_V1 } from '../data/assessments/gad7-ru-v1.js'
import { canonicalCandidates,studioCandidate } from '../lib/assessments/assessment-audio-studio.mjs'
export function courseAudioInventory(){
 const entries=Object.fromEntries(['ru','en','es'].map(locale=>[locale,buildExplorerEntries({locale,audience:'account'})]))
 const defs=new Map(),blocked=[]
 for(const slot of PERSONALITY_ASSESSMENT_V13_SLOTS){
  let available=false
  for(const pin of slot.pins){
   if(!v13LibraryHref(slot,pin,pin.locale,entries[pin.locale]||[]))continue
   const def=entries[pin.locale].find(e=>e.definition?.id===pin.id)?.definition
   if(def){defs.set(def.id,def);available=true}
  }
  if(!available)blocked.push(slot.slotId)
 }
 const native=[PHQ_RU,GAD7_RU_V1.questions.map(q=>q.text)].flatMap((questions,stage)=>questions.map((text,i)=>studioCandidate({id:'wellbeing-v1:question:'+stage+':'+i,locale:'ru',text})))
 return {candidates:[...canonicalCandidates([...defs.values()]),...native],blocked,notes:['WHO-5 external import: no copied questions','All candidates require separate rights, modality and provider review; no personal data']}
}
if(process.argv[1]&&import.meta.url===new URL('file:'+process.argv[1]).href){
 const {candidates,blocked,notes}=courseAudioInventory()
 // No text is exported until an operator explicitly requests the review inventory.
 console.log(JSON.stringify(process.argv.includes('--review-list')?{candidates,blocked,notes}:{count:candidates.length,blocked,notes},null,2))
}
