import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {coachOpeningRecordingLine} from '../lib/coaching/coach-opening-revisions.mjs'
import {resolveClarityDialogueRelease} from '../lib/coaching/clarity-scenario-releases.mjs'
import {COACH_EARLY_CONTACT_SECONDS,coachEarlyContactRule,coachEarlyContactInstruction,coachEarlyTopicReaction} from '../lib/coaching/coach-early-contact.mjs'
import {coachOpeningTurn} from '../lib/coaching/coach-opening-entry.mjs'
import {COACH_OPENING_QUESTION_BANK} from '../lib/coaching/coach-opening-questions-20261128/index.mjs'
import {coachSessionOpeningLine,coachOpeningLiveInstruction,coachOpeningNextReply} from '../lib/coaching/coach-opening-protocol.mjs'
import {COACH_METHOD_IDS,coachMethodStagePlan} from '../lib/coaching/method-protocol-v4.mjs'
import {goalSessionScenario} from '../lib/coaching/goal-session-scenarios.mjs'
const ids=['mira','max','sofia','alex','merlin','harry','genie','caesar','lea','noah','iris','ray']
const messages={en:'I want to discuss money',ru:'Хочу обсудить деньги',es:'Quiero hablar de dinero'}
test('first topical reaction differs by character in all languages and preserves opening gate',()=>{
 assert.equal(COACH_EARLY_CONTACT_SECONDS,120)
 for(const locale of Object.keys(messages)){
  const reactions=ids.map(personaId=>coachEarlyTopicReaction({personaId,locale,message:messages[locale]}))
  assert.equal(new Set(reactions).size,12)
  for(const personaId of ids){
   const line=coachSessionOpeningLine(personaId,locale)
   assert.equal((line.match(/\?/g)||[]).length,1)
   assert.match(coachOpeningLiveInstruction(personaId,locale),/EARLY TOPIC AND CHARACTER CONTRACT/)
   const result=coachOpeningTurn({locale,message:messages[locale],openingHistory:[]},personaId)
   assert.equal(result.openingProgress.completed,false)
   assert.equal(result.openingProgress.checkmarks.invitation,false)
   assert.ok(result.message.includes(coachEarlyTopicReaction({personaId,locale,message:messages[locale]})))
  }
 }
 assert.match(coachEarlyContactInstruction(119),/119 seconds/)
 assert.match(coachOpeningNextReply({personaId:'mira',locale:'ru',current:'focus',attempts:0,answers:{}}),/конкретную тему/)
})
test('no fake opinion on a bare name, refusal, correction, distress or repeated reaction',()=>{
 const common={personaId:'max',locale:'en'}
 for(const message of ['John','yes','No, stop talking about money','My name is John','I want to kill myself over money','I want money but no advice'])assert.equal(coachEarlyTopicReaction({...common,message}),'')
 const message='I want to discuss money'
 const reaction=coachEarlyTopicReaction({...common,message})
 assert.equal(coachEarlyTopicReaction({...common,message,turns:[{role:'assistant',content:reaction}]}),'')
 assert.equal(coachEarlyTopicReaction({...common,message,next:{pendingNameCorrection:{name:'X'}}}),'')
})
test('six personal methods and eight Goal scenarios retain 20min budgets and Goal has explicit first two minute reaction',()=>{
 for(const id of COACH_METHOD_IDS)assert.equal(coachMethodStagePlan(id).targetSeconds,1200)
 for(const id of ['result','motivation','plan','resources','obstacles','possibilities','acceleration','integration']){
  const stages=goalSessionScenario('goal_'+id).stages
  assert.equal(stages[0].start,0);assert.equal(stages[0].end,2)
  assert.match(stages[0].instruction,/character-specific viewpoint/)
  assert.equal(stages.at(-1).end,20)
  for(let i=1;i<stages.length;i++)assert.equal(stages[i-1].end,stages[i].start)
 }
})
test('separate contact time is transmitted but existing consented course clock remains unchanged',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const live=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('contactClockRef.current.sample'))
 assert.ok(ui.includes('sessionClockStarted&&openingProgress.completed'))
 assert.ok(live.includes('contactElapsedSeconds:Math.min'))
})

test('Clarity releases reproduce each historical greeting and keep other courses on their own opening',()=>{
 const locales=['en','ru','es']
 const suffix={en:'If ready, tell me your topic.',ru:'Если готовы, назовите тему.',es:'Si quieres empezar, dime el tema.'}
 const oldGreetings=ids.flatMap(id=>locales.map(lang=>coachOpeningRecordingLine(id,lang,'contact-first')))
 const topicGreetings=ids.flatMap(id=>locales.map(lang=>coachOpeningRecordingLine(id,lang,'topic-first')))
 // 36 source lines from 45cbf621 and the same catalogue at 4ec2be27.
 for(const [greetings,sha256] of [
  [oldGreetings,'c0cf35e11e627365156e9f03330790c5dc670d47b78be760fec0978dcb4f2c19'],
  [topicGreetings,'5966b0e225eaa55e8a0f69d534afaae589a90d1eeefd566ffcd040b1d05b8c76'],
 ])assert.equal(createHash('sha256').update(JSON.stringify(greetings)).digest('hex'),sha256)
 for(const courseSessionId of ['clarity_day_1','clarity_day_2','clarity_day_3']){
  for(const locale of locales){
   for(const personaId of ids){
    const contact={courseSessionId,dialogueRelease:'clarity-20261130-timing',openingPolicy:'contact-first'}
    const topic={courseSessionId,dialogueRelease:'clarity-20261128-topic',openingPolicy:'topic-first'}
    const earlier=coachOpeningRecordingLine(personaId,locale,'contact-first')
    assert.equal(coachSessionOpeningLine(personaId,locale,'',contact),earlier)
    assert.equal(coachSessionOpeningLine(personaId,locale,'',topic),earlier+' '+suffix[locale])
    assert.ok(coachSessionOpeningLine(personaId,locale,'Alex',contact).endsWith('Alex. '+earlier))
   }
  }
 }
 const unrelated=coachSessionOpeningLine('mira','en','',{courseSessionId:'goal_result',openingPolicy:'contact-first'})
 assert.equal(unrelated,coachOpeningRecordingLine('mira','en','topic-first'))
 assert.equal(coachOpeningRecordingLine('mira','en','unknown'),'')
})

test('Clarity contact-first keeps one consent invitation and responds to a volunteered topic on the next turn',()=>{
 const courseSessionId='clarity_day_1'
 const contact={courseSessionId,openingPolicy:'contact-first',earlyContactPolicy:'topic-by-two-minutes'}
 const earlier={...contact,earlyContactPolicy:'standard'}
 const topic={...contact,openingPolicy:'topic-first'}
 const line=coachSessionOpeningLine('merlin','en','',contact)
 assert.equal(line,"Today we will clarify your goal through life balance and find a first real step. I'm here, and I'm listening. Shall we begin?")
 assert.equal(coachSessionOpeningLine('mira','ru','',contact),'Сегодня мы проясним вашу цель через колесо жизненного баланса и найдём первый реальный шаг. Здесь можно выдохнуть. Начнём в вашем темпе?')
 for(const locale of Object.keys(messages)){
  const live=coachOpeningLiveInstruction('merlin',locale,contact)
  assert.ok(live.includes(coachSessionOpeningLine('merlin',locale,'',contact)))
  assert.ok(live.includes('wait for the first human reply'))
  assert.doesNotMatch(live,/If ready, tell me your topic|Если готовы, назовите тему|Si quieres empezar, dime el tema|invite the actual topic within 30 seconds/i)
  const opening={locale,message:messages[locale],openingHistory:[]}
  const reply=coachOpeningTurn({...opening,...contact},'mira')
  const reaction=coachEarlyTopicReaction({...opening,personaId:'mira'})
  assert.ok(reply.message.startsWith(reaction))
  assert.equal(reply.openingProgress.checkmarks.invitation,false)
  const historical=coachOpeningTurn({...opening,...earlier},'mira')
  assert.ok(!historical.message.includes(reaction))
 }
 assert.equal(coachEarlyContactInstruction(110,earlier),'')
 assert.match(coachEarlyContactInstruction(110,contact),/offered topic in the first two conversational minutes/)
 assert.match(coachEarlyContactInstruction(110,topic),/invite the actual topic within 30 seconds/)
 const focus={personaId:'mira',locale:'ru',current:'focus',attempts:0,answers:{}}
 assert.equal(coachOpeningNextReply(focus,earlier),coachOpeningNextReply(focus,contact))
 assert.doesNotMatch(coachOpeningNextReply(focus,contact),/Назовите конкретную тему/)
 assert.match(coachOpeningNextReply(focus,topic),/Назовите конкретную тему/)
 const stop=coachOpeningTurn({...contact,locale:'en',message:'No',openingHistory:[]},'mira')
 assert.equal(stop.openingProgress.declined,true)
})


test('historical early-contact rules stay reproducible when the active editorial release changes',()=>{
 const courseSessionId='clarity_day_1'
 const rules=[
  ['clarity-20261128-contact','e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ['clarity-20261128-topic','4c2b97054effef8eea2d04b3921536d029d5cca1d091fd7b0b5cb594dc29f17a'],
  ['clarity-20261129-contact','62ed1ddbb584213fc868aa663836617f7cc7dd65d41d89846e5767c4f27883fb'],
 ]
 for(const [id,digest] of rules){
  const release=resolveClarityDialogueRelease(courseSessionId,id)
  assert.ok(release,id)
  const text=coachEarlyContactRule({courseSessionId,...release})
  assert.equal(createHash('sha256').update(text).digest('hex'),digest,id)
 }
})

test('the six-stage localized question catalogue used by the November releases is immutable',()=>{
 const digest=createHash('sha256').update(JSON.stringify(COACH_OPENING_QUESTION_BANK)).digest('hex')
 assert.equal(digest,'05b7c5b8cda6f4073f1e7822e2793ab55ddcfa04b2a6869686489ef9f1d528c4')
})
