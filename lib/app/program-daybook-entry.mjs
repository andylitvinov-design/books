import {clarityLocale,clarityDaybookPath,clarityOnboardingPath} from './clarity-program.mjs'
import {coachCourseEntryHref} from '../coaching/course-catalog.mjs'
import {safePageAuthReturnPath} from './page-auth-continuation.mjs'
const destinations={'business-efficiency':'business-efficiency-daybook',clarity:'clarity-daybook',goal:'goal-daybook',business:'business-daybook','self-discovery':'self-discovery-daybook','self-discovery-v13':'self-discovery-v13-daybook','anti-stress':'anti-stress-daybook'}
export function programContinuation(program){
 if(!Object.hasOwn(destinations,program))throw new Error('INVALID_PROGRAM')
 return destinations[program]
}
export const programFromContinuation=continuation=>Object.keys(destinations).find(key=>destinations[key]===continuation)||null
// Carry only public lesson navigation through account setup, never a return URL or result ID.
const courseHints={lesson:'programLesson',phase:'programPhase',audio:'programAudio',tab:'programTab'}
function courseDestination(lang,program,base,setup){
 if(!setup)return base
 const query=new URLSearchParams()
 for(const [key,name] of Object.entries(courseHints)){
  const values=setup.getAll(name)
  if(values.length>1)return base
  if(values.length)query.set(key,values[0])
 }
 if(!query.size)return base
 const target=base+(base.includes('?')?'&':'?')+query.toString()
 return safePageAuthReturnPath(target,programContinuation(program),lang)?target:base
}
export function programDaybookPath(locale,program,setup=null){
 programContinuation(program)
 const lang=clarityLocale(locale)
 if(program==='anti-stress')return '/'+lang+'/app/daybook?program=anti-stress'
 if(program==='self-discovery-v13')return courseDestination(lang,program,coachCourseEntryHref(lang,'self-discovery'),setup)
 if(program==='business-efficiency')return courseDestination(lang,program,'/'+lang+'/app/daybook/courses/business-efficiency',setup)
 if(program==='self-discovery')return '/'+lang+'/app/daybook/self-discovery'
 return program==='clarity'?clarityDaybookPath(lang):'/'+lang+'/app/daybook'+(program==='goal'?'?start=vector&goalVersion=2':'/business')
}
export function programOnboardingPath(locale,program,coursePath=null){
 programContinuation(program)
 const lang=clarityLocale(locale)
 if(program==='clarity')return clarityOnboardingPath(lang)
 const setup='/'+(lang==='es'?'en':lang)+'/app/portrait?afterSignIn='+programContinuation(program)+'&programLocale='+lang
 if(!['business-efficiency','self-discovery-v13'].includes(program)||!safePageAuthReturnPath(coursePath,programContinuation(program),lang))return setup
 const query=new URLSearchParams(coursePath.split('?')[1])
 const hints=new URLSearchParams()
 for(const [key,name] of Object.entries(courseHints))if(query.has(key))hints.set(name,query.get(key))
 return setup+(hints.size?'&'+hints.toString():'')
}
