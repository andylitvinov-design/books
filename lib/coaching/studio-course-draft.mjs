// This is an owner-private source document, never the runtime course registry.
import {FREE_STUDIO_COURSE_PRICING,normalizeStudioCoursePricing} from './studio-course-pricing.mjs'
const courseKeys=['kind','published','slug','title','description','scenarios']
export const STUDIO_COURSE_KIND='studio_course_v1'
export const STUDIO_COURSE_LIMIT=24
const locales=['ru','en','es']
const safeId=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value)
const standardId=value=>typeof value==='string'&&/^module_[a-z0-9_]{1,64}_v[1-9][0-9]{0,2}$/.test(value)
const version=value=>Number.isSafeInteger(value)&&value>0&&value<2147483647
const record=x=>Boolean(x&&typeof x==='object'&&!Array.isArray(x))
const exact=(x,keys)=>record(x)&&Object.keys(x).length===keys.length&&keys.every(key=>Object.hasOwn(x,key))
const fail=code=>{throw Error(code)}
const localized=(row,len,required=false)=>{
 if(!exact(row,locales)||locales.some(l=>typeof row[l]!=='string'||row[l].length>len)||
    required&&!row.ru.trim())fail('COURSE_TEXT')
 return Object.fromEntries(locales.map(l=>[l,row[l].trim()]))
}
export const newStudioCourse=()=>({kind:STUDIO_COURSE_KIND,published:false,slug:'',title:{ru:'',en:'',es:''},description:{ru:'',en:'',es:''},scenarios:[],pricing:{...FREE_STUDIO_COURSE_PRICING}})
const latin=Object.freeze({а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'})
export function suggestStudioCourseSlug(title){
 const plain=Array.from(String(title??'').toLowerCase(),letter=>latin[letter]??letter).join('').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const code=plain.replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')
 return (code.length<2||!/[a-z]/.test(code[0])?'course'+(code?'_'+code:''):code).slice(0,36).replace(/_+$/,'')
}
export const studioCourseSourceKey=source=>source.kind+':'+source.id
export function normalizeStudioCourse(source){
 if(!(exact(source,courseKeys)||exact(source,[...courseKeys,'pricing']))||
    source.kind!==STUDIO_COURSE_KIND||source.published!==false)fail('COURSE_SHAPE')
 if(typeof source.slug!=='string'||!/^[a-z][a-z0-9_]{1,35}$/.test(source.slug))fail('COURSE_SLUG')
 if(!Array.isArray(source.scenarios)||source.scenarios.length>STUDIO_COURSE_LIMIT)fail('COURSE_LIMIT')
 const seen=new Set()
 const scenarios=Array.from(source.scenarios,entry=>{
  if(!(exact(entry,['kind','id','revision'])&&entry.kind==='draft'&&safeId(entry.id)&&version(entry.revision))&&
     !(exact(entry,['kind','id'])&&entry.kind==='standard'&&standardId(entry.id)))fail('COURSE_SCENARIO')
  const key=studioCourseSourceKey(entry)
  if(seen.has(key))fail('COURSE_DUPLICATE')
  seen.add(key)
  return entry.kind==='draft'?{kind:'draft',id:entry.id,revision:entry.revision}:{kind:'standard',id:entry.id}
 })
 return {kind:STUDIO_COURSE_KIND,published:false,slug:source.slug,title:localized(source.title,160,true),
  description:localized(source.description,600),scenarios,pricing:normalizeStudioCoursePricing(Object.hasOwn(source,'pricing')?source.pricing:FREE_STUDIO_COURSE_PRICING,scenarios.length)}
}
// The caller supplies only records returned by the verified owner's DB read.
export function assertStudioCourseScenarios(source,standardRows,ownedRows){
 const standards=new Set(standardRows.map(row=>row.id))
 const owned=new Map(ownedRows.filter(row=>row.source?.kind!==STUDIO_COURSE_KIND&&row.source?.published===false)
  .map(row=>[row.id,row.revision]))
 for(const entry of source.scenarios){
  if(entry.kind==='standard'?!standards.has(entry.id):owned.get(entry.id)!==entry.revision)fail('COURSE_SCENARIO_CHANGED')
 }
 return source
}
export function moveStudioCourseScenario(entries,key,offset){
 if(offset!==1&&offset!==-1)return entries
 const first=entries.findIndex(item=>studioCourseSourceKey(item)===key),next=first+offset
 if(first<0||next<0||next>=entries.length)return entries
 const ordered=[...entries];[ordered[first],ordered[next]]=[ordered[next],ordered[first]]
 return ordered
}

// Prepare a private program source for the same standard engine as existing
// released courses. Release/admission are independent, never done here.
export function prepareStudioCourseProgram(source,standardRows,ownedRows,standardSource,compile){
 const course=assertStudioCourseScenarios(normalizeStudioCourse(source),standardRows,ownedRows)
 if(!course.scenarios.length)fail('COURSE_EMPTY')
 if(course.slug.length>20)fail('COURSE_PROGRAM_SLUG')
 const standards=new Map(standardRows.map(row=>[row.id,row])),owned=new Map(ownedRows.map(row=>[row.id,row.source]))
 const program={kind:'program',slug:course.slug,edition:1,published:false,access:'free',
  title:course.title,description:course.description,
  sessions:course.scenarios.map((ref,index)=>{
   const row=ref.kind==='standard'?standardSource(standards.get(ref.id)):owned.get(ref.id)
   const {title,description,stages,interactions}=row
   return {slug:'step_'+String(index+1).padStart(2,'0'),title,description,stages,...(interactions?.length?{interactions}:{})}
  })}
 const rows=compile(program),used=new Set(standardRows.map(row=>row.id))
 if(rows.some(row=>used.has(row.id)))fail('COURSE_PROGRAM_EXISTS')
 // The existing standard course JSON can encode only free access. Do not emit
 // a paid draft as "free" or grant payable status from an administrator's price.
 return course.pricing.mode==='paid'
   ?{program:null,sessionCount:rows.length,pricing:course.pricing,releaseBlock:'checkout_registration_required'}
   :{program,sessionCount:rows.length,pricing:course.pricing}
}
