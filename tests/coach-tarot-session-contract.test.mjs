import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileStandardScenario,projectStandardScenarios} from '../lib/coaching/standard-scenario-contract.mjs'
import {standardScenarioTopic,standardScenarioInteraction,STANDARD_SCENARIO_GROUP} from '../lib/coaching/standard-scenario-public.mjs'
import {coachCourseSessionBrief,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs'
import {resolveSessionContract,coachCourseProtocolRows} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {authoredProtocolTemplates,authoredStandardScenarioTemplates,seedProtocolTemplates,verifyProtocolTemplateParity} from '../lib/coaching/protocol-template-seed.mjs'
import {sessionBlueprint,THEMATIC_EXPANDED_VERSION} from '../lib/coaching/session-blueprint.mjs'
import {TAROT_SESSION_ID,TAROT_SELECTION_FIELD_ID} from '../lib/coaching/coach-tarot-session-id.mjs'
const source=JSON.parse(readFileSync(new URL('../lib/coaching/scenario-modules/tarot_session-v1.json',import.meta.url),'utf8'))
const template=JSON.parse(readFileSync(new URL('../docs/coaching/tarot-session-v1.template.json',import.meta.url),'utf8'))
test('Tarot is an exact published standard module using the existing 20-minute protocol',()=>{
 const compiled=compileStandardScenario(source)
 assert.equal(compiled.id,TAROT_SESSION_ID)
 assert.deepEqual(standardScenarioInteraction(TAROT_SESSION_ID,'tarot-selection-v1'),{kind:'tarot-selection-v1',fieldId:TAROT_SELECTION_FIELD_ID})
 assert.equal(standardScenarioInteraction(TAROT_SESSION_ID,'unknown'),null)
 assert.equal(compiled.stages.length,6)
 assert.equal(compiled.stages.at(-1).end,20)
 assert.equal(projectStandardScenarios([compiled]).runtime[0].id,TAROT_SESSION_ID)
 assert.ok(STANDARD_SCENARIO_GROUP.sessions.some(s=>s.id===TAROT_SESSION_ID))
 assert.equal(standardScenarioTopic(TAROT_SESSION_ID).title.ru,'Таро-сессия')
 assert.deepEqual(authoredProtocolTemplates().find(({template:t})=>t.sessionId===TAROT_SESSION_ID&&t.releaseId==='')?.template,template)
 for(const locale of ['ru','en','es']){
  const contract=resolveSessionContract({entryKind:'course',courseSessionId:TAROT_SESSION_ID,locale,template})
  assert.equal(contract.kind,'course-ready')
  assert.equal(contract.scenarioVersion,THEMATIC_EXPANDED_VERSION)
  assert.equal(sessionBlueprint(TAROT_SESSION_ID,locale).durationSeconds,1200)
  assert.equal(coachCourseSessionBrief(TAROT_SESSION_ID,locale).plannedSeconds,1200)
  assert.equal(contract.schema.checkpoints.length,10)
  const field=contract.schema.checkpoints.find(f=>f.id===TAROT_SELECTION_FIELD_ID)
  assert.ok(field)
  assert.ok(coachCourseLiveInstruction(TAROT_SESSION_ID,locale,undefined,undefined,template).includes(field.question))
  assert.ok(coachCourseProtocolRows(TAROT_SESSION_ID,[],null,locale,{template}).every(row=>row.status==='not_explored'))
  assert.equal(resolveSessionContract({entryKind:'course',courseSessionId:TAROT_SESSION_ID,locale,resume:true,scenarioVersion:null,template}).kind,'course-unavailable')
 }
})

test('card selection adapter can be reused by a differently named scenario or program lesson',()=>{
 const next=compileStandardScenario({...source,slug:'future_symbolic_reflection',edition:3})
 assert.equal(next.interactions[0].fieldId,'module_future_symbolic_reflection_v3_cards')
 assert.deepEqual(projectStandardScenarios([next]).publicRows[0].interactions,next.interactions)
 assert.equal(projectStandardScenarios([compileStandardScenario({...source,published:false})]).publicRows.length,0)
 for(const interactions of [[{kind:'unreviewed',field:'cards'}],[{kind:'tarot-selection-v1',field:'missing'}],[...source.interactions,...source.interactions],[{kind:'tarot-selection-v1',field:'cards',authority:true}]])assert.throws(()=>compileStandardScenario({...source,interactions}),/STANDARD_SCENARIO_INVALID/)
})

test('scoped release seeding is idempotent and rejects any mismatched authored source',async()=>{
 const inventory=authoredStandardScenarioTemplates();assert.ok(inventory.some(e=>e.template.sessionId===TAROT_SESSION_ID))
 const versions=new Map(),heads=new Map(),key=(...p)=>JSON.stringify(p)
 const db={async query(sql,args=[]){
  if(sql.startsWith('insert into app_private.protocol_templates(')){const [session_id,release_id,version,payload]=args;assert.ok(inventory.some(e=>e.template.sessionId===session_id));const k=key(session_id,release_id,version);if(!versions.has(k))versions.set(k,{session_id,release_id,version,payload});return {rows:[]}}
  if(sql.startsWith('insert into app_private.protocol_template_heads(')){const [session_id,release_id,version]=args;const k=key(session_id,release_id);if(!heads.has(k))heads.set(k,{session_id,release_id,version});return {rows:[]}}
  if(sql.startsWith('select payload from app_private.protocol_templates'))return {rows:[versions.get(key(...args))].filter(Boolean)}
  if(sql.startsWith('select session_id,release_id,version,payload from app_private.protocol_templates where'))return {rows:[...versions.values()].filter(r=>args[0].includes(r.session_id))}
  if(sql.startsWith('select session_id,release_id,version from app_private.protocol_template_heads where'))return {rows:[...heads.values()].filter(r=>args[0].includes(r.session_id))}
  assert.fail('Unexpected unscoped SQL: '+sql)
 }}
 const options={standardModulesOnly:true}
 await seedProtocolTemplates(db,options);await seedProtocolTemplates(db,options)
 assert.equal((await verifyProtocolTemplateParity(db,options)).current,inventory.length)
 const entry=inventory.find(e=>e.template.sessionId===TAROT_SESSION_ID).template
 versions.get(key(entry.sessionId,entry.releaseId,entry.templateVersion)).payload={...entry,durationSeconds:999}
 await assert.rejects(()=>verifyProtocolTemplateParity(db,options),/PROTOCOL_SEED_CONTENT_MISMATCH/)
 await assert.rejects(()=>seedProtocolTemplates(db,options),/PROTOCOL_SEED_CONTENT_MISMATCH/)
})
