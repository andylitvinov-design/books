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

// A course plus its lesson choices is a single imported batch. A partial,
// stale or malformed receipt must not replace the current editor state.
export function readStudioCourseImportReceipt(result,raw){
 try{
  const course=result?.course,options=result?.options
  const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)
  if(result?.error||!uuid(course?.id)||course.revision!==1||!Array.isArray(options))return null
  const source=normalizeStudioCourse(course.source)
  // The generic JSON importer always creates free draft metadata. Match this
  // exact chosen file before replacing the editor; the server separately proves
  // every full stored source, including lesson text and scenario order.
  if(typeof raw!=='string'||new TextEncoder().encode(raw).length>STUDIO_COURSE_IMPORT_MAX_BYTES)return null
  const input=JSON.parse(raw)
  if(input?.published!==false||input?.edition!==1)return null
  const compiled=compileStandardProgram(input)
  const expected=normalizeStudioCourse({kind:STUDIO_COURSE_KIND,published:false,slug:input.slug,title:input.title,
    description:input.description,scenarios:source.scenarios})
  if(JSON.stringify(source)!==JSON.stringify(expected)||!source.scenarios.length||
     source.scenarios.length!==options.length||compiled.length!==options.length)return null
  const choices=source.scenarios.map((ref,index)=>{
   const option=options[index]
   if(ref.kind!=='draft'||!uuid(ref.id)||ref.id===course.id||ref.revision!==1||option?.kind!=='draft'||
      option.id!==ref.id||option.revision!==1||typeof option.title!=='string'||!option.title.trim()||option.title.length>160||option.title!==input.sessions[index]?.title?.ru)
     throw Error('COURSE_IMPORT_RECEIPT')
   return {kind:'draft',id:ref.id,revision:1,title:option.title}
  })
  return {course:{id:course.id,revision:1,source},options:choices}
 }catch{return null}
}
