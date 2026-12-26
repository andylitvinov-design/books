import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkStudioCourseDraft} from '../lib/app/studio-validated-source.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {prepareStudioCourseImport,readStudioCourseImportReceipt} from '../lib/coaching/studio-course-import.mjs'
import {compileStandardProgram,projectStandardScenarios} from '../lib/coaching/standard-scenario-contract.mjs'
import {standardScenarioCandidateTemplate} from '../lib/coaching/protocol-template-seed.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS as published} from '../lib/coaching/scenario-modules/runtime-index.mjs'
const raw=JSON.stringify({...JSON.parse(readFileSync(new URL('../lib/coaching/scenario-modules/program-personal_boundaries-v1.json',import.meta.url),'utf8')),slug:'fixture_course',published:false,access:'free'})
const doc=JSON.parse(raw)
const serial=()=>{let n=0;return ()=>('aaaaaaaa-aaaa-4aaa-8aaa-'+String(++n).padStart(12,'0'))}
const prepare=(x=raw,rows=published)=>prepareStudioCourseImport(x,rows,serial())
test('eight ordered draft lessons pass the real trilingual protocol template compiler without becoming public',()=>{
 const rows=compileStandardProgram(doc)
 assert.deepEqual(rows.map(r=>r.slug.replace('fixture_course_','')),['window','meadow','circle','house','fortress','brook','gate','bridge'])
 assert.deepEqual(projectStandardScenarios(rows),{publicRows:[],runtime:[]})
 for(const row of rows){
  const t=standardScenarioCandidateTemplate(row)
  assert.equal(t.durationSeconds,1200)
  assert.equal(t.stages.length,6);assert.equal(t.fields.length,5)
  assert.equal(t.sessionId,row.id)
  for(const lang of ['ru','en','es'])for(const f of t.fields)assert.ok(f.question[lang].trim())
 }
})
test('import uses exact draft shape, owner-attached references and stable order',()=>{
 const b=prepare();assert.equal(b.drafts.length,8)
 assert.deepEqual(b.course.source.scenarios,b.drafts.map(({id,revision})=>({kind:'draft',id,revision})))
 assert.ok([b.course,...b.drafts].every(x=>x.source.published===false))
})
test('rejects public release claims, unknown format, duplicate/out-of-range references and oversized payloads',()=>{
 for(const x of [{...doc,published:true},{...doc,edition:2},{...doc,access:'paid'},{...doc,provider:'free'},{...doc,sessions:[doc.sessions[0],doc.sessions[0]]},{...doc,sessions:[]}])
   assert.throws(()=>prepare(JSON.stringify(x)))
 assert.throws(()=>prepare('я'.repeat(81000)),/IMPORT_SIZE/)
 assert.throws(()=>prepare(raw,[...published,{program:{slug:doc.slug}}]),/IMPORT_ALREADY_PUBLIC/)
 assert.throws(()=>prepareStudioCourseImport(raw,published,()=>serial()()),/IMPORT_IDS/)
})
const server=readFileSync(new URL('../app/admin/my-coach/scenarios/actions.js',import.meta.url),'utf8')
const start=server.indexOf('export async function importStudioCourse'),end=server.indexOf('export async function checkStudioCourseProgram',start)
const owner='owner-fixture'
function action({exists=false,partial=false,denied=false,duplicate=false,altered=false}={}){
 const calls=[]
 const db={query:async(sql,args)=>{
  calls.push({sql,args})
  if(sql.startsWith('select pg_advisory'))return {rows:[]}
  if(sql.startsWith('select 1'))return {rows:exists?[{}]:[]}
  if(sql.startsWith('insert')){const rows=JSON.parse(args[1]).slice(0,partial?1:9).map(x=>({id:x.id,revision:1,source:x.source}));if(duplicate)rows[1]=rows[0];if(altered)rows[8]={...rows[8],source:{...rows[8].source,pricing:{mode:'paid',currency:'USD',amountMinor:2000,freeLessons:1}}};return {rows}}
  throw Error('unrecognized')
 }}
 const access=async run=>denied?{error:'admin required'}:run(db,owner)
 return {calls,run:new Function('access','prepareStudioCourseImport','rows','randomUUID','canonicalJSON','checkStudioCourseDraft',server.slice(start,end).replace('export ','')+';return importStudioCourse')(access,prepareStudioCourseImport,published,serial(),canonicalJSON,checkStudioCourseDraft)}
}
test('valid signed-in action inserts all nine rows as one owner-scoped batch and returns no credentials',async()=>{
 const {calls,run}=action(),r=await run(raw)
 assert.equal(r.options.length,8)
 assert.equal(calls.length,3)
 assert.deepEqual(calls[1].args,[owner,[doc.slug,...doc.sessions.map(x=>doc.slug+'_'+x.slug)]])
 assert.equal(calls[2].args[0],owner)
 assert.equal(JSON.parse(calls[2].args[1]).length,9)
})
test('denied access, bad input, and collisions make no insert; partial readback aborts',async()=>{
 for(const [options,input,count] of [[{denied:true},raw,0],[{},'{}',0],[{exists:true},raw,2]]){
  const {calls,run}=action(options);assert.ok((await run(input)).error);assert.equal(calls.length,count)
 }
 await assert.rejects(action({partial:true}).run(raw),/COURSE_IMPORT_INCOMPLETE/)
})

test('course editor accepts only a complete exact ordered import receipt and preserves current state otherwise',async()=>{
 const {run}=action(),result=await run(raw)
 assert.deepEqual(readStudioCourseImportReceipt(result,raw),result)
 for(const bad of [
  null,{}, {...result,error:'unconfirmed'}, {...result,options:undefined},
  {...result,options:result.options.slice(0,-1)}, {...result,options:[...result.options].reverse()},
  {...result,options:[{...result.options[0],revision:2},...result.options.slice(1)]},
  {...result,options:[{...result.options[0],title:''},...result.options.slice(1)]},
  {...result,course:{...result.course,revision:2}},
  {...result,course:{...result.course,id:result.options[0].id}},
  {...result,course:{...result.course,source:{...result.course.source,published:true}}}
 ])assert.equal(readStudioCourseImportReceipt(bad,raw),null)
 const editor=readFileSync(new URL('../app/admin/my-coach/scenarios/courses/editor.jsx',import.meta.url),'utf8')
 const code=editor.slice(editor.indexOf('  async function runCourseImport'),editor.indexOf('  async function refresh'))
 const previous={id:'previous',dirty:false},scope={saveLock:{current:false},pendingSave:{current:null},checking:false,refreshing:false,draft:previous,
   window:{confirm:()=>true},setBusy:()=>{},setStatus:()=>{},setSearch:()=>{},setLang:()=>{},setPreview:()=>{},setPriceInput:()=>{},
   studioCoursePriceInput:()=>'',readStudioCourseImportReceipt}
 let mockResult=result
 scope.importStudioCourse=async input=>{assert.equal(input,raw);return mockResult}
 const edits=[]
 scope.setCourses=()=>edits.push('courses');scope.setOptions=()=>edits.push('options');scope.setDraft=()=>edits.push('draft')
 const importCourse=new Function(...Object.keys(scope),code+';return runCourseImport')(...Object.values(scope))
 scope.pendingSave.current={id:'pending'}
 let pendingImportCalls=0
 await importCourse(async()=>{pendingImportCalls++;return raw})
 assert.equal(pendingImportCalls,0);assert.deepEqual(edits,[]);scope.pendingSave.current=null
 mockResult={...result,options:undefined};await importCourse(async()=>raw)
 assert.deepEqual(edits,[])
 mockResult={...result,course:{...result.course,source:{...result.course.source,slug:'another_course'}}};await importCourse(async()=>raw)
 assert.deepEqual(edits,[])
 mockResult=result;await importCourse(async()=>raw)
 assert.deepEqual(edits,['courses','options','draft'])
})

test('import must receive exactly one matching stored source per authored scenario and course',async()=>{
 for(const opts of [{duplicate:true},{altered:true}])await assert.rejects(action(opts).run(raw),/COURSE_IMPORT_INCOMPLETE/)
})

test('an intact receipt for another file, price or lesson name cannot replace the current editor',async()=>{
 const {run}=action(),result=await run(raw)
 assert.deepEqual(readStudioCourseImportReceipt(result,raw),result)
 for(const bad of [
  {...result,course:{...result.course,source:{...result.course.source,slug:'another_course'}}},
  {...result,course:{...result.course,source:{...result.course.source,title:{...result.course.source.title,en:'Another title'}}}},
  {...result,course:{...result.course,source:{...result.course.source,pricing:{mode:'paid',currency:'USD',amountMinor:2000,freeLessons:3}}}},
  {...result,options:[{...result.options[0],title:'Another lesson'},...result.options.slice(1)]}
 ])assert.equal(readStudioCourseImportReceipt(bad,raw),null)
})

test('validate the entire course and every imported lesson before acquiring a write lock',async()=>{
 for(const change of [
  c=>{c.title.es='<b>curso</b>'},
  c=>{c.description.en='https://example.invalid'},
  c=>{c.sessions[0].title.ru='<i>Урок</i>'},
  c=>{c.sessions.at(-1).stages.at(-1).fields[0].question.en='https://example.invalid'},
  c=>{c.sessions[3].description.es='FiLe:demo'}
 ]){
  const input=structuredClone(doc)
  change(input)
  const {calls,run}=action()
  assert.ok((await run(JSON.stringify(input))).error)
  assert.equal(calls.length,0)
 }
})

test('course review rechecks persisted lesson fields without rewriting the draft',()=>{
 const {course,drafts}=prepare()
 assert.doesNotThrow(()=>checkStudioCourseDraft(course.source,drafts))
 drafts.at(-1).source.stages[0].fields[0].question.ru='<b>legacy</b>'
 assert.throws(()=>checkStudioCourseDraft(course.source,drafts),/invalid_source/)
 assert.equal(drafts.at(-1).source.stages[0].fields[0].question.ru,'<b>legacy</b>')
})
