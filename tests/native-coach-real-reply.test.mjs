import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'

const packet=(value={})=>({audio:[],output:null,turnComplete:false,interrupted:false,...value})
const gate=()=>new NativeCoachInputGate({tailMs:650})
const question=(g,now=1000)=>g.noteCompletedRows([{role:'coach',text:'Как вам такой взгляд?'}],now)
const voiced=g=>g.noteSentFrame(.02,64)

test('silence and unsolicited provider output cannot become a second coach turn',()=>{
 const g=gate()
 question(g)
 assert.equal(g.rejectUnsolicited(packet({audio:['pcm'],output:'Понял вас. Готовы продолжить?'})),true)
 assert.equal(g.rejectUnsolicited(packet({output:'Готовы продолжить?'})),true)
 assert.equal(g.rejectUnsolicited(packet({turnComplete:true})),true)
 assert.equal(g.waitingForAnswer(),true)
 assert.equal(g.mayRepairQuestion(),false)
 assert.equal(g.canSend(2000),true)
 assert.equal(g.nextQuestionReminder(15999),null)
 assert.equal(g.nextQuestionReminder(16000),null)
 assert.equal(g.nextQuestionReminder(50000),null)
})

test('a failed answer permits one repair after playback; silence alone never repeats',()=>{
 const g=gate()
 question(g)
 g.noteCompletedRows([{role:'client',text:'',rejected:true}],2000)
 g.playbackStart()
 assert.equal(g.nextQuestionReminder(30000),null)
 g.playbackEnd(5000)
 assert.equal(g.nextQuestionReminder(20649),null)
 assert.ok(g.nextQuestionReminder(20650))
 g.noteCompletedRows([{role:'coach',text:'Как вы относитесь к этой мысли?'}],21000)
 assert.equal(g.nextQuestionReminder(50000),null)
 g.noteCompletedRows([{role:'client',text:'Мне близка эта мысль.'}],50001)
 assert.equal(g.waitingForAnswer(),false)
 question(g,50002)
 assert.equal(g.nextQuestionReminder(65002),null)
 g.noteCompletedRows([{role:'client',text:'Повторите, пожалуйста.'}],65002)
 assert.equal(g.nextQuestionReminder(80001),null)
 assert.ok(g.nextQuestionReminder(80002))
})

test('VAD noise and unfinished ASR do not unlock any output or protocol answer',()=>{
 const g=gate()
 question(g);voiced(g)
 const held=g.filterHumanReply({interimInputTranscription:{text:'Эм'},outputTranscription:{text:'Понял вас.'}},['pcm1'],2000)
 assert.deepEqual(held.audio,[])
 assert.equal(held.content.outputTranscription,undefined)
 const result=g.filterHumanReply({turnComplete:true,outputTranscription:{text:'Готовы продолжить?'}},['pcm2'],3000)
 assert.deepEqual(result.audio,[])
 assert.equal(result.content.outputTranscription,undefined)
 assert.equal(result.content.inputRejected,true)
 g.noteCompletedRows([{role:'client',rejected:true,text:''}],3000)
 assert.equal(g.waitingForAnswer(),true)
 assert.equal(g.mayRepairQuestion(),true)
})

test('late final real speech releases queued audio in order and preserves coach caption',()=>{
 const g=gate();voiced(g)
 assert.deepEqual(g.filterHumanReply({outputTranscription:{text:'Благодарю.'}},['a'],1000).audio,[])
 const result=g.filterHumanReply({inputTranscription:{text:'Да, мне близко.',finished:true},outputTranscription:{text:'Как вы сейчас?'},turnComplete:true},['b'],2000)
 assert.deepEqual(result.audio,['a','b'])
 assert.equal(result.content.outputTranscription.text,'Благодарю. Как вы сейчас?')
})

test('an app greeting is permitted and a direct repeat request retains the question',()=>{
 const g=gate();g.beginCoachTurn()
 assert.equal(g.rejectUnsolicited(packet({audio:['a']})),false)
 g.finishCoachTurn();question(g)
 g.noteCompletedRows([{role:'client',text:'Повторите вопрос'}],2000)
 assert.equal(g.waitingForAnswer(),true)
 assert.equal(g.mayRepairQuestion(),true)
})

test('shared native UI gates output, captures only permitted captions, and blocks pacing while waiting',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.ok(panel.includes('r.inputGate.rejectUnsolicited(packet)'))
 assert.ok(panel.includes('r.inputGate.filterHumanReply(inputObserved,packet.audio,Date.now())'))
 assert.ok(panel.includes('r.inputGate.noteCompletedRows(captionRows,performance.now())'))
 assert.ok(panel.includes('for(const data of reply.audio)'))
 assert.ok(panel.includes('!r.inputGate.waitingForAnswer()'))
 assert.ok(panel.includes('r.inputGate.nextQuestionReminder(performance.now())'))
})

import {isExplicitReflectionRequest,dialogueRepairReason} from '../lib/coaching/coach-dialogue-clarification.mjs'
import {createFreeTurnDirector,FREE_TURN_DIRECTOR_TOOL} from '../lib/coaching/free-coach-turn-director.mjs'
for(const phrase of ['Дайте подумать','Let me think','Déjame pensar'])test('Living Dialogue reflection hold '+phrase,()=>{
 const g=gate();question(g)
 g.noteCompletedRows([{role:'client',text:phrase}],2000)
 assert.equal(g.isReflecting(),true)
 assert.equal(g.waitingForAnswer(),true)
 assert.equal(g.mayRepairQuestion(),false)
 assert.equal(g.nextQuestionReminder(90000),null)
 g.noteCompletedRows([{role:'client',text:'',rejected:true}],90001)
 assert.equal(g.isReflecting(),true)
 g.noteCompletedRows([{role:'client',text:'I want to focus on my work.'}],90002)
 assert.equal(g.isReflecting(),false)
 assert.equal(g.waitingForAnswer(),false)
 assert.equal(dialogueRepairReason({text:phrase}),'uncertain')
 assert.equal(isExplicitReflectionRequest('«'+phrase+'»'),false)
 const d=createFreeTurnDirector({capture:{planHumanReply(){throw Error('must not plan from pause')},verifiedContinuation(){throw Error('must not advance from pause')}}})
 d.humanTurn()
 d.observeInput({inputTranscription:{text:phrase,finished:true}})
 const response=d.toolCall({functionCalls:[{name:FREE_TURN_DIRECTOR_TOOL,id:'pause1',args:{}}]})
 assert.match(response.toolResponse.functionResponses[0].response.result,/Wait silently/)
 assert.equal(d.suppressOutput(),true)
 d.complete()
 assert.equal(d.nextContinuation(),null)
})
test('reflection hold leaves the ordinary microphone gate and explicit stops intact',()=>{
 const g=gate();question(g);g.noteCompletedRows([{role:'client',text:'Let me think'}],2000)
 assert.equal(g.canSend(3000),true)
 assert.equal(dialogueRepairReason({text:'Stop'}),'stop')
 assert.equal(isExplicitReflectionRequest('I am thinking about my work'),false)
 assert.equal(isExplicitReflectionRequest('Let me think about leaving my job'),false)
})

test('delivery review observes microphone-evidenced pairs and preserves reminder timing',()=>{
 const g=gate()
 const rows=[{role:'client',text:'Мне близка эта идея.'},{role:'coach',text:'Что важно? Что мешает?'}]
 g.noteCompletedRows(rows,1000)
 assert.deepEqual(g.deliveryFeedback().flags,[])
 voiced(g);g.noteCompletedRows(rows,2000);g.finishCoachTurn()
 assert.deepEqual(g.deliveryFeedback().flags,['multiple_questions'])
 assert.equal(g.nextQuestionReminder(17000),null)
 g.noteCompletedRows([{role:'client',text:'',rejected:true}],2001)
 assert.equal(g.nextQuestionReminder(17000),null)
 assert.match(g.nextQuestionReminder(17001).realtimeInput.text,/Repeat only one short authorized question/)
 g.reset(18000)
 assert.deepEqual(g.deliveryFeedback().flags,[])
})

test('a finalized human answer still has a bounded coach reply deadline during low residual mic input',()=>{
 const g=new NativeCoachInputGate()
 g.noteSentFrame(.02,64,100)
 g.reconcileInputCompletion({inputTranscription:{text:'Stressed',finished:true}},600)
 assert.equal(g.completionEvidence.explicitFinalInput(),'Stressed')
 for(let now=900;now<8200;now+=300)g.noteSentFrame(.007,64,now)
 assert.equal(g.stalledReply(8100),'recover')
})

test('only playback-bound PCM renews native reply progress; deliberate quiet remains separate',()=>{
 const src=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(src,/if\(packet\.audio\.length&&!packet\.interrupted\)r\.inputGate\.noteReplyProgress/)
 assert.doesNotMatch(src,/if\(human&&rawAudio\.length\)r\.inputGate\.notePhaseZeroProgress/)
 assert.match(src,/if\(!packet\.interrupted&&!r\.parked&&!suppressed\)for\(const data of reply\.audio\)\{\s*if\(r\.entryReady&&!r\.pendingRecovery&&!r\.outputMuted\)r\.turnTiming\.gateRelease\(performance\.now\(\)\)\s*if\(!r\.player\.append\(data\)\)throw Error\(\)\s*if\(!r\.outputMuted\)r\.inputGate\.noteReplyProgress/)
})

test('Express Relax does not re-offer Smart Start, while Smart Start hints do not require an extra screen',()=>{
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const guide=readFileSync(new URL('../components/my-coach-smart-guide.jsx',import.meta.url),'utf8')
 assert.match(gate,/showSmartStartTeaser=smartStartAllowed&&!smartStartSelected&&!\['express-relax','advanced-anti-stress'\]\.includes\(quickEntry\?\.id\)/)
 assert.match(gate,/if\(quickEntry\?\.id==='express-relax'\)\{void openRelax\(trusted,true\);return\}/)
 assert.match(guide,/visibleQuick=!message\.trim\(\)&&\(chat\|\|row\)\?quick:\[\]/)
 assert.match(guide,/showSuggestions=!hidden&&Boolean\(previewRow\|\|row\|\|visibleQuick\.length\)/)
 assert.match(guide,/\{visibleQuick\.length>0&&<div data-coach-first-screen-suggestions>/)
 const visibility=guide.match(/const visibleQuick=([^\n]+)/)?.[1]
 const visible=new Function('message','speaking','chat','row','activeContext','quick','return '+visibility)
 assert.deepEqual(visible('',true,false,null,false,[1]),[])
 assert.deepEqual(visible('',true,false,{id:'recommended'},false,[1]),[1])
 assert.deepEqual(visible('',true,false,null,true,[1]),[])
 assert.deepEqual(visible('',false,false,null,false,[1]),[])
 assert.deepEqual(visible('',false,true,null,false,[1]),[1])
 assert.deepEqual(visible('',false,false,{id:'recommended'},false,[1]),[1])
 assert.deepEqual(visible('typed',false,false,null,false,[1]),[])
 assert.match(guide,/\{!speaking&&<p id=\{notice\} className=\{styles\.callVoiceDisclosure\}>\{w\.voiceNotice\}/)
 assert.match(guide,/const destinationOffered=Boolean\(destinationVoiceNotice&&\[row,\.\.\.visibleQuick,\.\.\.\(chat\?choices:\[\]\)\]\.some\(item=>item&&directVoice\?\.\(item\)\)\)/)
 assert.match(guide,/showDestination\?<div id=\{speaking\?undefined:notice\}><p id=\{destinationNotice\} className=\{styles\.callVoiceDisclosure\}>\{destinationVoiceNotice\}/)
})

import {createNativeAttunedRelaxCapture,nativeAttunedRelaxProtocolFields,nativeAttunedRelaxScenario} from '../lib/coaching/native-relax-attuned-capture.mjs'
import {GUIDED_IMMERSION_EXISTING_COURSE_IDS,GUIDED_IMMERSION_RELEASE} from '../lib/coaching/express-relax-guided-immersion.mjs'

for(const coachId of GUIDED_IMMERSION_EXISTING_COURSE_IDS)for(const locale of ['ru','en'])test('Live Relax audio precedes ASR and does not duplicate the next question '+coachId+' '+locale,()=>{
 const spec={coachId,locale,releaseId:GUIDED_IMMERSION_RELEASE,program:'anti-stress',courseSessionId:'anti_stress_mini',protocolCourseId:'express-relax',protocolSessionId:'express_relax_'+coachId,compactExpress:true,mode:'relax-preferences'}
 spec.fields=nativeAttunedRelaxProtocolFields(spec)
 const c=createNativeAttunedRelaxCapture('session',spec,{attunedScope:{coachId,locale,releaseId:spec.releaseId,sessionId:'session',attemptId:'attempt',revision:1,readinessVerified:true}})
 const {opening}=nativeAttunedRelaxScenario(spec)
 const g=gate()
 c.startCue()
 for(let i=0;i<3;i++){
  const q=opening[i],text=[q.lead,q.question].filter(Boolean).join(' ')
  if(i){
   voiced(g)
   g.streamOrdinaryAudio=c.liveDialogue()
   const first=g.filterHumanReply({modelTurn:{}},['pcm'],10)
   assert.deepEqual(first.audio,['pcm'])
   c.observe(first.content,10,{humanSpeech:true})
  }
  c.noteAudio();c.playbackStart()
  c.observe({outputTranscription:{text}},20)
  const answer=i===1?(locale==='en'?'stressed':'в стрессе'):(locale==='en'?'Okay.':'Окей.')
  c.observe({turnComplete:true,...(i?{inputTranscription:{text:answer,finished:true}}:{})},30,{humanSpeech:i>0})
  c.playbackEnd()
  assert.equal(c.currentCheckpoint(),q.id)
  assert.equal(c.takeContinuation(),null)
  assert.equal(c.nextCorrection(),null)
  assert.equal(c.canPractice(),false)
  g.finishCoachTurn()
 }
 c.observe({inputTranscription:{text:locale==='en'?'Okay.':'Окей.',finished:true},turnComplete:true},40,{humanSpeech:true})
 assert.equal(c.currentCheckpoint(),'practice_permission')
 assert.equal(c.canPractice(),false)
})

for(const [label,suffix,quoted,accept] of [
 ['literal','Если видна кнопка для голосового ввода, нажмите её и назовите число.',false,true],
 ['no period','Если видна кнопка для голосового ввода, нажмите её и назовите число',false,true],
 ['е/ё substitution','Если видна кнопка для голосового ввода, нажмите ее и назовите число.',false,true],
 ['quoted example','Если видна кнопка для голосового ввода, нажмите ее и назовите число.',true,false],
 ['not exact','Если видна кнопка для голосового ввода, нажмите её и назовите результат.',false,false],
])test('audible rating checkpoint still requires the valid prompt: '+label,()=>{
 const coachId='max',locale='ru',releaseId=GUIDED_IMMERSION_RELEASE
 const spec={coachId,locale,releaseId,program:'anti-stress',courseSessionId:'anti_stress_mini',protocolCourseId:'express-relax',protocolSessionId:'express_relax_max',compactExpress:true,mode:'relax-preferences'}
 spec.fields=nativeAttunedRelaxProtocolFields(spec)
 const c=createNativeAttunedRelaxCapture('session',spec,{attunedScope:{coachId,locale,releaseId,sessionId:'session',attemptId:'attempt',revision:1,readinessVerified:true}})
 const {opening,choices}=nativeAttunedRelaxScenario(spec)
 let time=0
 const speak=text=>{c.noteAudio();c.playbackStart();c.observe({outputTranscription:{text},turnComplete:true},time+=10);c.playbackEnd()}
 const reply=text=>c.observe({inputTranscription:{text,finished:true},turnComplete:true},time+=10,{humanSpeech:true})
 c.startCue()
 const answers=['в стрессе','да','да',choices.find(x=>x.id!=='rest').label]
 for(let i=0;i<4;i++){
  const q=opening[i];speak([q.lead,q.question].filter(Boolean).join(' '));reply(answers[i])
 }
 assert.equal(c.currentCheckpoint(),'baseline_tension')
 const q=opening[4], prompt=[q.lead,q.question].filter(Boolean).join(' ')+' '+suffix
 assert.equal(c.assessmentCheckpoint(),null)
 speak(quoted?'«'+prompt+'»':prompt)
 assert.equal(Boolean(c.assessmentCheckpoint()),accept)
})

for(const locale of ['ru','en'])for(const coachId of ['cleopatra','carmen','dion','max'])test('private 0–10 form is stage-bound even when audible rating caption is paraphrased: '+coachId+' '+locale,()=>{
 const releaseId=GUIDED_IMMERSION_RELEASE
 const spec={coachId,locale,releaseId,program:'anti-stress',courseSessionId:'anti_stress_mini',protocolCourseId:'express-relax',protocolSessionId:'express_relax_'+coachId,compactExpress:true,mode:'relax-preferences'}
 spec.fields=nativeAttunedRelaxProtocolFields(spec)
 const c=createNativeAttunedRelaxCapture('session',spec,{attunedScope:{coachId,locale,releaseId,sessionId:'session',attemptId:'attempt',revision:1,readinessVerified:true}})
 const {opening,choices}=nativeAttunedRelaxScenario(spec)
 let time=0
 const speak=text=>{c.noteAudio();c.playbackStart();c.observe({outputTranscription:{text},turnComplete:true},time+=10);c.playbackEnd()}
 const reply=text=>c.observe({inputTranscription:{text,finished:true},turnComplete:true},time+=10,{humanSpeech:true})
 c.startCue()
 const focus=choices.find(x=>x.id!=='rest')||choices[0]
 const answers=[locale==='ru'?'в стрессе':'stressed',locale==='ru'?'да':'yes',locale==='ru'?'да':'yes',focus.label]
 for(let i=0;i<4;i++){
  assert.equal(c.privateAssessmentOffer(),null);assert.equal(c.privateAssessmentStage(),null)
  const q=opening[i];speak([q.lead,q.question].filter(Boolean).join(' '));reply(answers[i])
 }
 assert.equal(c.currentCheckpoint(),'baseline_tension')
 assert.equal(c.assessmentCheckpoint(),null)
 const offer=c.privateAssessmentOffer()
 assert.ok(offer);assert.equal(offer.when,'before');assert.equal(offer.target,focus.id==='rest'?'general':'focus:'+focus.id)
 assert.equal(c.privateAssessmentStage().scope.attemptId,'attempt')
 // An altered optional coach caption cannot unlock consent or hide the explicit UI.
 speak(locale==='ru'?'Выберите число от нуля до десяти на экране.':'Choose a number between zero and ten on the screen.')
 assert.equal(c.assessmentCheckpoint(),null)
 assert.deepEqual(c.privateAssessmentOffer(),offer)
 const row={...offer.scope,fieldId:'baseline_tension',sequence:offer.sequence,source:'private-ui',finalInput:true,verified:true,outcome:'rated',ratingValue:7,ratingTarget:offer.target}
 assert.equal(c.submitAssessmentDecision({...row,ratingTarget:'focus:wrong'}),false)
 assert.equal(c.submitAssessmentDecision({...row,source:'provider'}),false)
 assert.equal(c.submitAssessmentDecision({...row,attemptId:'other'}),false)
 assert.equal(c.canPractice(),false)
 assert.equal(c.submitAssessmentDecision(row),true)
 assert.equal(c.privateAssessmentOffer(),null)
 assert.equal(c.privateAssessmentStage(),null)
 assert.equal(c.submitAssessmentDecision(row),false)
 assert.equal(c.snapshot().rows.find(x=>x.fieldId==='baseline_tension').value,locale==='ru'?'Оценка отмечена':'Rating marked')
})
test('private microphone gate precedes sending PCM and both views offer exactly one local form',()=>{
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const rating=readFileSync(new URL('../components/express-relax-tension.jsx',import.meta.url),'utf8')
 const capture=host.slice(host.indexOf('   const capture=chunk=>{'),host.indexOf('    if(captureGeneration!==r.pauseGeneration'))
 assert.match(capture,/if\(r.attunedRelax&&r.protocolCapture\?\.privateAssessmentStage\?\.\(\)\)\{[\s\S]*?return/)
 assert.doesNotMatch(capture,/socket\.send/)
 assert.match(host,/liveRating&&!chatOpen&&[^\n]+renderLiveRating\('portrait',true\)/)
 assert.match(host,/liveRating&&[^\n]+renderLiveRating\('chat',true\)/)
 assert.match(rating,/choosePrivateTensionVoice\(\{Speech:localTensionRecognition\(window\)/)
 assert.match(rating,/const scopedVoiceDraft=voiceScope!==null&&voiceDraft\?\.scope===voiceScope&&validTensionRating\(voiceDraft.value\)\?voiceDraft.value:null/)
 assert.match(rating,/scopedVoiceDraft!==null&&voiceState==='confirm'/)
 assert.match(rating,/if\(voiceScopeRef.current===voiceScope\)submit\(when,scopedVoiceDraft\)/)
 assert.doesNotMatch(rating,/voiceDraft!==null&&voiceState==='confirm'/)
 assert.match(rating,/Array\.from\(\{length:11\}/)
})

for(const locale of ['ru','en'])test('late listening boundary at private rating keeps PCM blocked and only explicit skip can proceed '+locale,()=>{
 const coachId='cleopatra',releaseId=GUIDED_IMMERSION_RELEASE
 const spec={coachId,locale,releaseId,program:'anti-stress',courseSessionId:'anti_stress_mini',protocolCourseId:'express-relax',protocolSessionId:'express_relax_cleopatra',compactExpress:true,mode:'relax-preferences'}
 spec.fields=nativeAttunedRelaxProtocolFields(spec)
 const c=createNativeAttunedRelaxCapture('session',spec,{attunedScope:{coachId,locale,releaseId,sessionId:'session',attemptId:'attempt',revision:1,readinessVerified:true}})
 const {opening,choices}=nativeAttunedRelaxScenario(spec)
 let time=0
 const speak=text=>{c.noteAudio();c.playbackStart();c.observe({outputTranscription:{text},turnComplete:true},time+=10);c.playbackEnd()}
 const reply=text=>c.observe({inputTranscription:{text,finished:true},turnComplete:true},time+=10,{humanSpeech:true})
 c.startCue()
 const answers=[locale==='ru'?'в стрессе':'stressed',locale==='ru'?'да':'yes',locale==='ru'?'да':'yes',choices.find(x=>x.id!=='rest').label]
 for(let i=0;i<4;i++){const q=opening[i];speak([q.lead,q.question].filter(Boolean).join(' '));reply(answers[i])}
 const offer=c.privateAssessmentOffer()
 // A finalized packet can arrive after focus acceptance. It is only a
 // boundary preference, not a rating or renewed consent.
 reply(locale==='ru'?'Просто выслушайте меня.':'Just listen to me.')
 assert.ok(c.privateAssessmentStage())
 assert.deepEqual(c.privateAssessmentOffer(),{...offer,skipOnly:true})
 const row={...offer.scope,fieldId:'baseline_tension',sequence:offer.sequence,source:'private-ui',finalInput:true,verified:true}
 assert.equal(c.submitAssessmentDecision({...row,outcome:'rated',ratingValue:7,ratingTarget:offer.target}),false)
 assert.equal(c.submitAssessmentDecision({...row,outcome:'skipped'}),true)
 assert.equal(c.privateAssessmentStage(),null)
 assert.equal(c.snapshot().rows.find(x=>x.fieldId==='baseline_tension').status,'skipped')
})
