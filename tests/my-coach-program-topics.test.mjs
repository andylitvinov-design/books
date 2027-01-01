import test from 'node:test'
import {STANDARD_SCENARIO_GROUPS,STANDARD_SCENARIO_TOPICS,isStandardScenarioGroup} from '../lib/coaching/standard-scenario-public.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {COACH_PROGRAM_GROUPS,COACH_PROGRAM_SESSIONS,INTRODUCTORY_COACH_SESSION_ID,COACH_COURSE_SESSIONS,normalizeCoachCourseSessionId,coachCourseLiveInstruction,coachCourseFocusLabel} from '../lib/coaching/coach-course-journey.mjs'
import {goalTopicById,goalCoachHref} from '../lib/coaching/coach-program-topics.mjs'
import {coachSessionHref} from '../lib/coaching/persona-registry.mjs'
import {coachEarlyExitDestination} from '../lib/coaching/coach-early-exit.mjs'
import {safePageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
import {resolvePrimaryCoachEntry} from '../lib/coach-course-session-progress.mjs'
const load=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('legacy programs remain available and registered scenario editions extend the catalogue',()=>{
 const legacyGroups=COACH_PROGRAM_GROUPS.filter(g=>!isStandardScenarioGroup(g.id))
 // Keep each historical program contract, not a ceiling on all programs.
 for(const [id,count] of [['clarity',4],['goal',8],['business',4]])assert.equal(legacyGroups.find(g=>g.id===id)?.sessions.length,count)
 assert.deepEqual(COACH_PROGRAM_GROUPS.filter(g=>isStandardScenarioGroup(g.id)),STANDARD_SCENARIO_GROUPS)
 assert.ok(COACH_COURSE_SESSIONS.length>=8)
 const expected=[...legacyGroups.flatMap(g=>g.sessions),...STANDARD_SCENARIO_TOPICS].map(s=>s.id).sort()
 assert.deepEqual(COACH_PROGRAM_SESSIONS.map(s=>s.id).sort(),expected)
 const all=[...COACH_PROGRAM_SESSIONS,...COACH_COURSE_SESSIONS]
 assert.equal(new Set(all.map(s=>s.id)).size,all.length)
 for(const group of COACH_PROGRAM_GROUPS)for(const item of group.sessions){
  assert.equal(normalizeCoachCourseSessionId(item.id),item.id)
  for(const lang of ['en','ru','es']){
   assert.ok(item.title[lang]&&item.description[lang])
   assert.ok(coachCourseLiveInstruction(item.id,lang).includes(coachCourseFocusLabel(item.id,lang)))
   assert.match(coachCourseLiveInstruction(item.id,lang),/NOT spoken client consent/)
  }
 }
 assert.throws(()=>normalizeCoachCourseSessionId('business_unknown'))
 assert.equal(coachCourseFocusLabel('business_strategy','ru'),'Стратегический выбор')
 assert.equal(coachCourseFocusLabel('goal_result','ru'),'Найти свою цель')
})
test('introduction never forces a goal or grants profile access',()=>{
 assert.equal(normalizeCoachCourseSessionId(INTRODUCTORY_COACH_SESSION_ID),'introductory')
 assert.match(coachCourseLiveInstruction(INTRODUCTORY_COACH_SESSION_ID,'ru'),/no preset goal/)
 assert.match(coachCourseLiveInstruction(INTRODUCTORY_COACH_SESSION_ID,'ru'),/NOT spoken client consent/)
})
test('topic modal is free until explicit item selection; topic is committed before start',()=>{
 const gate=load('components/my-coach-greeting-gate.jsx')
 const page=load('components/my-coach-live-dialogue.jsx')
 assert.match(gate,/data-coach-greeting-start/)
 assert.match(gate,/data-coach-greeting-thematic/)
 assert.match(gate,/data-coach-greeting-replay/)
 assert.match(gate,/onTopics=\{courseRunId\|\|!\['clarity','goal'\]\.includes\(program\)\?null:showTopics\}/)
 assert.match(load('components/my-coach-course-sheet.jsx'),/onClick=\{onTopics\}/)
 assert.doesNotMatch(gate,/^<{7} /m,'merge conflicts must be resolved')
 assert.match(gate,/if\(goalTopic&&id!==goalTopic.id\)return/)
 assert.match(gate,/data-coach-greeting-thematic[^\n]*setDialogMode\('sessions'\)/)
 assert.match(gate,/data-coach-greeting-courses[^\n]*setDialogMode\('courses'\)/)
 assert.match(gate,/accountId=\{accountSaving\?accountId:null\}/)
 assert.match(gate,/onClick=\{event=>chooseSession\(item\.id,\{startVoice:nativeClarityEntry&&Boolean\(clarityCourseDay\(item\.id\)\)&&event\.nativeEvent\.isTrusted\}\)\}/)
 assert.doesNotMatch(gate.slice(gate.indexOf('function showTopics'),gate.indexOf('const label=')),/onStart|chooseSession|live-token/)
 const enter=page.slice(page.indexOf('function enterCoachingFromGreeting'),page.indexOf('const motionPhase='))
 assert.match(enter,/setSelectedCourseId\(id\)/)
 assert.doesNotMatch(enter,/speechRef\.current\?\.startSession/)
 assert.match(enter,/flushSync/)
 assert.match(page,/courseSessionId=\{selectedCourseId\}/)
})

test('Goal session selection survives coach selection, OAuth return and matching an existing draft',()=>{
 const topics=COACH_PROGRAM_GROUPS.find(group=>group.id==='goal').sessions
 for(const locale of ['ru','en','es'])for(const topic of topics){
  const picker=coachEarlyExitDestination(locale,topic.id,'switch')
  assert.equal(picker,'/'+locale+'/my-coach?goalCourse='+topic.id)
  const id=new URL(picker,'https://local.test').searchParams.get('goalCourse')
  const link=goalCoachHref(coachSessionHref(locale,'max'),id)
  const params=new URL(link,'https://local.test').searchParams
  assert.equal(goalTopicById(params.get('goalCourse')),topic)
  assert.equal(params.get('coach'),'max')
  assert.equal(safePageAuthReturnPath(link,'my-coach-action',locale),true)
  assert.equal(goalCoachHref(link,id),link)
  const draft={courseSessionId:topic.id,personaId:'max',id:'mine'}
  const options={accountSaving:true,ready:true,topic:id,personaId:'max',items:[{courseSessionId:'introductory',personaId:'max'}]}
  assert.deepEqual(resolvePrimaryCoachEntry(options),{kind:'new'})
  assert.deepEqual(resolvePrimaryCoachEntry({...options,items:[...options.items,draft]}),{kind:'resume',item:draft})
 }
 for(const other of [undefined,'introductory','business_strategy','goal_missing',['goal_result']]){
  assert.equal(goalTopicById(other),null)
  assert.equal(goalCoachHref('/en/my-coach',other),'/en/my-coach')
 }
 for(const path of ['/en/my-coach?clarityDay=1','/en/my-coach?courseRunId=x','/en/my-coach/programs','//elsewhere']){
  assert.equal(goalCoachHref(path,'goal_result'),path)
 }
 const gate=load('components/my-coach-greeting-gate.jsx'),live=load('components/my-coach-live-dialogue.jsx')
 assert.match(live,/<MyCoachGreetingGate goalTopic=\{goalTopic\}/)
 assert.match(load('lib/coach-course-session-progress.mjs'),/if\(goalTopic\)return session\(goalTopic.id\)/)
 assert.match(gate,/chooseSession\(selectedTopic,\{startVoice\},mainEntry\)/)
 assert.match(live,/const boundCourseId=clarityCourseId\(clarityDay\)\|\|initialBusinessCourseId\|\|goalTopic\?\.id\s+if\(boundCourseId&&id!==boundCourseId\)return false/)
 assert.match(live,/if\(goalTopic&&item.courseSessionId!==goalTopic.id\)return false/)
})
