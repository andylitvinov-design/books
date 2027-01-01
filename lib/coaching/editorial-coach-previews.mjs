// Public projections only. Never serialize internal prompts, provider IDs or release gates.
import {COACH_MODULE_PACKAGES} from './coach-modules/public-index.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {editorialCoachArchivePath} from './editorial-coach-archive.mjs'
// Published fixed media only: these recordings never participate in live voice admission.
const recordedEditorialIntros=Object.freeze({
 diana:Object.freeze({ru:'/audio/coaches/diana/ru-intro-v1.mp3'}),
})
export function fixedEditorialCoachIntro(id,locale){
 return Object.hasOwn(recordedEditorialIntros,id)?recordedEditorialIntros[id][locale]??null:null
}
export function editorialCoachPreviews(locale,activeIds=PUBLIC_COACH_PERSONA_IDS,mediaStaged){
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 return COACH_MODULE_PACKAGES.staged.filter(p=>!activeIds.includes(p.id)).map(p=>{
  const {persona,passport}=p.publicContent,preview=p.preview,show=mediaStaged??preview.mediaStaged
  const still=mediaStaged===false?null:preview.staticMedia??null
  const portrait=(show?preview.portrait:null)||still?.poster.path||null
  const directoryPortrait=portrait?((show?preview.directoryPortrait:null)||still?.directory.path||null):null
  return {id:p.id,name:persona.name[lang],role:persona.role[lang],description:persona.description[lang],
   symbol:persona.symbol,topic:persona.topic,related:persona.related.slice(),
   archetype:passport.archetype[lang],style:passport.style[lang],workStyle:passport.workStyle[lang],
   greeting:preview.greeting[lang],portrait,directoryPortrait,
   audio:fixedEditorialCoachIntro(p.id,lang)??editorialCoachArchivePath(p.id,lang),motion:show&&preview.motion?{...preview.motion}:null}
 })
}
