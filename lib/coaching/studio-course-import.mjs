import {compileStandardProgram} from './standard-scenario-contract.mjs'
import {checkStudioSource} from './studio-standard-draft.mjs'
import {prepareStudioCourseProgram,STUDIO_COURSE_KIND,normalizeStudioCourse} from './studio-course-draft.mjs'
export const STUDIO_COURSE_IMPORT_MAX_BYTES=160000
export function prepareStudioCourseImport(raw,standardRows,randomId,{pricing}={}){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>STUDIO_COURSE_IMPORT_MAX_BYTES)throw Error('IMPORT_SIZE')
 const input=JSON.parse(raw)
 if(input?.published!==false||input?.edition!==1)throw Error('IMPORT_DRAFT_ONLY')
 const compiled=compileStandardProgram(input)
 if(standardRows.some(row=>row.program?.slug===input.slug))throw Error('IMPORT_ALREADY_PUBLIC')
 const drafts=compiled.map((row,i)=>{
   const {title,description,stages,interactions}=input.sessions[i]
   const source={slug:row.slug,edition:1,published:false,title,description,stages,...(interactions?{interactions}:{})}
   checkStudioSource(source,standardRows)
   return {id:randomId(),revision:1,source}
 })
 const id=randomId()
 if(new Set([id,...drafts.map(d=>d.id)]).size!==drafts.length+1)throw Error('IMPORT_IDS')
 const course=normalizeStudioCourse({kind:STUDIO_COURSE_KIND,published:false,slug:input.slug,title:input.title,
   description:input.description,...(pricing?{pricing}:{}),scenarios:drafts.map(({id,revision})=>({kind:'draft',id,revision}))})
 prepareStudioCourseProgram(course,standardRows,drafts,()=>null,compileStandardProgram)
 return {course:{id,revision:1,source:course},drafts}
}
