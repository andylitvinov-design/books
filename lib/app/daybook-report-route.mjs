// Lightweight route intent only; not an authorization or course entitlement.
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
const langFor=v=>['en','ru','es'].includes(v)?v:'en'
export function daybookRunReportHref(course,locale){
 if(!uuid(course?.id)||!['clarity','therapy'].includes(course.kind))return null
 const program=course.kind==='therapy'?'anti-stress':'clarity'
 return '/'+langFor(locale)+'/app/daybook?program='+program+'&courseRunId='+encodeURIComponent(course.id)+'&view=reports'
}
export function daybookRunReportSelection(params){
 if(!params?.getAll('view').includes('reports'))return null
 const programs=params.getAll('program')
 if(!programs.some(p=>['clarity','anti-stress'].includes(p)))return null
 const ids=params.getAll('courseRunId')
 const valid=params.getAll('view').length===1&&programs.length===1&&ids.length===1&&uuid(ids[0])
 return {program:valid?programs[0]:null,id:valid?ids[0]:null,invalid:!valid}
}
