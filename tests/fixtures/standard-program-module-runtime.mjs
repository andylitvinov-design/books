import assert from 'node:assert/strict'
import {STANDARD_PROGRAM_GROUPS,standardScenarioTopic,canAutoEnterStandardScenario} from '../../lib/coaching/standard-scenario-public.mjs'
import {COACH_PROGRAM_GROUPS,goalTopicById} from '../../lib/coaching/coach-program-topics.mjs'
import {coachCourseSessionBrief} from '../../lib/coaching/coach-course-journey.mjs'
import {coachCourseMenuEntries} from '../../lib/coaching/my-coach-course-menu.mjs'
import {resolveSessionContract} from '../../lib/coaching/coach-course-protocol-schema.mjs'
import {authoredProtocolTemplates} from '../../lib/coaching/protocol-template-seed.mjs'
const group=STANDARD_PROGRAM_GROUPS.find(g=>g.slug==='fixture_program')
assert.equal(group.edition,2)
assert.deepEqual(group.sessions.map(s=>s.number),[1,2])
assert.ok(COACH_PROGRAM_GROUPS.some(g=>g.id===group.id))
assert.ok(goalTopicById('module_fixture_program_first_v1'))
assert.equal(goalTopicById('module_fixture_program_first_v3'),null)
const templates=authoredProtocolTemplates().filter(e=>e.template.sessionId.startsWith('module_fixture_program_'))
assert.equal(templates.length,4)
for(const lang of ['ru','en','es']){
 const entries=coachCourseMenuEntries(lang,'mira',[])
 const row=entries.find(e=>e.id===group.id)
 assert.equal(row.sessions.length,2)
 assert.equal(row.count,2)
 assert.deepEqual(row.variants,[])
 assert.deepEqual(row.summary.split(' · '),({ru:['2 сессии','по 20 мин','Бесплатно'],en:['2 sessions','20 min each','Free'],es:['2 sesiones','20 min por sesión','Gratis']})[lang])
 assert.equal(entries.filter(e=>e.id.startsWith('module-program-fixture_program')).length,1)
 for(const [i,session] of row.sessions.entries()){
  const topic=standardScenarioTopic(session.id)
  assert.ok(topic)
  assert.equal(session.href,'/'+lang+'/coaching/sessions?coach=mira&goalCourse='+session.id)
  const brief=coachCourseSessionBrief(session.id,lang)
  assert.equal(brief.sessionNumber,i+1)
  assert.equal(brief.sessionCount,2)
  const template=templates.find(e=>e.template.sessionId===session.id).template
  const c=resolveSessionContract({entryKind:'course',courseSessionId:session.id,locale:lang,template})
  assert.equal(c.kind,'course-ready')
  assert.equal(c.schema.checkpoints[0].question,template.fields[0].question[lang])
  const intent={kind:'course',courseSessionId:session.id,autoEnterModule:true}
  assert.equal(canAutoEnterStandardScenario(session.id,intent,{kind:'none',hasPreviousProtocol:false}),true)
  for(const preview of [{kind:'none'},{kind:'none',hasPreviousProtocol:true},null])assert.equal(canAutoEnterStandardScenario(session.id,intent,preview),false)
  for(const kind of ['unfinished','topic','next_step','disabled','unavailable','correction_pending'])assert.equal(canAutoEnterStandardScenario(session.id,intent,{kind}),false)
  assert.equal(canAutoEnterStandardScenario(session.id,{...intent,courseSessionId:'other'},{kind:'none',hasPreviousProtocol:false}),false)
  assert.equal(canAutoEnterStandardScenario(session.id,{...intent,autoEnterModule:false},{kind:'none',hasPreviousProtocol:false}),false)
 }
}
console.log('STANDARD_PROGRAM_RUNTIME_OK')
