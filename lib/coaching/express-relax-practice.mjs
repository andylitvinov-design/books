import {expressRelaxCompletion} from './express-relax-completion.mjs'
import {expressRelaxScript} from './express-relax-scripts.mjs'

// Each lesson has one self-guided entry and all existing authored instructions.
// No private journal, provider call or course-credit authority.
export function expressSessionPractice(locale,coachId){
 if(!['en','ru','es'].includes(locale))return null
 const lesson=expressRelaxCompletion(coachId)
 if(!lesson)return null
 const steps=expressRelaxScript(coachId,locale)
 if(!steps?.length||!steps.every(step=>typeof step==='string'&&step.trim()))return null
 return {id:lesson.current.id,coachId,number:lesson.position,totalSessions:lesson.total,
  title:lesson.current.title[locale],description:lesson.current.description[locale],
  slides:steps.map((instruction,index)=>({id:lesson.current.id+'-step-'+(index+1),instruction})),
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
