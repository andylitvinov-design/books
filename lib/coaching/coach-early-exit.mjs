import {coachCourseDetailsHref} from './course-catalog.mjs'
import {goalCoachHref} from './coach-program-topics.mjs'

// UI-only elapsed clock: never grants quota or proves session completion.
export const COACH_EARLY_EXIT_SECONDS=17*60
export function coachShouldOfferEarlyExit(seconds,{reviewComplete=false}={}){
 return !reviewComplete&&(!Number.isFinite(seconds)||seconds<COACH_EARLY_EXIT_SECONDS)
}
// A UI route only, not proof of stored results or course completion.
export function coachCompletionDestination(locale,choice){
 const lang=['en','ru','es'].includes(locale)?locale:'en'
 return choice==='daybook'?'/'+lang+'/app/daybook':'/'+lang+'/my-coach'
}
export function coachEarlyExitDestination(locale,sessionId,choice){
 const lang=['en','ru','es'].includes(locale)?locale:'en'
 const root='/'+lang+'/my-coach'
 if(choice!=='switch')return root
 const program=typeof sessionId==='string'?sessionId.split('_')[0]:''
 const goalDestination=goalCoachHref(root,sessionId)
 if(goalDestination!==root)return goalDestination
 if(program==='clarity'||program==='business')return coachCourseDetailsHref(lang,program)
 if(program==='love'||program==='health')return root+'/programs/'+program
 return root+'/programs'
}
