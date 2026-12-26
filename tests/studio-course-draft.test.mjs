import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {checkStudioCourseDraft} from '../lib/app/studio-validated-source.mjs'
import {assertStudioCourseScenarios,moveStudioCourseScenario,newStudioCourse,normalizeStudioCourse,suggestStudioCourseSlug} from '../lib/coaching/studio-course-draft.mjs'
const draft={kind:'draft',id:'12f2c794-98b4-4577-bc65-b4228ad21571',revision:3}
const standard={kind:'standard',id:'module_example_v1'}
const source=(items=[])=>({...newStudioCourse(),slug:'test_course',title:{ru:'  Курс  ',en:'',es:''},scenarios:items})
test('a private course can be saved before adding any scenarios',()=>{
 const normalized=normalizeStudioCourse(source())
 assert.equal(normalized.published,false)
 assert.equal(normalized.title.ru,'Курс')
 assert.deepEqual(normalized.scenarios,[])
})
test('course title provides an editable safe slug without transliterating private data elsewhere',()=>{
 assert.equal(suggestStudioCourseSlug('Коучинг цели'),'kouching_tseli')
 assert.equal(suggestStudioCourseSlug('2027!'),'course_2027')
 assert.equal(suggestStudioCourseSlug('The Stress & Recovery™'),'the_stress_recovery')
})
test('mixed course preserves explicit order and pins draft revisions',()=>{
 const v=normalizeStudioCourse(source([standard,draft]))
 assert.deepEqual(v.scenarios,[standard,draft])
 assert.deepEqual(moveStudioCourseScenario(v.scenarios,'draft:'+draft.id,-1),[draft,standard])
 assert.deepEqual(v.scenarios,[standard,draft])
})
test('a draft cannot publish itself, append raw payload, duplicate references or encode URLs',()=>{
 for(const invalid of [
  {...source(),published:true},{...source(),token:'test'},
  source([draft,{...draft,revision:4}]),source([{kind:'standard',id:'https://example.org'}]),
  source(Array(25).fill(draft))
 ]) assert.throws(()=>normalizeStudioCourse(invalid))
})
test('foreign, stale, non-draft and invalid builtin scenarios cannot be saved',()=>{
 const v=normalizeStudioCourse(source([draft,standard])),known=[standard]
 for(const owned of [[],[{...draft,revision:4,source:{published:false}}],[{...draft,source:{kind:'studio_course_v1',published:false}}],[{...draft,source:{published:true}}]])
  assert.throws(()=>assertStudioCourseScenarios(v,known,owned),/COURSE_SCENARIO_CHANGED/)
 const correct=[{...draft,source:{published:false}}]
 assert.equal(assertStudioCourseScenarios(v,known,correct),v)
 assert.throws(()=>assertStudioCourseScenarios(v,[],correct),/COURSE_SCENARIO_CHANGED/)
})
test('server write and release boundaries keep the owner condition and never convert a course to a scenario',()=>{
 const actions=fs.readFileSync(new URL('../app/admin/my-coach/scenarios/actions.js',import.meta.url),'utf8')
 const sql=actions.slice(actions.indexOf('export async function saveStudioCourse'))
 assert.match(sql,/return access\(async\(db,owner\)=>/)
 assert.match(sql,/where owner_id=\$1 and id=any\(\$2::uuid\[\]\)/)
 assert.match(sql,/assertStudioCourseScenarios\(source,rows,selected\)/)
 assert.match(sql,/where owner_id=\$1 and id=\$2 and revision=\$4 and source->>'kind'=\$5/)
 assert.match(actions,/where scenario.id=\$1 and scenario.owner_id=\$3 and \(scenario.source->>'kind'\) is distinct from \$4/)
 assert.match(actions,/actor = await requireAdminActor\(\)/)
 assert.doesNotMatch(sql,/insert into app_private\.protocol_templates|activate|publishCourse/)
})
test('saving a scenario cannot overwrite a saved course at the same owner, ID and revision',()=>{
 const actions=fs.readFileSync(new URL('../app/admin/my-coach/scenarios/actions.js',import.meta.url),'utf8')
 const save=actions.slice(actions.indexOf('export async function saveSource'),actions.indexOf('export async function listSources'))
 assert.match(save,/COACH_STUDIO_ID\.test\(id\)/)
 assert.match(save,/revision>=2147483647/)
 assert.match(save,/where owner_id=\$1 and id=\$2 and revision=\$4 and \(source->>'kind'\) is distinct from \$5 returning revision/)
 assert.match(save,/\[owner,id,JSON\.stringify\(source\),revision,STUDIO_COURSE_KIND\]/)
 assert.match(save,/on conflict do nothing returning revision/)
})
import {prepareStudioCourseProgram} from '../lib/coaching/studio-course-draft.mjs'
import {compileStandardScenario,compileStandardProgram} from '../lib/coaching/standard-scenario-contract.mjs'
import {studioSource} from '../lib/coaching/studio-standard-draft.mjs'
const textAll=value=>({ru:value,en:value,es:value})
const stages=['situation','method','insight','support','integration'].map((id,i)=>({
 id,label:textAll('Stage '+i),fields:[{key:id,label:textAll('Field '+i),question:textAll('Synthetic question '+i)}]
}))
const s1={slug:'standard_one',edition:1,published:true,title:textAll('Standard one'),description:textAll('Synthetic'),stages}
const s2={...s1,slug:'draft_one',published:false,title:textAll('Draft one')}
const builtin=compileStandardScenario(s1)
test('actual standard program compiler accepts a private course from separately authored scenarios in draft order',()=>{
 const course={...source([draft,{kind:'standard',id:builtin.id}]),title:textAll('Course'),description:textAll('Example description')}
 const result=prepareStudioCourseProgram(course,[builtin],[{...draft,source:s2}],studioSource,compileStandardProgram)
 assert.equal(result.sessionCount,2)
 assert.equal(result.program.published,false)
 assert.deepEqual(result.program.sessions.map(x=>x.title.ru),['Draft one','Standard one'])
 assert(compileStandardProgram(result.program).every(row=>row.published===false))
 assert.throws(()=>prepareStudioCourseProgram({...course,scenarios:[]},[builtin],[],studioSource,compileStandardProgram),/COURSE_EMPTY/)
 assert.throws(()=>prepareStudioCourseProgram({...course,title:{...course.title,en:''}},[builtin],[{...draft,source:s2}],studioSource,compileStandardProgram),/STANDARD_PROGRAM_INVALID/)
})


test('lost response recovery returns only the exact next owner revision and same source kind',async()=>{
 const actions=fs.readFileSync(new URL('../app/admin/my-coach/scenarios/actions.js',import.meta.url),'utf8')
 const helper=actions.slice(actions.indexOf('async function exactStudioSaveReceipt'),actions.indexOf('export async function saveSource'))
 const courseStart=actions.indexOf('export async function saveStudioCourse')
 const courseEnd=actions.indexOf('\n}\n',courseStart)
 assert.ok(courseStart>=0&&courseEnd>courseStart)
 const courseAction=actions.slice(courseStart,courseEnd+3).replace('export async','async')
 const scenarioAction=actions.slice(actions.indexOf('export async function saveSource'),actions.indexOf('export async function listSources')).replace('export async','async')
 const owner='owner-one',other='owner-two',courseId='12f2c794-98b4-4577-bc65-b4228ad21570'
 const records=new Map();let activeOwner=owner,writeCount=0
 const key=(owner,id)=>owner+' '+id
 const db={query:async(sql,p)=>{
  const [who,id,json,rev,kind]=p
  const k=key(who,id),existing=records.get(k)
  if(sql.startsWith('select id,revision,source')){
   return {rows:id.flatMap(x=>{const item=records.get(key(who,x));return item&&item.source.kind!==json?[{id:x,...item}]:[]})}
  }
  if(sql.startsWith('insert')){
   if(existing)return {rows:[]}
   records.set(k,{revision:1,source:JSON.parse(json)});writeCount++;return {rows:[{revision:1}]}
  }
  const kindMatches=existing&&(sql.includes('is distinct from')?existing.source.kind!==kind:existing.source.kind===kind)
  if(sql.startsWith('update')){
   if(!kindMatches||existing.revision!==rev)return {rows:[]}
   const revision=rev+1;records.set(k,{revision,source:JSON.parse(json)});writeCount++;return {rows:[{revision}]}
  }
  assert.match(sql,/where owner_id=\$1 and id=\$2 and source=\$3::jsonb and revision=\$4/)
  return {rows:kindMatches&&existing.revision===rev&&JSON.stringify(existing.source)===json?[{revision:rev}]:[]}
 }}
 const harness=new Function('access','COACH_STUDIO_ID','normalizeStudioCourse','assertStudioCourseScenarios','STUDIO_COURSE_KIND','rows','checkStudioSource','checkStudioCourseDraft',helper+scenarioAction+courseAction+';return {saveSource,saveStudioCourse}')
 const {saveSource,saveStudioCourse}=harness(fn=>fn(db,activeOwner),/^[a-f0-9-]{36}$/,normalizeStudioCourse,assertStudioCourseScenarios,'studio_course_v1',[builtin],()=>{},checkStudioCourseDraft)
 const plan=source([draft]),scenario={...s2,slug:'source_one'}
 records.set(key(owner,draft.id),{revision:3,source:scenario})
 for(const field of ['title','description']){
  const unsafe={...plan,[field]:{...plan[field],en:'<b>Test</b>'}}
  assert.ok((await saveStudioCourse(courseId,0,unsafe)).error)
  assert.equal(writeCount,0)
 }
 const rejectedLegacy={...scenario,description:{...scenario.description,en:'<b>legacy</b>'}}
 records.set(key(owner,draft.id),{revision:3,source:rejectedLegacy})
 assert.match((await saveStudioCourse(courseId,0,plan)).error,/поля|сценар/)
 assert.equal(writeCount,0)
 records.set(key(owner,draft.id),{revision:3,source:scenario})
 assert.deepEqual(await saveStudioCourse(courseId,0,plan),{revision:1})
 assert.deepEqual(await saveStudioCourse(courseId,0,plan),{revision:1})
 assert.equal(writeCount,1)
 // Recover the exact previously committed revision, but disallow a new
 // course save linked to a legacy scenario rejected by the shared schema.
 records.set(key(owner,draft.id),{revision:3,source:rejectedLegacy})
 assert.deepEqual(await saveStudioCourse(courseId,0,plan),{revision:1})
 assert.match((await saveStudioCourse(courseId,1,plan)).error,/поля|сценар/)
 assert.equal(writeCount,1)
 records.set(key(owner,draft.id),{revision:4,source:scenario})
 assert.deepEqual(await saveStudioCourse(courseId,0,plan),{revision:1})
 assert.match((await saveStudioCourse(courseId,0,{...plan,title:{...plan.title,ru:'Different'}})).error,/изменился/)
 assert.match((await saveStudioCourse(courseId,1,plan)).error,/изменился/)
 assert.equal(writeCount,1)
 activeOwner=other
 assert.match((await saveStudioCourse(courseId,0,plan)).error,/изменился/)
 activeOwner=owner
 assert.match((await saveSource(courseId,0,normalizeStudioCourse(plan))).error,/Версия/)
 assert.equal(writeCount,1)
 const updated={...plan,scenarios:[{...draft,revision:4}]}
 assert.deepEqual(await saveStudioCourse(courseId,1,updated),{revision:2})
 assert.deepEqual(await saveStudioCourse(courseId,1,updated),{revision:2})
 assert.match((await saveStudioCourse(courseId,0,plan)).error,/изменился/)
 assert.equal(writeCount,2)
 const scenarioId='12f2c794-98b4-4577-bc65-b4228ad21572'
 assert.deepEqual(await saveSource(scenarioId,0,scenario),{revision:1})
 assert.deepEqual(await saveSource(scenarioId,0,scenario),{revision:1})
 assert.match((await saveSource(scenarioId,0,{...scenario,slug:'other'})).error,/Версия/)
 assert.equal(writeCount,3)
})

import {studioCoursePriceMinor} from '../lib/coaching/studio-course-pricing.mjs'
test('editor retries exact authorized course price and lesson order without discarding later edits',async()=>{
 const editor=fs.readFileSync(new URL('../app/admin/my-coach/scenarios/courses/editor.jsx',import.meta.url),'utf8')
 const start=editor.indexOf('  function currentCourseSource()'),end=editor.indexOf('  async function importCourse')
 assert.ok(start>=0&&end>start)
 const initial={...source([standard,draft]),pricing:{mode:'paid',currency:'USD',amountMinor:2000,freeLessons:1}}
 const calls=[];let status='',courses=[]
 const scope={draft:{id:'d31b6b1d-1050-49dc-b135-aa11a1178511',revision:3,source:initial,dirty:true},selected:initial,priceInput:'20',
  saveLock:{current:false},pendingSave:{current:null},normalizeStudioCourse,studioCoursePriceMinor,window:{confirm:()=>true},
  setBusy:()=>{},setStatus:x=>status=x,setPreview:()=>{},setCourses:fn=>courses=fn(courses),
  setDraft:row=>{scope.draft=typeof row==='function'?row(scope.draft):row;scope.selected=scope.draft.source},
  saveStudioCourse:async(id,revision,source)=>{calls.push({id,revision,source:structuredClone(source)});if(calls.length===1)throw Error('lost reply');return {revision:revision+1}}}
 const {saveDraft,closePendingSave}=new Function('scope','with(scope){'+editor.slice(start,end)+';return {saveDraft,closePendingSave}}')(scope)
 await saveDraft()
 assert.equal(calls.length,1);assert.equal(scope.pendingSave.current.source.pricing.amountMinor,2000)
 scope.selected={...scope.selected,title:{...scope.selected.title,ru:'Новое название'},scenarios:[draft,standard]};scope.draft={...scope.draft,source:scope.selected,dirty:true};scope.priceInput='25'
 await saveDraft();assert.equal(calls.length,1)
 await saveDraft(true)
 assert.deepEqual(calls[0],calls[1]);assert.equal(scope.draft.revision,4);assert.equal(scope.draft.dirty,true)
 assert.equal(scope.draft.source.title.ru,'Новое название');assert.deepEqual(scope.draft.source.scenarios,[draft,standard]);assert.equal(scope.priceInput,'25')
 assert.equal(courses[0].source.pricing.amountMinor,2000);assert.match(status,/Новые изменения не сохранены/)
 await saveDraft();assert.equal(calls[2].source.pricing.amountMinor,2500);assert.deepEqual(calls[2].source.scenarios,[draft,standard]);assert.equal(calls[2].revision,4)
 assert.equal(scope.draft.dirty,undefined);assert.equal(scope.pendingSave.current,null)
 scope.pendingSave.current={id:scope.draft.id};closePendingSave();assert.equal(scope.pendingSave.current,null);assert.equal(scope.draft.dirty,true);assert.equal(calls.length,3)
})
