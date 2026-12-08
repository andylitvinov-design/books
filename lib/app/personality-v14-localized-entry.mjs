// The account course may select these exact RU variants without changing the public catalogue.
import {V14_LOCALIZED_RU_PINS} from '../../data/assessments/v14-localized-pins.mjs'
import {getDefinitionById} from '../assessments/definitions.js'
export function v14RussianEntries(en,ru){
 return ru.map(e=>{
  const pin=V14_LOCALIZED_RU_PINS[e.key],base=en.find(x=>x.key===e.key)
  if(!pin||!base?.selectable||base.rightsStatus!=='cleared'||base.free!==true)return e
  const definition=getDefinitionById(pin.id)
  return {...base,definition,guestEligible:false,starterEligible:false,explicitOptIn:true}
 })
}
