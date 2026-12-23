import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepareStudioCourseImport} from '../lib/coaching/studio-course-import.mjs'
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
function action({exists=false,partial=false,denied=false}={}){
 const calls=[]
 const db={query:async(sql,args)=>{
  calls.push({sql,args})
  if(sql.startsWith('select pg_advisory'))return {rows:[]}
  if(sql.startsWith('select 1'))return {rows:exists?[{}]:[]}
  if(sql.startsWith('insert'))return {rows:JSON.parse(args[1]).slice(0,partial?1:9).map(x=>({id:x.id,revision:1}))}
  throw Error('unrecognized')
 }}
 const access=async run=>denied?{error:'admin required'}:run(db,owner)
 return {calls,run:new Function('access','prepareStudioCourseImport','rows','randomUUID',server.slice(start,end).replace('export ','')+';return importStudioCourse')(access,prepareStudioCourseImport,published,serial())}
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
