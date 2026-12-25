import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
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

