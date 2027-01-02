import './native-protocol-client-review.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceCoachConversationNeeds,COACH_CONVERSATION_NEEDS_INSTRUCTION} from '../lib/coaching/coach-conversation-needs.mjs'
import {createFreeTurnDirector,FREE_TURN_DIRECTOR_TOOL} from '../lib/coaching/free-coach-turn-director.mjs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import {createNativeRehearsalCapture,nativeRuntimeScenarioSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {createAntiStressObservedTranscript} from '../lib/coaching/anti-stress-observed-transcript.mjs'
import {antiStressNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'
import {PREVIOUS_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {protocolAnswerClass} from '../lib/coaching/coach-protocol-validation-gate.mjs'
import {chooseResume,resumeChoiceText,resumeContinueQuestion} from '../lib/coaching/native-resume-voice-choice.mjs'

function directorFixture(){
 const plans=[],verified=[]
 const capture={planHumanReply:(text,options)=>{plans.push({text,options});return {instruction:'One authorized current question.'}},verifiedContinuation:id=>{verified.push(id);return null},canPractice:()=>false}
 const d=createFreeTurnDirector({capture})
 let serial=0
 const reply=(text,{rejected=false}={})=>{
  d.humanTurn();d.observeInput({inputTranscription:{text,finished:true},...(rejected?{inputRejected:true}:{})})
  const result=d.toolCall({functionCalls:[{name:FREE_TURN_DIRECTOR_TOOL,id:'needs'+(++serial)}]}).toolResponse.functionResponses[0].response.result
  d.complete();return result
 }
 return {d,capture,plans,verified,reply}
}

for(const [listen,reopen] of [['Просто выслушайте меня.','Теперь можете задавать вопросы.'],['Just listen to me.','You may ask questions.'],['Solo escúchame.','Puedes hacerme preguntas.']])test('Native local Director retains explicit listening boundary: '+listen,()=>{
 const h=directorFixture()
 assert.match(h.reply(listen),/without a question/)
 assert.equal(h.plans.length,0)
 assert.equal(h.d.nextContinuation(),null)
 assert.deepEqual(h.verified,[])
 assert.match(h.reply('I am still explaining my example.'),/without a question/)
 assert.equal(h.plans.length,0,'another ordinary statement is not permission to resume questions')
 h.d.reset()
 assert.match(h.reply('A little more about this example.'),/without a question/)
 assert.equal(h.plans.length,0,'a transport reset does not release the boundary')
 h.reply(reopen)
 assert.equal(h.plans.length,1,'an explicit later invitation permits the original planner')
})

test('rejected, quoted and reported requests cannot create a listening boundary',()=>{
 for(const text of ['Just listen to me.','"Just listen to me."','My friend said just listen to me.']){
  const h=directorFixture();h.reply(text,{rejected:text==='Just listen to me.'})
  assert.equal(h.plans.length,1)
  h.reply('A normal reply.')
  assert.equal(h.plans.length,2)
 }
})

test('stop and safety take priority over a persistent listening boundary',()=>{
 for(const phrase of ['Stop.','Just listen. I want to kill myself.']){
  const h=directorFixture();h.reply('Just listen.')
  const result=h.reply(phrase)
  assert.match(result,/stop or safety boundary takes priority/)
  assert.equal(h.d.nextContinuation(),null)
  assert.equal(h.plans.length,0)
 }
})

test('a question boundary preserves already authorized practice and permits required closure',()=>{
 const cue={realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — existing permission]'}}
 const h=directorFixture();h.capture.canPractice=()=>true
 h.d.appTurn(cue);h.d.complete()
 assert.equal(h.d.allowPacing(),true)
 h.reply('No questions, please.')
 assert.equal(h.d.allowPacing(),true,'no question request alone is not exercise revocation')
 assert.equal(h.capture.canPractice(),true)
 h.reply('Just listen.')
 assert.equal(h.d.allowPacing(),false,'listening pauses guidance without changing recorded consent')
 assert.equal(h.capture.canPractice(),true)
 h.d.appTurn({realtimeInput:{text:'[APPLICATION REQUIRED CLOSING — NOT HUMAN SPEECH] Close warmly without a question.'}})
 assert.equal(h.d.mayOutput(),true)
 assert.equal(h.d.suppressOutput(),false,'required closing is not blocked by the delivery boundary')
 h.d.complete()
 const absent=directorFixture()
 assert.throws(()=>absent.d.appTurn(cue),/BOUNDARY/,'delivery preference never provides missing consent')
})

test('the existing minimum practice budget still issues a question-free closing',()=>{
 const cue={realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — fixture]'}}
 const d=createFreeTurnDirector({coachId:'mira',capture:{planHumanReply:()=>({instruction:'wait',awaitVerification:'practice_permission',holdAudio:true}),verifiedContinuation:()=>cue,canPractice:()=>true}})
 d.humanTurn();d.observeInput({inputTranscription:{text:'Yes',finished:true}})
 d.toolCall({functionCalls:[{name:FREE_TURN_DIRECTOR_TOOL,id:'budget'}]});d.complete()
 const close=d.nextContinuation({elapsedSeconds:90,remainingSeconds:90})
 assert.match(close.realtimeInput.text,/not enough time/)
 assert.match(close.realtimeInput.text,/without an exercise, pressure, new questions/)
 d.appTurn(close);assert.equal(d.allowPacing(),false)
})

test('Native question repair remains blocked across reflection and transport until explicit invitation',()=>{
 const g=new NativeCoachInputGate({tailMs:0})
 const words='What could help the imaginary participant?'
 g.noteCompletedRows([{role:'coach',text:words}],100)
 g.noteCompletedRows([{role:'client',text:'',rejected:true}],200)
 const pending=g.pendingQuestion
 g.noteSentFrame(.02,64)
 g.noteCompletedRows([{role:'client',text:'Just listen.'},{role:'coach',text:'I am here with you.'}],300)
 assert.equal(g.pendingQuestion,pending)
 assert.equal(g.questionsBlocked(),true)
 assert.equal(g.mayRepairQuestion(),false)
 g.finishCoachTurn()
 assert.equal(g.nextQuestionReminder(90000),null)
 assert.equal(g.resetTransport(91000),true)
 assert.equal(g.questionsBlocked(),true)
 g.noteSentFrame(.02,64)
 g.noteCompletedRows([{role:'client',text:'More about my imaginary example.'}],92000)
 g.finishCoachTurn()
 assert.equal(g.mayRepairQuestion(),false,'ordinary speech does not invite another question')
 g.noteSentFrame(.02,64)
 g.noteCompletedRows([{role:'client',text:'You may ask questions.'}],93000)
 g.finishCoachTurn()
 assert.equal(g.questionsBlocked(),false)
 g.noteCompletedRows([{role:'coach',text:words}],94000)
 assert.equal(g.nextQuestionReminder(200000),null,'the root silence-attempt guard remains intact')
 g.noteCompletedRows([{role:'client',text:'',rejected:true}],200001)
 assert.ok(g.nextQuestionReminder(215001))
})

test('only actual accepted client speech changes Native delivery preferences',()=>{
 for(const kind of ['coach','unvoiced','rejected']){
  const g=new NativeCoachInputGate()
  if(kind!=='unvoiced')g.noteSentFrame(.02,64)
  g.noteCompletedRows([{role:kind==='coach'?'coach':'client',text:'No questions.',...(kind==='rejected'?{rejected:true}:{})}],100)
  assert.equal(g.questionsBlocked(),false,kind)
 }
})

for(const [locale,request,answer] of [['ru','Просто выслушайте меня.','Небольшой план действий.'],['en','Just listen to me.','A small practical plan.']])test('native generic capture keeps a boundary visible and the current field unanswered: '+locale,()=>{
 const spec=nativeRuntimeScenarioSpec('acquaintance','acquaintance_public',locale)
 const capture=createNativeRehearsalCapture('example',spec),visible=createAntiStressObservedTranscript()
 capture.observe({outputTranscription:{text:spec.fields[0].question},turnComplete:true},1)
 const interim={inputTranscription:{text:request,finished:true}}
 capture.observe(interim,2);visible.observe(interim,2)
 const completed={outputTranscription:{text:locale==='ru'?'Я вас слушаю.':'I am listening.'},turnComplete:true}
 assert.equal(capture.observe(completed,3),null)
 const rows=visible.observe(completed,3)
 assert.equal(rows.find(row=>row.role==='client').text,request,'dialogue caption remains visible')
 assert.deepEqual(capture.snapshot().rows,[])
 assert.equal(capture.nextCorrection(),null)
 capture.observe({inputTranscription:{text:answer,finished:true},turnComplete:true},4)
 assert.equal(capture.snapshot().rows[0]?.value,answer,'a later genuine answer still binds to the original delivered field')
 // The protocol replay classifier is intentionally unchanged.
 assert.equal(protocolAnswerClass(request),'candidate')
})

for(const locale of ['ru','en'])for(const release of [undefined,PREVIOUS_EXPRESS_SCENARIO_RELEASE])test('Relax readiness boundary is not consent and retains exact pending question: '+locale+' '+(release||'current'),()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'mira',compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
 const c=createNativeRehearsalCapture('readiness',spec),f=spec.fields[0]
 c.observe({outputTranscription:{text:f.question},turnComplete:true},1)
 const before=c.checkpointCursor()
 c.observe({inputTranscription:{text:locale==='ru'?'Да. Просто выслушайте меня.':'Yes. Just listen to me.',finished:true}},2)
 assert.equal(c.observe({outputTranscription:{text:locale==='ru'?'Я слушаю.':'I am listening.'},turnComplete:true},3),null)
 assert.deepEqual(c.snapshot().rows,[])
 assert.equal(c.checkpointCursor(),before)
 assert.equal(c.canPractice(),false)
 assert.equal(c.nextCorrection(),null)
 c.observe({inputTranscription:{text:f.options[0].answers[0]},turnComplete:true},4)
 assert.equal(c.snapshot().rows[0]?.fieldId,'start_permission')
 assert.equal(c.canPractice(),false,'readiness alone never authorizes an exercise')
})

test('separate practice permission remains ungranted by a boundary and a stop is still honored',()=>{
 for(const stop of [false,true]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'mira',compactExpress:true})
  const c=createNativeRehearsalCapture('permission',spec)
  let at=1
  for(let i=0;i<5;i++){
   const field=spec.fields.find(f=>f.id===(c.checkpointCursor()||'start_permission'))
   c.observe({outputTranscription:{text:field.question},turnComplete:true},at++)
   if(field.id==='practice_permission')break
   c.observe({inputTranscription:{text:field.options[0].answers[0]},turnComplete:true},at++)
  }
  const before=c.snapshot().rows
  c.observe({inputTranscription:{text:'No questions, just listen.'},turnComplete:true},at++)
  assert.deepEqual(c.snapshot().rows,before)
  assert.equal(c.checkpointCursor(),'practice_permission')
  assert.equal(c.canPractice(),false)
  assert.equal(c.nextCorrection(),null)
  if(stop)c.observe({inputTranscription:{text:'Stop.'},turnComplete:true},at++)
  c.observe({inputTranscription:{text:'Yes'},turnComplete:true},at++)
  assert.equal(c.canPractice(),!stop)
  assert.equal(c.snapshot().rows.some(row=>row.fieldId==='practice_permission'),!stop)
 }
})

test('native prompt adds the shared boundary policy without replacing consent or safety',()=>{
 const prompt=antiStressNativeSetup({personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini'},'anti-stress').systemInstruction.parts[0].text
 assert.ok(prompt.includes(COACH_CONVERSATION_NEEDS_INSTRUCTION))
 assert.match(prompt,/never skip either consent/)
 assert.match(prompt,/Do not diagnose or give medical advice/)
 assert.match(prompt,/No questions during guidance/)
 assert.equal(advanceCoachConversationNeeds(null,'No questions.').noQuestions,true)
})

test('native recovery accepts the audited natural restart requests only with verified speech',()=>{
 const phrases=['Ну давайте лучше начнём сначала','Нет, я хочу начать сначала','  НУ, ДАВАЙТЕ ЛУЧШЕ НАЧНЕМ СНАЧАЛА!  ']
 for(const phrase of phrases)for(const allowContinue of [true,false]){
  assert.equal(chooseResume(phrase,'ru',{humanSpeech:true,allowContinue}),'restart',phrase)
  assert.equal(chooseResume(phrase,'ru',{allowContinue}),null,'a transcript alone is not microphone evidence')
  assert.equal(chooseResume(phrase,'ru',{humanSpeech:true,rejected:true,allowContinue}),null,'rejected speech cannot navigate')
 }
 assert.equal(chooseResume('Ну давайте лучше начнём сначала','en',{humanSpeech:true}),null,'the selected language stays authoritative')
 assert.equal(chooseResume('Ну давайте лучше начнём сначала'.padEnd(161,' '),'ru',{humanSpeech:true}),null,'the existing bounded input contract remains')
})

test('native recovery never extracts navigation from quotations, reports, conditions or negation',()=>{
 const cases=[
  ['ru',[
   '«Начать сначала»','"Ну давайте лучше начнём сначала."',"'Нет, я хочу начать сначала.'",'“Продолжим”',
   'Он сказал: ну давайте лучше начнём сначала','Вчера я сказала: нет, я хочу начать сначала',
   'Если будет время, давайте начнём сначала','Может быть, я захочу начать сначала',
   'Не начинай сначала','Нет, я не хочу начать сначала','Ну давайте лучше не начнём сначала',
   'Не продолжайте','Продолжим или начнём сначала',
  ]],
  ['en',[
   '"Let\'s start over."',"'Restart'",'“Continue”','‘Let’s continue’',
   'My friend said start over','Yesterday I said restart','If we have time, start over',
   'Maybe I will want to start over','Do not restart',"I don't want to start over",'Do not continue','Continue or restart',
  ]],
 ]
 for(const [locale,phrases] of cases)for(const phrase of phrases)for(const allowContinue of [true,false])
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,allowContinue}),null,locale+': '+phrase)
})

test('native recovery retains explicit Continue and requires explicit restart at the expired-checkpoint boundary',()=>{
 for(const [locale,phrase,action] of [
  ['ru','Да, продолжим!','continue'],['ru','Давай заново','restart'],
  ['en',"Let's continue",'continue'],['en','Let’s continue with you','continue'],
  ['en',"Let's start over",'restart'],['en','Let’s start over','restart'],
 ]){
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true}),action,phrase)
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,allowContinue:false}),action==='restart'?'restart':null,phrase)
 }
 for(const [locale,yes] of [['ru','Да'],['en','Yes']]){
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:true}),null,'yes never chooses between Continue and Restart')
  // The actual expired invitation names the new-session command, not a yes/no question.
  const invitation=resumeChoiceText(locale,'merlin',false,false,null)
  assert.match(invitation,locale==='ru'?/новая сессия/:/new session/i)
  assert.equal(resumeContinueQuestion(invitation,locale),false)
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:false}),null,'unbound yes cannot restart')
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:false,continueOffered:true}),null,'stale continuation invitation cannot restart')
  assert.equal(chooseResume(locale==='ru'?'новая сессия':'new session',locale,{humanSpeech:true,allowContinue:false}),'restart')
  assert.equal(chooseResume(yes,locale,{allowContinue:false}),null)
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,rejected:true,allowContinue:false}),null)
  assert.equal(chooseResume('"'+yes+'"',locale,{humanSpeech:true,allowContinue:false}),null)
  assert.equal(chooseResume('',locale,{humanSpeech:true,allowContinue:false}),null,'silence never chooses a new attempt')
 }
})
