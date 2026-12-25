import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import {NativeBargeFence} from '../lib/coaching/native-duplex-capture.mjs'
import {expressRelaxDialogueOpening} from '../lib/coaching/express-relax.mjs'
import {nativeRuntimeScenarioSpec,createNativeRehearsalCapture,matchNativeRehearsalQuestion} from '../lib/coaching/native-rehearsal-protocol.mjs'

test('opening and playback cannot feed back into Gemini, including the acoustic tail',()=>{
 const gate=new NativeCoachInputGate()
 const fake={inputTranscription:{text:'Привет'},interimInputTranscription:{text:'При'},outputTranscription:{text:'Привет'},turnComplete:true}
 gate.beginCoachTurn()
 assert.equal(gate.canSend(0),false)
 gate.playbackStart()
 gate.finishCoachTurn() // provider turn ends before queued audible PCM
 assert.equal(gate.canSend(100),false)
 assert.deepEqual(gate.observedContent(fake),{outputTranscription:{text:'Привет'},turnComplete:true})
 gate.playbackEnd(200)
 assert.equal(gate.canSend(849),false)
 assert.equal(gate.canSend(850),true)
 assert.equal(gate.observedContent(fake).inputTranscription,undefined)
})

test('only real mic frames sent while listening permit a user transcript, never a greeting cue',()=>{
 const gate=new NativeCoachInputGate()
 const words={inputTranscription:{text:'Да'},outputTranscription:{text:'Продолжим'}}
 gate.noteSentFrame(.001,32)
 assert.equal(gate.observedContent(words).inputTranscription,undefined)
 gate.noteSentFrame(.02,32)
 assert.equal(gate.observedContent(words).inputTranscription,undefined)
 gate.noteSentFrame(.02,32)
 assert.equal(gate.observedContent(words),words)
 gate.beginCoachTurn()
 gate.playbackStart()
 assert.equal(gate.canSend(10),false)
 assert.equal(gate.observedContent(words),words)
 gate.finishCoachTurn()
 assert.equal(gate.observedContent(words).inputTranscription,undefined)
 gate.playbackEnd(100)
 gate.reset(200)
 assert.equal(gate.canSend(849),false)
 assert.equal(gate.canSend(850),true)
})

test('native stage and minute ruler stay visible under the portrait before the transcript',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.match(panel,/styles\.nativeSessionProgress[^\n]*data-native-session-progress/)
 assert.ok(panel.indexOf('data-native-session-progress')<panel.indexOf('data-coach-live-transcript'))
 assert.match(panel,/data-coach-minute-ruler/)
 assert.match(panel,/r\.inputGate\.canSend\(performance\.now\(\)\)/)
 assert.match(panel,/r\.protocolCapture\?\.observe\(observed,/)
 assert.match(panel,/r\.practicePacer\?\.observe\(observed,/)
 assert.match(css,/\.nativeRehearsal\[data-native-immersive-call\]>\.nativeSessionProgress\[data-native-session-progress\]\{display:block/)
 assert.match(css,/#123d333d,#0b372d59/)
})


test('late speaker captions cannot enter protocol or visible transcript on a previously voiced turn',()=>{
 const gate=new NativeCoachInputGate()
 gate.noteSentFrame(.03,32);gate.noteSentFrame(.03,32)
 gate.beginCoachTurn();gate.playbackStart()
 const phrase='Оцените ваше напряжение от нуля до десяти'
 const content={inputTranscription:{text:phrase},interimInputTranscription:{text:'Оцените ваше напряжение от нуля'},outputTranscription:{text:phrase}}
 const safe=gate.observedContent(content,phrase)
 assert.equal(safe.inputTranscription,undefined)
 assert.equal(safe.interimInputTranscription,undefined)
 assert.equal(safe.outputTranscription.text,phrase)
 assert.equal(gate.observedContent({inputTranscription:{text:'Семь'}},phrase).inputTranscription.text,'Семь')
 gate.finishCoachTurn();gate.playbackEnd(100)
 gate.noteSentFrame(.03,32);gate.noteSentFrame(.03,32);gate.beginCoachTurn()
 assert.equal(gate.observedContent({inputTranscription:{text:phrase}},phrase).inputTranscription.text,phrase) // new reply not yet audible
})


test('ASR rejection marker requires actual microphone evidence even with speaker protection',()=>{
 const gate=new NativeCoachInputGate()
 const rejected={inputRejected:true,outputTranscription:{text:'Coach reply'}}
 assert.deepEqual(gate.observedContent(rejected),{outputTranscription:rejected.outputTranscription})
 gate.noteSentFrame(.02,64)
 assert.equal(gate.observedContent(rejected).inputRejected,true)
 gate.finishCoachTurn()
 assert.equal(gate.observedContent(rejected).inputRejected,undefined)
})

test('native replies release on complete caption segments without waiting for turnComplete',()=>{
 const voice=()=>{const g=new NativeCoachInputGate();g.noteSentFrame(.02,64);return g}
 const g=voice()
 assert.deepEqual(g.filterHumanReply({outputTranscription:{text:'Хорошо'}},['first'],1000).audio,[])
 assert.deepEqual(g.filterHumanReply({inputTranscription:{text:'Да, подходит'}},['second'],1100).audio,['first','second'])
 const explicit=voice()
 assert.deepEqual(explicit.filterHumanReply({inputTranscription:{text:'Да, подходит',finished:true}},['a'],1000).audio,['a'])
 for(const content of [
  {inputTranscription:{text:'Да, подходит',finished:false}},
  {inputTranscription:{text:'Да, подходит',finished:null}},
  {inputTranscription:{text:'Да, подходит'},interimInputTranscription:{text:'Да'}},
  {inputTranscription:{text:'Да, подходит'},inputRejected:true}
 ]){
  const rejected=voice()
  assert.deepEqual(rejected.filterHumanReply(content,['held'],1000).audio,[])
 }
 // Early audible output is not a verified protocol answer or consent.
 const unfinished=voice()
 unfinished.filterHumanReply({inputTranscription:{text:'Да, подходит',finished:false}},['held'],1000)
 assert.deepEqual(unfinished.filterHumanReply({turnComplete:true},[],1100).audio,[])
})

test('transport resume preserves only the completed unanswered question',()=>{
 const g=new NativeCoachInputGate()
 g.noteCompletedRows([{role:'coach',text:'Хотите продолжить?'}],1000)
 assert.equal(g.resetTransport(3000),true)
 assert.equal(g.waitingForAnswer(),true)
 assert.equal(g.canSend(3649),false)
 assert.equal(g.canSend(3650),true)
 assert.equal(g.nextQuestionReminder(17999),null)
 assert.equal(g.nextQuestionReminder(18650),null,'reconnect does not mistake silence for a failed answer')
 g.noteSentFrame(.02,64)
 assert.equal(g.resetTransport(19000),false)
 assert.equal(g.waitingForAnswer(),false)
 assert.equal(g.userSpeech,false)
 const interrupted=new NativeCoachInputGate()
 interrupted.noteCompletedRows([{role:'coach',text:'Хотите продолжить?'}],1000)
 interrupted.beginCoachTurn();interrupted.playbackStart()
 assert.equal(interrupted.resetTransport(2000),false)
 assert.equal(interrupted.waitingForAnswer(),false)
})

test('native panel validates approved voice and preserves only clean protocol questions on reconnect and park',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(panel,/token\.voiceName!==lockedCoachSessionVoice\(r\.personaId,r\.locale\)/)
 assert.match(panel,/r\.token=Object\.freeze\(token\)/)
 assert.equal((panel.match(/r\.inputGate\.resetTransport\(performance\.now\(\)\)/g)||[]).length,2)
 assert.equal((panel.match(/resetBoundary\(\{preserveQuestion\}\)/g)||[]).length,2)
 for(const path of ['native-rehearsal-protocol','relax-chat-preferences']){
  const protocol=readFileSync(new URL('../lib/coaching/'+path+'.mjs',import.meta.url),'utf8')
  assert.match(protocol,/function resetBoundary\(\{preserveQuestion=false\}=\{\}\)\{if\(!preserveQuestion\)/)
 }
 const token=readFileSync(new URL('../lib/coaching/owner-native-direct-token.mjs',import.meta.url),'utf8')
 assert.match(token,/continue from the last completed exchange without greeting/)
})

test('completed opening cannot replay after a pause or transport resume',()=>{
 const gate=new NativeCoachInputGate()
 gate.noteCompletedRows([{role:'coach',text:'Рад нашей встрече. Я Алекс, ваш ИИ-коуч.'}],1000)
 gate.finishCoachTurn()
 assert.equal(gate.resetTransport(2000),true)
 gate.beginCoachTurn()
 assert.deepEqual(gate.filterOpeningReplay({modelTurn:{}},['first']).audio,[])
 assert.deepEqual(gate.filterOpeningReplay({outputTranscription:{text:'Рад нашей'}},['second']).audio,[])
 const replay=gate.filterOpeningReplay({outputTranscription:{text:'Рад нашей встрече.'}},['third'])
 assert.deepEqual(replay.audio,[])
 assert.equal(replay.content.outputTranscription,undefined)
 assert.deepEqual(gate.filterOpeningReplay({outputTranscription:{text:'Я Алекс.'},turnComplete:true},['fourth']).audio,[])
 gate.finishCoachTurn()
 const next=gate.filterOpeningReplay({outputTranscription:{text:'Продолжим спокойно.'}},['valid'])
 assert.deepEqual(next.audio,['valid'])
 assert.equal(next.content.outputTranscription.text,'Продолжим спокойно.')
})
test('English greeting replay is suppressed, a distinct reply preserves held audio',()=>{
 const gate=new NativeCoachInputGate()
 gate.noteCompletedRows([{role:'coach',text:'Glad to meet you. I am your coach.'}],1000)
 gate.finishCoachTurn()
 assert.deepEqual(gate.filterOpeningReplay({outputTranscription:{text:'Glad to'}},['a']).audio,[])
 assert.deepEqual(gate.filterOpeningReplay({outputTranscription:{text:'Glad to meet you.'}},['b']).audio,[])
 gate.finishCoachTurn()
 assert.deepEqual(gate.filterOpeningReplay({outputTranscription:{text:'Glad to'}},['a']).audio,[])
 assert.deepEqual(gate.filterOpeningReplay({outputTranscription:{text:'Glad to hear that.'}},['b']).audio,['a','b'])
})
test('Spanish greeting replay is suppressed across native transport recovery without withholding a distinct reply',()=>{
 const openings=[
  ['¡Hola! Soy Mira, tu coach de IA.','¡Hola! Soy','¡Hola! Soy Mira, tu coach de IA.'],
  ['Me alegra mucho verte hoy. Soy Sofía.','Me alegra','Me alegra mucho verte hoy.'],
  ['Soy César, tu coach de inteligencia artificial.','Soy César','Soy César, tu coach de inteligencia artificial.'],
  ['Buenos días, me llamo Merlín.','Buenos días','Buenos días, me llamo Merlín.'],
  ['Encantada de conocerte hoy.','Encantada de','Encantada de conocerte hoy.']
 ]
 for(const streamOrdinaryAudio of [true,false])for(const [opening,partial,full] of openings){
  const gate=new NativeCoachInputGate({streamOrdinaryAudio})
  gate.noteCompletedRows([{role:'coach',text:opening}],1000)
  gate.finishCoachTurn()
  assert.equal(gate.resetTransport(2000),true)
  gate.beginCoachTurn(2000)
  assert.deepEqual(gate.filterOpeningReplay({outputTranscription:{text:partial}},['first']).audio,[],opening)
  const replay=gate.filterOpeningReplay({outputTranscription:{text:full}},['second'])
  assert.deepEqual(replay.audio,[],opening)
  assert.equal(replay.content.outputTranscription,undefined)
  assert.deepEqual(gate.filterOpeningReplay({turnComplete:true},['tail']).audio,[])
  gate.finishCoachTurn()
  gate.beginCoachTurn(3000)
  assert.deepEqual(gate.filterOpeningReplay({outputTranscription:{text:partial}},['a']).audio,[])
  const fresh=gate.filterOpeningReplay({outputTranscription:{text:'Quiero comprender lo que sientes.'},turnComplete:true},['b'])
  assert.deepEqual(fresh.audio,['a','b'])
 }
})
test('question reminder is anchored to the unanswered question, not the opening',()=>{
 const gate=new NativeCoachInputGate()
 gate.noteCompletedRows([{role:'coach',text:'Рад нашей встрече. Я Алекс. Вам близка эта идея?'}],1000)
 assert.equal(gate.nextQuestionReminder(60000),null,'leave room to think')
 gate.noteCompletedRows([{role:'client',text:'Повторите, пожалуйста.'}],60001)
 const reminder=gate.nextQuestionReminder(75001).realtimeInput.text
 assert.match(reminder,/Вам близка эта идея\?/)
 assert.match(reminder,/do not greet, introduce yourself, restart the script/)
 assert.doesNotMatch(reminder,/Рад нашей встрече/)
 assert.equal(gate.nextQuestionReminder(90000),null)
})

test('confirmed local barge reopens microphone without admitting echoed coach captions',()=>{
 const gate=new NativeCoachInputGate();gate.beginCoachTurn();gate.playbackStart()
 assert.equal(gate.beginHumanInterruption(1000,'Сегодня мы начнем нашу практику спокойно'),true)
 assert.equal(gate.canSend(1000),true);assert.equal(gate.userSpeech,false)
 gate.noteSentFrame(.03,64);assert.equal(gate.userSpeech,true)
 const echo=gate.observedContent({inputTranscription:{text:'Сегодня мы начнем нашу практику спокойно'}})
 assert.equal(echo.inputTranscription,undefined)
 const human=gate.observedContent({inputTranscription:{text:'Подождите, хочу сказать другое'}})
 assert.equal(human.inputTranscription.text,'Подождите, хочу сказать другое')
 gate.finishCoachTurn();assert.equal(gate.bargeCoachText,'')
})


test('every authored native Mini welcome is blocked on a later turn including Caesar after a meditation and reconnect',()=>{
 for(const coachId of ['caesar','mira','max','harry','genie','alex','sofia','merlin'])for(const locale of ['en','ru']){
  const welcome=expressRelaxDialogueOpening(coachId,locale)
  assert.ok(welcome,coachId+' '+locale)
  const g=new NativeCoachInputGate()
  g.noteCompletedRows([{role:'coach',text:welcome}],1000)
  g.finishCoachTurn()
  g.noteCompletedRows([{role:'coach',text:locale==='en'?'Gently return your attention to the space around you.':'Мягко верните внимание к пространству вокруг вас.'}],100000)
  g.finishCoachTurn()
  g.resetTransport(101000)
  assert.deepEqual(g.filterOpeningReplay({modelTurn:{}},['held']).audio,[],coachId+' '+locale)
  const replay=g.filterOpeningReplay({outputTranscription:{text:welcome},turnComplete:true},['replay'])
  assert.deepEqual(replay.audio,[],coachId+' '+locale)
  assert.equal(replay.content.outputTranscription,undefined)
  g.finishCoachTurn()
  const valid=locale==='en'?'Thank you. Take a moment to rest.':'Спасибо. Побудьте немного в покое.'
  const next=g.filterOpeningReplay({outputTranscription:{text:valid},turnComplete:true},['valid'])
  assert.deepEqual(next.audio,['valid'])
  assert.equal(next.content.outputTranscription.text,valid)
 }
})

test('Caesar contractions do not bypass replay guard; a normal empathic response is not a new welcome',()=>{
 const g=new NativeCoachInputGate()
 g.noteCompletedRows([{role:'coach',text:expressRelaxDialogueOpening('caesar','en')}],1000)
 g.finishCoachTurn()
 assert.deepEqual(g.filterOpeningReplay({outputTranscription:{text:'I’m glad we’ve met.'}},['replay']).audio,[])
 g.finishCoachTurn()
 const valid=g.filterOpeningReplay({outputTranscription:{text:'I am glad these minutes suited you.'},turnComplete:true},['valid'])
 assert.deepEqual(valid.audio,['valid'])
 assert.equal(valid.content.outputTranscription.text,'I am glad these minutes suited you.')
})

test('unverified opening repair retains exact consent but never replays the authored introduction',()=>{
 for(const coachId of ['caesar','mira','max','harry','genie','alex','sofia','merlin'])for(const locale of ['en','ru']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId,compactExpress:true})
  const cap=createNativeRehearsalCapture('repair',spec)
  const question=spec.fields[0].question
  const suffix=question.slice([...question.matchAll(/[.!…]\s+/gu)].at(coachId==='caesar'?-3:-2).index).replace(/^[.!…]\s+/u,'')
  assert.equal(matchNativeRehearsalQuestion(spec,suffix)?.id,'start_permission')
  const wrong=locale==='en'?'Gently return your attention to the space around you.':'Мягко верните внимание к пространству вокруг вас.'
  cap.observe({outputTranscription:{text:wrong,finished:true},turnComplete:true},1000)
  assert.equal(cap.canPractice(),false)
  const correction=cap.nextCorrection()?.realtimeInput.text
  assert.ok(correction,coachId+' '+locale)
  assert.ok(correction.includes(suffix),coachId+' '+locale)
  assert.ok(!correction.includes(question),coachId+' '+locale)
  assert.ok(correction.includes('Never greet, introduce yourself'))
  assert.equal(cap.nextCorrection(),null)
  assert.equal(cap.canPractice(),false)
  const plan=createNativeRehearsalCapture('unbound',spec).planHumanReply('yes')
  assert.ok(plan.instruction.includes(suffix))
  assert.ok(!plan.instruction.includes(question))
 }
})


test('a delayed final ASR caption completes its original voiced turn exactly once',async()=>{
 const {nativeRuntimeScenarioSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createAntiStressObservedTranscript,markMissingNativeCaption}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 const {createFreeTurnDirector,FREE_TURN_DIRECTOR_TOOL}=await import('../lib/coaching/free-coach-turn-director.mjs')
 for(const controlled of [false,true])for(const locale of ['ru','en'])for(const textlessFinal of [false,true]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId:'alex',relaxPreferences:true,compactExpress:true})
  const cap=createNativeRehearsalCapture('delayed-caption',spec),gate=new NativeCoachInputGate(),captions=createAntiStressObservedTranscript()
  const director=controlled?createFreeTurnDirector({capture:cap}):null
  cap.observe({outputTranscription:{text:spec.fields[0].question},turnComplete:true},1)
  gate.noteSentFrame(.03,64);director?.humanTurn()
  let now=1000,completed=0
  const process=raw=>{
   const content=gate.reconcileInputCompletion(raw,now++)
   let observed=markMissingNativeCaption(gate.observedContent(content),{humanSpeech:gate.userSpeech,priorText:captions.snapshot().user})
   director?.observeInput(observed)
   if(!director)observed=gate.filterHumanReply(observed,[],now).content
   cap.observe(observed,now);const rows=captions.observe(observed,now)
   if(content.turnComplete){completed++;director?.complete();gate.finishCoachTurn()}
   return {content,rows}
  }
  const yes=spec.fields[0].options[0].value
  if(textlessFinal)process({inputTranscription:{text:yes,finished:false}})
  if(director){director.toolCall({functionCalls:[{id:'late-1',name:FREE_TURN_DIRECTOR_TOOL,args:{}}]});gate.beginCoachTurn()}
  const held=process({turnComplete:true})
  assert.equal(held.content.turnComplete,undefined)
  assert.equal(gate.awaitingInputCompletion(),true)
  assert.equal(gate.canSend(2000),false,'another microphone turn cannot replace this answer')
  assert.equal(cap.snapshot().rows.length,0)
  const final=process({inputTranscription:textlessFinal?{finished:true}:{text:yes,finished:true}})
  assert.equal(final.content.turnComplete,true)
  assert.equal(final.rows.find(row=>row.role==='client')?.text,yes)
  assert.equal(cap.snapshot().rows[0]?.value,yes)
  assert.equal(completed,1)
  assert.equal(gate.awaitingInputCompletion(),false)
  assert.equal(gate.expireInputCompletion(5000),null)
  if(director)assert.match(director.nextContinuation()?.realtimeInput.text||'',/Readiness is verified/)
  assert.equal(gate.observedContent({inputTranscription:{text:yes,finished:true}}).inputTranscription,undefined,'duplicates after completion cannot fill another field')
 }
})

test('Phase 0 uses delayed final speech without accepting an interim navigation choice',async()=>{
 const {createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 const {chooseResume}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 for(const locale of ['ru','en']){
  const gate=new NativeCoachInputGate(),captions=createAntiStressObservedTranscript(),text=locale==='ru'?'Продолжим':'Continue'
  gate.noteSentFrame(.03,64)
  captions.observe(gate.reconcileInputCompletion({inputTranscription:{text,finished:false}},1000),1)
  assert.deepEqual(captions.observe(gate.reconcileInputCompletion({turnComplete:true},1100),2),[])
  const final=gate.reconcileInputCompletion({inputTranscription:{finished:true}},1150)
  const row=captions.observe(final,3).find(value=>value.role==='client')
  assert.equal(chooseResume(row?.text,locale,{humanSpeech:gate.userSpeech,rejected:row?.rejected===true,allowContinue:true}),'continue')
 }
})

test('missing or rejected final ASR has a fixed bound and never promotes a draft',async()=>{
 const {createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 const gate=new NativeCoachInputGate(),captions=createAntiStressObservedTranscript()
 gate.noteSentFrame(.03,64)
 captions.observe(gate.reconcileInputCompletion({inputTranscription:{text:'Yes',finished:false}},1000),1)
 captions.observe(gate.reconcileInputCompletion({turnComplete:true},1100),2)
 assert.equal(gate.inputCompletionWait(1100),1200)
 assert.equal(gate.reconcileInputCompletion({turnComplete:true},1800).turnComplete,undefined)
 assert.equal(gate.inputCompletionWait(1800),500,'a duplicate boundary cannot extend the deadline')
 assert.equal(gate.expireInputCompletion(2299),null)
 const rejected=gate.expireInputCompletion(2300)
 assert.deepEqual(rejected,{turnComplete:true,inputRejected:true})
 assert.equal(gate.reconcileInputCompletion(rejected,2300).turnComplete,true)
 const rows=captions.observe(rejected,3)
 assert.equal(rows[0].rejected,true)
 assert.equal(rows[0].text,'')
 gate.finishCoachTurn()
 assert.equal(gate.observedContent({inputTranscription:{text:'Yes',finished:true}}).inputTranscription,undefined)
 const invalid=new NativeCoachInputGate();invalid.noteSentFrame(.03,64)
 assert.deepEqual(invalid.reconcileInputCompletion({turnComplete:true,inputRejected:true},0),{turnComplete:true,inputRejected:true})
 assert.equal(invalid.awaitingInputCompletion(),false)
})

test('final caption waiting keeps microphone, echo and cancellation fences',()=>{
 const fake={inputTranscription:{text:'Yes',finished:true},turnComplete:true}
 const silent=new NativeCoachInputGate()
 assert.equal(silent.reconcileInputCompletion(fake,0),fake)
 assert.equal(silent.observedContent(fake).inputTranscription,undefined)
 assert.equal(silent.awaitingInputCompletion(),false)
 for(const cancel of ['transport','interrupt']){
  const gate=new NativeCoachInputGate();gate.noteSentFrame(.03,64)
  gate.reconcileInputCompletion({turnComplete:true},0)
  if(cancel==='transport')gate.resetTransport(100)
  else{gate.reconcileInputCompletion({interrupted:true},100);gate.finishCoachTurn()}
  assert.equal(gate.expireInputCompletion(2000),null)
  assert.equal(gate.observedContent(fake).inputTranscription,undefined)
 }
 const echo=new NativeCoachInputGate(),phrase='Please take a comfortable seated position'
 echo.noteSentFrame(.03,64);echo.beginCoachTurn();echo.playbackStart()
 echo.reconcileInputCompletion({turnComplete:true},0)
 const output=echo.reconcileInputCompletion({inputTranscription:{text:phrase,finished:true}},100,phrase)
 assert.equal(output.turnComplete,undefined)
 assert.equal(echo.awaitingInputCompletion(),true,'speaker echo cannot settle a missing client caption')
 const normal=new NativeCoachInputGate();normal.noteSentFrame(.03,64)
 normal.reconcileInputCompletion({inputTranscription:{text:'Yes',finished:true}},100)
 assert.equal(normal.reconcileInputCompletion({turnComplete:true},101).turnComplete,true)
 assert.equal(normal.awaitingInputCompletion(),false,'normal final-first input has no added wait')
})

test('Phase 0 streams a finalized non-choice response without a second generation, but not an explicit decision',async()=>{
 const {chooseResume}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 const select=text=>chooseResume(text,'ru',{humanSpeech:true,continueOffered:true})
 const fresh=()=>{const g=new NativeCoachInputGate();g.noteSentFrame(.02,64);return g}
 const g=fresh()
 assert.deepEqual(g.filterNavigationReply({outputTranscription:{text:'Мы остановились'}},['a'],1000,select).audio,[])
 const reply=g.filterNavigationReply({inputTranscription:{text:'А где мы остановились?',finished:true}},['b'],1010,select)
 assert.deepEqual(reply.audio,['a','b']);assert.equal(reply.delivered,true)
 assert.equal(reply.content.outputTranscription.text,'Мы остановились')
 assert.deepEqual(g.filterNavigationReply({outputTranscription:{text:'на этапе знакомства.'}},['c'],1020,select).audio,['c'])
 assert.equal(g.filterNavigationReply({turnComplete:true},[],1030,select).delivered,true)
 const chosen=fresh()
 assert.deepEqual(chosen.filterNavigationReply({inputTranscription:{text:'Да',finished:true},outputTranscription:{text:'Продолжим'}},['wrong'],1000,select).audio,[])
 const completed=chosen.filterNavigationReply({turnComplete:true},[],1010,select)
 assert.equal(completed.delivered,false);assert.equal(completed.played,false)
 assert.equal(completed.content.inputRejected,undefined)
 const partial=fresh()
 assert.deepEqual(partial.filterNavigationReply({inputTranscription:{text:'А где',finished:false}},['held'],1000,select).audio,[])
 assert.equal(partial.filterNavigationReply({turnComplete:true,inputRejected:true},[],1010,select).delivered,false)
 const late=fresh()
 assert.deepEqual(late.filterNavigationReply({inputTranscription:{text:'Где остановились?'},outputTranscription:{text:'На знакомстве.'}},['held'],1000,select).audio,[])
 assert.deepEqual(late.filterNavigationReply({turnComplete:true},[],1010,select).audio,['held'])
 const empty=fresh()
 empty.filterNavigationReply({inputTranscription:{text:'Где остановились?',finished:true},outputTranscription:{text:'На знакомстве.'}},[],1000,select)
 assert.equal(empty.filterNavigationReply({turnComplete:true},[],1010,select).delivered,false)
})

test('late corrected final navigation choice retires already streamed non-choice audio without fabricating consent',async()=>{
 const {chooseResume}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 const select=text=>chooseResume(text,'ru',{humanSpeech:true,continueOffered:true})
 const gate=new NativeCoachInputGate();gate.noteSentFrame(.02,64)
 const prior=gate.filterNavigationReply({inputTranscription:{text:'Где остановились?',finished:true,startOffset:'0s',endOffset:'1s'}},['initial'],1000,select)
 assert.equal(prior.delivered,true)
 const final=gate.filterNavigationReply({inputTranscription:{text:'Да',finished:true,startOffset:'0s',endOffset:'1s'},turnComplete:true},['not-played'],1100,select)
 assert.equal(final.played,true);assert.equal(final.delivered,false);assert.deepEqual(final.audio,[])
 assert.equal(final.content.inputRejected,undefined)
 gate.finishCoachTurn()
 gate.noteSentFrame(.02,64)
 assert.equal(gate.filterNavigationReply({inputTranscription:{text:'Где остановились?',finished:true}},['fresh'],1200,select).delivered,true)
})

test('first native reply streams on a textless final ASR marker without waiting for coach completion',()=>{
 for(const [welcome,answer,reply] of [
  ['Рад нашей встрече. Я Мерлин, ваш ИИ-коуч. Вам близко это приглашение?','Ну, окей.','Спасибо. Устройтесь удобно.'],
  ['Glad to meet you. I am your AI coach. Shall we begin?','Yes, okay.','Thank you. Make yourself comfortable.']
 ]){
  const gate=new NativeCoachInputGate()
  gate.noteCompletedRows([{role:'coach',text:welcome}],1);gate.finishCoachTurn()
  gate.noteSentFrame(.03,64)
  const send=(content,audio,now)=>{
   const filtered=gate.filterHumanReply(content,audio,now)
   return gate.filterOpeningReplay(filtered.content,filtered.audio)
  }
  assert.deepEqual(send({inputTranscription:{text:answer,finished:false}},[],10).audio,[])
  assert.deepEqual(send({outputTranscription:{text:reply}},['first'],20).audio,[])
  const released=send({inputTranscription:{finished:true}},[],30)
  assert.deepEqual(released.audio,['first'])
  assert.equal(released.content.outputTranscription.text,reply)
  assert.equal(released.content.turnComplete,undefined)
  assert.deepEqual(send({outputTranscription:{text:' '}},['second'],40).audio,['second'])
  assert.deepEqual(send({turnComplete:true},[],50).audio,[])
 }
})

test('textless final marker cannot promote separate interim, rejected or interrupted input',()=>{
 for(const content of [
  {interimInputTranscription:{text:'Да, подходит'}},
  {inputTranscription:{text:'Да, подходит',finished:false},inputRejected:true},
  {inputTranscription:{text:'Да, подходит',finished:false},interimInputTranscription:{text:'Да'}},
  {}
 ]){
  const gate=new NativeCoachInputGate();gate.noteSentFrame(.03,64)
  assert.deepEqual(gate.filterHumanReply(content,['held'],10).audio,[])
  assert.deepEqual(gate.filterHumanReply({inputTranscription:{finished:true}},[],20).audio,[])
 }
 const interrupted=new NativeCoachInputGate();interrupted.noteSentFrame(.03,64)
 interrupted.filterHumanReply({inputTranscription:{text:'Да',finished:false}},['held'],10)
 assert.deepEqual(interrupted.filterHumanReply({interrupted:true},[],20).audio,[])
 assert.deepEqual(interrupted.filterHumanReply({inputTranscription:{finished:true}},[],30).audio,[])
})

test('interrupting playback during late ASR does not discard the first reply to the new phrase',()=>{
 const gate=new NativeCoachInputGate({streamOrdinaryAudio:true}),fence=new NativeBargeFence()
 gate.noteSentFrame(.03,64)
 gate.beginCoachTurn();gate.playbackStart()
 assert.deepEqual(gate.reconcileInputCompletion({turnComplete:true},50),{})
 assert.equal(gate.awaitingInputCompletion(),true)
 assert.equal(gate.canProbeInterruption(false),false)
 assert.equal(gate.canProbeInterruption(true),true)
 fence.interrupt(gate.beginHumanInterruption(100,'Previous reply'))
 assert.equal(fence.waiting,false,'provider already sent its boundary')
 assert.equal(gate.awaitingInputCompletion(),false)
 assert.equal(gate.canSend(100),true)
 assert.equal(gate.bargeReply,true)
 assert.equal(gate.expireInputCompletion(2000),null)
 gate.noteSentFrame(.03,64)
 assert.equal(gate.userSpeech,true)
 assert.deepEqual(fence.filter({turnComplete:true},{turnComplete:true,audio:[]}),{})
 const phrase='Я имел в виду работу.'
 const input=fence.filter({inputTranscription:{text:phrase,finished:true}},{input:phrase,audio:[]})
 gate.filterHumanReply(gate.reconcileInputCompletion(input,110),[],110)
 const reply={modelTurn:{},outputTranscription:{text:'Тогда вернёмся к работе.'}}
 const fresh=fence.filter(reply,{audio:['fresh'],output:reply.outputTranscription.text})
 assert.equal(fresh,reply)
 assert.deepEqual(gate.filterHumanReply(fresh,['fresh'],120).audio,['fresh'])
 assert.equal(fence.filter({turnComplete:true},{turnComplete:true,audio:[]}).turnComplete,true)
 gate.finishCoachTurn();assert.equal(gate.bargeReply,false)
})
test('interrupting an unfinished model turn still excludes its old audio and captions',()=>{
 const gate=new NativeCoachInputGate(),fence=new NativeBargeFence()
 gate.noteSentFrame(.03,64);gate.beginCoachTurn();gate.playbackStart()
 fence.interrupt(gate.beginHumanInterruption(100,'Previous reply'))
 assert.equal(fence.waiting,true)
 assert.deepEqual(fence.filter({modelTurn:{},outputTranscription:{text:'old'}},{audio:['old'],output:'old'}),{})
 assert.deepEqual(fence.filter({interrupted:true},{audio:[],interrupted:true}),{})
 const reply={modelTurn:{}}
 assert.equal(fence.filter(reply,{audio:['fresh']}),reply)
})
test('confirmed interruption bounds greeting replay inspection without dropping speech',()=>{const gate=new NativeCoachInputGate();gate.noteCompletedRows([{role:'coach',text:'Рад нашей встрече.'}],0);gate.beginCoachTurn();gate.playbackStart();gate.beginHumanInterruption(100,'Old reply');const a='a'.repeat(16000),b='b'.repeat(16000);assert.deepEqual(gate.filterOpeningReplay({modelTurn:{}},[a]).audio,[]);assert.deepEqual(gate.filterOpeningReplay({modelTurn:{}},[b]).audio,[a,b]);assert.equal(gate.openingReplayState,'allowed')})

test('Director-approved audio with a settled microphone turn has the same half-second replay budget in RU, EN and ES',()=>{
 // The Director path authorizes output before replay inspection. Unlike
 // ordinary practice it does not run filterHumanReply a second time.
 for(const [greeting,answer] of [
  ['Рада нашей встрече. Я Мира.','У меня напряжены плечи.'],
  ['Glad to meet you. I am Mira.','My shoulders feel tense.'],
  ['¡Hola! Soy Mira, tu coach de IA.','Siento tensión en los hombros.']
 ]){
  const g=new NativeCoachInputGate()
  g.noteCompletedRows([{role:'coach',text:greeting}],0)
  assert.ok(g.openingPrefix)
  g.finishCoachTurn()
  const a='A'.repeat(16000),b='B'.repeat(16000)
  const pcm={modelTurn:{}}
  g.noteSentFrame(.04,64,10)
  g.reconcileInputCompletion({inputTranscription:{text:answer,finished:true}},20)
  g.beginCoachTurn(30)
  assert.equal(g.filterOpeningReplay(pcm,[a]).audio.length,0)
  assert.equal(g.filterOpeningReplay(pcm,[b]).audio.join('')===a+b,true,greeting)
  assert.deepEqual(g.filterOpeningReplay({outputTranscription:{text:'…'}},['tail']).audio,['tail'])
  g.finishCoachTurn()
  for(const caption of [
   {inputTranscription:{text:answer,finished:false}},
   {interimInputTranscription:{text:answer}},
   {inputRejected:true},
   {inputTranscription:{text:'mmm',finished:true}}
  ]){
   g.noteSentFrame(.04,64,100)
   g.reconcileInputCompletion(caption,110)
   g.beginCoachTurn(120)
   assert.equal(g.filterOpeningReplay(pcm,[a,b]).audio.length,0)
   g.finishCoachTurn()
  }
  // Even a real turn must not shorten inspection of a possible welcome.
  g.noteSentFrame(.04,64,200)
  g.reconcileInputCompletion({inputTranscription:{text:answer,finished:true}},210)
  g.beginCoachTurn(220)
  assert.equal(g.filterOpeningReplay({outputTranscription:{text:greeting.split(' ')[0]}},[a,b]).audio.length,0)
  assert.equal(g.filterOpeningReplay({outputTranscription:{text:greeting},turnComplete:true},['tail']).audio.length,0)
  g.finishCoachTurn()
  g.beginCoachTurn(300)
  assert.equal(g.filterOpeningReplay(pcm,[a,b]).audio.length,0,'application cue has no new microphone evidence')
 }
})

test('a delayed final ASR may finish a held turn under audible ordinary speech without replay or interim promotion',()=>{
 const gate=new NativeCoachInputGate({streamOrdinaryAudio:true})
 gate.noteSentFrame(.03,70,0)
 gate.playbackStart()
 const boundary=gate.reconcileInputCompletion({turnComplete:true,interimInputTranscription:{text:'да'}},100)
 assert.equal(boundary.turnComplete,undefined)
 assert.equal(gate.audibleInputCompletionGrace(1299),0)
 assert.equal(gate.audibleInputCompletionGrace(1300),800)
 assert.equal(gate.audibleInputCompletionGrace(1600),500)
 const final=gate.reconcileInputCompletion({inputTranscription:{text:'да',finished:true}},1700)
 assert.equal(final.turnComplete,true)
 assert.equal(gate.audibleInputCompletionGrace(1700),0)
 assert.equal(gate.expireInputCompletion(2100),null)
})

test('audible late-ASR grace never applies to silence, held model audio, a drained reply or a fresh human interruption',()=>{
 function held(streamOrdinaryAudio=true){
  const gate=new NativeCoachInputGate({streamOrdinaryAudio})
  gate.noteSentFrame(.03,70,0)
  gate.reconcileInputCompletion({turnComplete:true},100)
  return gate
 }
 assert.equal(held().audibleInputCompletionGrace(1300),0)
 const blocked=held(false);blocked.playbackStart();assert.equal(blocked.audibleInputCompletionGrace(1300),0)
 const drained=held();drained.playbackStart();drained.playbackEnd(1400);assert.equal(drained.audibleInputCompletionGrace(1400),0)
 const interrupt=held();interrupt.playbackStart();interrupt.beginHumanInterruption(1400);assert.equal(interrupt.audibleInputCompletionGrace(1500),0)
 const capped=held();capped.playbackStart()
 assert.equal(capped.audibleInputCompletionGrace(2099),1)
 assert.equal(capped.audibleInputCompletionGrace(2100),0)
 assert.deepEqual(capped.expireInputCompletion(2100),{turnComplete:true,inputRejected:true})
})


test('short coach clause is not a new client answer after a settled turn',()=>{
 for(const [locale,first,echo] of [['en','I prefer a slower pace.','No rush.'],['ru','Мне удобен медленный темп.','Не спешите.'],['es','Prefiero hablar despacio.','Sin prisa.']]){
  const gate=new NativeCoachInputGate();gate.noteSentFrame(.02,64,100)
  const final={inputTranscription:{text:first,finished:true}}
  gate.reconcileInputCompletion(final,150);assert.equal(gate.completionEvidence.explicitFinalInput(),first)
  gate.beginCoachTurn(200);gate.playbackStart()
  const packet={inputTranscription:{text:echo,finished:true},outputTranscription:{text:echo}}
  assert.equal(gate.observedContent(packet,echo).inputTranscription,undefined,locale+' stale flag cannot attribute coach speech to the client')
  gate.reconcileInputCompletion(packet,250,echo)
  assert.equal(gate.completionEvidence.explicitFinalInput(),first,locale+' real client answer remains unchanged')
  assert.equal(gate.observedContent(final,echo).inputTranscription.text,first,'duplicate final remains available to the existing deduper')
  const untouched=new NativeCoachInputGate();untouched.noteSentFrame(.02,64,100);untouched.beginCoachTurn(200);untouched.playbackStart()
  assert.equal(untouched.observedContent(packet,echo).inputTranscription.text,echo,'late first short client answer is not vetoed')
  gate.beginHumanInterruption(300,echo);gate.noteSentFrame(.02,64,350)
  assert.equal(gate.observedContent(packet,echo).inputTranscription.text,echo,'fresh microphone-proven barge-in may repeat short words')
 }
})
