import {BE_REFLECTION_PINS as pins} from '../../data/assessments/business-effectiveness-reflection-pins-v2.mjs'
import {instrumentCatalog,employeeTestHref,hseSource} from './business-effectiveness-instruments.mjs'
import {METRICS,MODULES} from './professional-discovery.mjs'
const LOC=['en','ru','es']
const ids=new Set(METRICS.map(x=>x.id))
const STANDARD={
 'be.energy':['cbi-personal','cbi-work'],
 'be.tension':['cbi-work'],
 'be.recovery':['recovery-experience-questionnaire-16'],
 'be.capacity':['cbi-work','cbi-client'],
 'be.delivery':['iwpq-18'],
 'be.meaning':['uwes-9','mwms-19'],
 'be.autonomy':['mwms-19'],
 'be.growth':['uwes-9']
}
// HSE is an organizational context reference, never a measure of individual competence.
// Fairness and learning have no direct HSE factor; the original HH questions remain independent.
const HSE_CONTEXT={
 'org.load':['demands'],'org.schedule':['demands','control'],'org.priority':['role','change'],
 'org.focus':['control','demands'],'org.resources':['manager_support','demands'],
 'org.role':['role'],'org.support':['manager_support','peer_support'],
 'org.safety':['relationships'],'org.coordination':['peer_support','relationships'],
 'org.autonomy':['control'],'org.fairness':[],'org.growth':[]
}
function reflectionPin(key,locale){
 if(!['en','ru'].includes(locale))return null
 const pin=pins.find(p=>p.key===key&&p.locale===locale)
 return pin?.definitionId&&pin.contentHash&&pin.interpretationVersions?.length?pin:null
}
export function reflectionHref(key,locale){
 if(!reflectionPin(key,locale))return null
 return '/'+locale+'/client?startTests='+encodeURIComponent(key)
}
const COURSE_REFLECTIONS={
 'cbi-work':'hh-sustainable-pace',
 'cbi-client':'hh-work-boundaries',
 'uwes-9':'hh-meaning-compass',
 mwms:'hh-motivation-spark',
 // Topic-related private reflection only; never a standardized substitute.
 erq:'hh-emotion-clarity',
 'edmondson-team-psychological-safety':'hh-speaking-up',
 'copsoq-iii':'hh-workload-weather',
 'riasec-interest-profile':'hh-values-direction'
}
export function businessCourseReflection(key,locale){
 const reflection=COURSE_REFLECTIONS[key]
 const pin=reflectionPin(reflection,locale)
 return pin?{title:pin.title,href:reflectionHref(reflection,locale)}:null
}
export function practiceTests(metricIds,locale,{includeHeld=false}={}){
 if(!LOC.includes(locale)||!Array.isArray(metricIds))return []
 const chosen=[...new Set(metricIds.filter(id=>ids.has(id)))]
 const out=[]
 for(const id of chosen){
  for(const x of pins.filter(p=>p.locale===locale&&p.metricIds.includes(id))){
   if(!out.some(t=>t.key===x.key))out.push({...x,kind:'original',href:reflectionHref(x.key,locale),relatedMetrics:x.metricIds.filter(m=>chosen.includes(m))})
  }
  for(const key of STANDARD[id]||[]){
   if(out.some(t=>t.key===key))continue
   const x=instrumentCatalog(locale,'employee').find(t=>t.key===key)
   if(!x)continue
   const href=employeeTestHref(key,locale)
   if(href||includeHeld)out.push({...x,kind:'standard',href,relatedMetrics:chosen.filter(m=>(STANDARD[m]||[]).includes(key))})
  }
 }
 return out
}
export function modulePracticeTests(moduleId,locale,options){
 const selected=MODULES.find(m=>m.id===moduleId)
 return selected?practiceTests(selected.metricIds,locale,options):[]
}
export function organizationHseFactors(id,locale){
 const hse=hseSource(locale)
 if(!hse||!Object.prototype.hasOwnProperty.call(HSE_CONTEXT,id))return []
 return HSE_CONTEXT[id].map(key=>hse.dimensions.find(x=>x.key===key)).filter(Boolean)
}
