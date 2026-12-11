import {clarityLocale,clarityDaybookPath,clarityOnboardingPath} from './clarity-program.mjs'
const destinations={clarity:'clarity-daybook',goal:'goal-daybook',business:'business-daybook','self-discovery':'self-discovery-daybook','self-discovery-v13':'self-discovery-v13-daybook','anti-stress':'anti-stress-daybook'}
export function programContinuation(program){
 if(!Object.hasOwn(destinations,program))throw new Error('INVALID_PROGRAM')
 return destinations[program]
}
export const programFromContinuation=continuation=>Object.keys(destinations).find(key=>destinations[key]===continuation)||null
export function programDaybookPath(locale,program){
 programContinuation(program)
 const lang=clarityLocale(locale)
 if(program==='anti-stress')return '/'+lang+'/app/daybook?program=anti-stress'
 if(program==='self-discovery-v13')return '/'+lang+'/app/daybook/self-discovery?version=13'
 if(program==='self-discovery')return '/'+lang+'/app/daybook/self-discovery'
 return program==='clarity'?clarityDaybookPath(lang):'/'+lang+'/app/daybook'+(program==='goal'?'?start=vector&goalVersion=2':'/business')
}
export function programOnboardingPath(locale,program){
 programContinuation(program)
 const lang=clarityLocale(locale)
 if(program==='clarity')return clarityOnboardingPath(lang)
 return '/'+(lang==='es'?'en':lang)+'/app/portrait?afterSignIn='+programContinuation(program)+'&programLocale='+lang
}
