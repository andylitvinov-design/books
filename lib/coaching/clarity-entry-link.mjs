// Public URL construction only. Do not import protocol schemas, homework or session engines here.
import {clarityResumeRunId} from './clarity-resume-scope.mjs'
export function clarityDay(value){
 return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=3?value:
  typeof value==='string'&&/^[123]$/.test(value)?Number(value):null
}
export function clarityCoachHref(href,day,courseRunId=null){
 const n=clarityDay(day)
 if(!n||typeof href!=='string'||!href.startsWith('/')||href.startsWith('//'))return href
 const url=new URL(href,'https://local.invalid')
 if(!/^\/(en|ru|es)\/(my-coach|coaching\/sessions)$/.test(url.pathname))return href
 url.searchParams.set('clarityDay',String(n))
 url.searchParams.delete('courseRunId')
 if(clarityResumeRunId(courseRunId))url.searchParams.set('courseRunId',courseRunId)
 return url.pathname+url.search
}
