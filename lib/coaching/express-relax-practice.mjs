import {expressRelaxCompletion} from './express-relax-completion.mjs'
import {expressIndependentModule} from './express-relax-independent-practices.mjs'

// Each lesson has one self-guided module with three distinct, authored micropractices.
// No private journal, provider call or course-credit authority.
export function expressSessionPractice(locale,coachId){
 if(!['en','ru','es'].includes(locale))return null
 const lesson=expressRelaxCompletion(coachId)
 if(!lesson)return null
 const module=expressIndependentModule(coachId,locale)
 if(!module||module.exercises.length!==3||module.durationSeconds!==180)return null
 return {id:lesson.current.id,coachId,number:lesson.position,totalSessions:lesson.total,edition:module.edition,durationSeconds:module.durationSeconds,
  title:lesson.current.title[locale],description:module.description,
  slides:module.exercises.map(exercise=>({...exercise,id:lesson.current.id+'-'+exercise.id})),
  returnHref:'/'+locale+'/app/daybook?program=express-relax#exercise-'+coachId}
}

export function initialExpressPractice(){return {index:0,phase:'active'}}
export function moveExpressPractice(state,action,total){
 if(!Number.isInteger(total)||total<1||!Number.isInteger(state?.index)||state.index<0||state.index>=total)return state
 if(action==='restart')return initialExpressPractice()
 if(state.phase!=='active')return state
 if(action==='stop')return {...state,phase:'stopped'}
 if(action==='previous')return {...state,index:Math.max(0,state.index-1)}
 if(action==='next')return state.index===total-1?{...state,phase:'finished'}:{...state,index:state.index+1}
 return state
}

// Optional timer: count only foreground-sized monotonic intervals. It cannot move a slide or save a result.
export function createExpressPracticeTimer(seconds=60,{now=()=>performance.now()}={}){
 if(!Number.isInteger(seconds)||seconds<1||seconds>180||typeof now!=='function')throw Error('EXPRESS_PRACTICE_TIMER_INVALID')
 let elapsed=0,last=null
 const snapshot=()=>({running:last!==null,remaining:Math.max(0,Math.ceil((seconds*1000-elapsed)/1000)),done:elapsed>=seconds*1000})
 function sample(){
  if(last===null)return snapshot()
  const at=now(),gap=at-last
  if(Number.isFinite(gap)&&gap>=0&&gap<=3000)elapsed=Math.min(seconds*1000,elapsed+gap)
  last=Number.isFinite(at)&&elapsed<seconds*1000?at:null
  return snapshot()
 }
 return {snapshot,sample,start(){if(last===null&&elapsed<seconds*1000){const at=now();if(Number.isFinite(at))last=at}return snapshot()},pause(){sample();last=null;return snapshot()}}
}
