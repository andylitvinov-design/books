// Editorial introductions are independent of live-session admission.
// Serialize only presentation copy and first-party archive-only paths, never
// the pilot's internal prompts, scores, provider asset IDs or admission flags.
import {CARMEN_PILOT} from './pilots/carmen.mjs'
import {CLEOPATRA_PILOT} from './pilots/cleopatra.mjs'
import {CARMEN_GREETING_TEXT} from './carmen-editorial-audio.mjs'
import {CLEOPATRA_GREETING_TEXT} from './cleopatra-editorial-audio.mjs'
import {CARMEN_REVIEW_ROOT,CARMEN_REVIEW_MEDIA} from './carmen-release-evidence.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {CARMEN_MEDIA_STAGED} from './carmen-media-staged.mjs'
import {editorialCoachArchivePath} from './editorial-coach-archive.mjs'

const cleopatraSpanish='Saludos. Soy Cleopatra, tu coach de IA. El verdadero poder comienza por el dominio de uno mismo. En cada persona hay una fuerza aún por descubrir. Exploremos tu singularidad, despertemos tu potencial interior y encontremos el camino hacia lo que realmente deseas.'
const editorial=[
 {pilot:CARMEN_PILOT,greeting:CARMEN_GREETING_TEXT,  portrait:CARMEN_REVIEW_ROOT+CARMEN_REVIEW_MEDIA.find(item=>item.id==='anchor').file},
 {pilot:CLEOPATRA_PILOT,greeting:{...CLEOPATRA_GREETING_TEXT,es:cleopatraSpanish},portrait:null}
]
export function editorialCoachPreviews(locale,activeIds=PUBLIC_COACH_PERSONA_IDS,mediaStaged=CARMEN_MEDIA_STAGED){
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 return editorial.filter(({pilot})=>!activeIds.includes(pilot.id)).map(({pilot,greeting,portrait})=>({
  id:pilot.id,name:pilot.name[lang],role:pilot.role[lang],description:pilot.description[lang],
  symbol:pilot.symbol,topic:pilot.topic,related:pilot.related.slice(),
  archetype:pilot.passport.archetype[lang],style:pilot.passport.style[lang],
  workStyle:pilot.passport.workStyle[lang],greeting:greeting[lang],portrait:mediaStaged?portrait:null,
  directoryPortrait:pilot.id==='carmen'&&mediaStaged&&portrait?'/images/holistic-house/my-coach-motion/carmen-directory-456-v1.webp':null,
  audio:editorialCoachArchivePath(pilot.id,lang),
  motion:pilot.id==='carmen'&&mediaStaged?{
   opening:CARMEN_REVIEW_ROOT+CARMEN_REVIEW_MEDIA.find(item=>item.id==='greeting').file,
   listening:CARMEN_REVIEW_ROOT+CARMEN_REVIEW_MEDIA.find(item=>item.id==='listening').file
  }:null
 }))
}
