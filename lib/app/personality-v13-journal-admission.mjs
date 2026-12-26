import {V14_LOCALIZED_PINS} from '../../data/assessments/v14-localized-pins.mjs'
import {V14_REUSED_RU_EDITIONS} from '../../data/assessments/v14-reused-russian-editions.mjs'
import {buildExplorerEntries} from '../assessments/test-explorer.js'
import {v13LibraryHref} from './personality-v13-journey.mjs'
import {v14LocalizedEntries} from './personality-v14-localized-entry.mjs'
import {registeredV14LocalizedIds,registeredAccountLocalizedIds} from './personality-v14-registration.mjs'
import {NATIVE_COURSE_COMPLETION_PINS} from '../../data/assessments/native-course-completion-v1.mjs'

// Use the same exact published edition as authenticated course bootstrap.
// Never substitute an English entry for a localized receipt or trust a client-supplied registration.
export async function v13JournalEditionAllowed(db,slot,pin){
 if(!pin)return false
 // BRS requires readback of its exact published EN base AND selected edition.
 // Use the same account bootstrap validation as the existing catalog.
 if(slot.definitionKey==='brs'){
  const english=slot.pins.find(p=>p.locale==='en')
  if(!english)return false
  const ids=[...new Set([english.id,pin.id])]
  const rows=(await db.query('select id,content_hash,definition,status from app.assessment_versions where id=any($1::uuid[])',[ids])).rows
  const registered=registeredAccountLocalizedIds(rows)
  if(!ids.every(id=>registered.includes(id)))return false
  const en=buildExplorerEntries({locale:'en',audience:'account',localizedAssessmentIds:registered})
  const selected=pin.locale==='en'?en:v14LocalizedEntries(en,buildExplorerEntries({locale:pin.locale,audience:'account',localizedAssessmentIds:registered}),pin.locale,registered,{selfDiscovery:true})
  return Boolean(v13LibraryHref(slot,pin,pin.locale,selected))
 }
 let entries=buildExplorerEntries({locale:pin.locale,audience:'account'})
 const localized=V14_LOCALIZED_PINS[pin.locale]?.[slot.definitionKey]
 const reused=V14_REUSED_RU_EDITIONS[slot.definitionKey]?.pin
 const native=NATIVE_COURSE_COMPLETION_PINS[slot.definitionKey]?.[pin.locale]
 if(localized?.id===pin.id||reused?.id===pin.id||native?.id===pin.id){
  const rows=native?.id===pin.id?
   (await db.query('select id,content_hash,definition,status from app.assessment_versions where id=any($1::uuid[])',[[pin.id,...(pin.locale==='ru'?[NATIVE_COURSE_COMPLETION_PINS[slot.definitionKey].en.id]:[])]] )).rows:
   (await db.query('select id,content_hash,definition,status from app.assessment_versions where id=$1',[pin.id])).rows
  const registered=native?.id===pin.id?registeredAccountLocalizedIds(rows):registeredV14LocalizedIds(rows)
  if(!registered.includes(pin.id))return false
  entries=v14LocalizedEntries(buildExplorerEntries({locale:'en',audience:'account'}),entries,pin.locale,registered,{selfDiscovery:true})
 }
 return Boolean(v13LibraryHref(slot,pin,pin.locale,entries))
}
