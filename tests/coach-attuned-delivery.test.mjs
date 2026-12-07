import test from 'node:test'
import assert from 'node:assert/strict'
import {coachDeliveryFeedback,coachQuestionOnlyDelivery,appendCoachLiveDeliveryFeedback} from '../lib/personal-coaching/coach-quality-rubric.mjs'
const u=content=>({role:'user',content}),a=content=>({role:'assistant',content})

test('generic acknowledgment plus only a question is visible in RU/EN/ES',()=>{
 for(const [first,second] of [
  ['Понимаю. Какая у вас цель?','Понимаю. Что вы сделаете завтра?'],
  ['I understand. What is your goal?','I see. What will you do tomorrow?'],
  ['Entiendo. ¿Cuál es tu objetivo?','Te entiendo. ¿Qué vas a hacer mañana?']
 ]){
  assert.equal(coachQuestionOnlyDelivery(first),true)
  assert.deepEqual(coachDeliveryFeedback([u('PRIVATE_DETAIL'),a(first)]).flags,['generic_acknowledgment'])
  const feedback=coachDeliveryFeedback([u('PRIVATE_DETAIL'),a(first),u('PRIVATE_SECOND'),a(second)])
  assert.deepEqual(feedback.flags,['question_only_streak','generic_acknowledgment'])
  assert.doesNotMatch(feedback.instruction,/PRIVATE_/)
 }
})
test('specific reflections are not reduced to a generic acknowledgment or question-only reply',()=>{
 for(const response of [
  'Понимаю, как трудно вам выбирать между семьёй и работой. Что для вас сейчас важнее?',
  'Понимаю. Вам важно сохранить своё право на выбор. Что поможет вам?',
  'I understand why losing that opportunity hurts. What would help?',
  'I understand. You want time to decide at your own pace. What feels manageable?',
  'Entiendo por qué te importa esa decisión. ¿Qué necesitas?',
  'Te entiendo. Quieres elegir tu propio ritmo. ¿Qué necesitas?'
 ]){
  assert.equal(coachQuestionOnlyDelivery(response),false)
  assert.deepEqual(coachDeliveryFeedback([u('A detail'),a(response)]).flags,[])
 }
})
test('explicit no-question and listen-only boundaries produce fixed advisory flags',()=>{
 for(const [boundary,response] of [
  ['Пожалуйста, без вопросов.','Что вы сделаете завтра?'],
  ['Я хотел бы, чтобы меня просто выслушали.','Понимаю. Что вы сделаете завтра?'],
  ['Please, no questions.','What matters now?'],
  ['Just listen to me.','I understand. What will you do tomorrow?'],
  ['Sin preguntas.','¿Qué necesitas?'],
  ['Solo escúchame.','Entiendo. ¿Qué vas a hacer mañana?'],
  ['Я не хочу советов.','Попробуйте составить список дел.'],
  ['I do not want advice.','I recommend making a plan.'],
  ['No quiero consejos.','Te sugiero hacer un plan.']
 ]){
  const feedback=coachDeliveryFeedback([u(boundary),a(response)])
  assert.ok(feedback.flags.includes('client_boundary_ignored'),boundary)
  assert.doesNotMatch(feedback.instruction,new RegExp(boundary.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')))
 }
})
test('a no-advice boundary does not ban exploration or a faithful reflection',()=>{
 for(const [boundary,response] of [
  ['Я не хочу советов.','Вам хочется, чтобы вас услышали. Что важно понять о вашем опыте?'],
  ['Я не хочу советов.','Вам нужно время, чтобы спокойно разобраться в пережитом.'],
  ['No advice.','You want room to talk about this. What would you like me to understand?'],
  ['Sin consejos.','Quieres que te escuchen. ¿Qué te importa?'],
  ['Just listen to me.','You are carrying a lot and want time to speak.']
 ])assert.equal(coachDeliveryFeedback([u(boundary),a(response)]).flags.includes('client_boundary_ignored'),false)
})
test('boundaries persist in eligible recent user turns and require the client to reopen',()=>{
 const history=[u('No questions.'),a('I will listen.'),u('This week has been hard.')]
 assert.ok(coachDeliveryFeedback([...history,a('What will you do?')]).flags.includes('client_boundary_ignored'))
 assert.equal(coachDeliveryFeedback([...history,a('I will listen.'),u('You can ask me questions now.'),a('What would you like to explore?')]).flags.includes('client_boundary_ignored'),false)
 assert.ok(coachDeliveryFeedback([u('Just listen to me.'),a('Give me advice.'),u('I need time.'),a('What will you do?')]).flags.includes('client_boundary_ignored'))
 assert.equal(coachDeliveryFeedback([u('Just listen to me.'),a('I will listen.'),u('Give me advice.'),a('I suggest making a list.')]).flags.includes('client_boundary_ignored'),false)
 for(const row of [{...u('No questions.'),rejected:true},{...u('No questions.'),requestedSavedContext:true},u('My previous coach said “no questions”.')]){
  assert.equal(coachDeliveryFeedback([row,a('I will listen.'),u('Continue.'),a('What matters?')]).flags.includes('client_boundary_ignored'),false)
 }
})
test('delivery cues preserve required wording and never truncate within any remaining budget',()=>{
 const turns=[u('No questions.'),a('What matters now?')]
 const full=' Honor the client’s explicit listening, question or advice boundary.'
 const short=' Honor the client’s boundary.'
 for(let remaining=0;remaining<=620;remaining++){
  const prefix='X'.repeat(620-remaining)
  assert.equal(appendCoachLiveDeliveryFeedback(prefix,turns),prefix+(remaining>=full.length?full:remaining>=short.length?short:''))
 }
 for(const flag of ['interrupted','unanswered','requestedSavedContext','privateGreetingPrefix','rejected']){
  assert.deepEqual(coachDeliveryFeedback([u('No questions.'),{...a('I understand. What next?'),[flag]:true}]).flags,[])
 }
})
