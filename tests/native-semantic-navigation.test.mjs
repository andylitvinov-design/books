import test from 'node:test'
import assert from 'node:assert/strict'
import {NATIVE_SEMANTIC_NAVIGATION,NATIVE_NAVIGATION_TOOL,nativeNavigationDeclaration,nativeSemanticNavigationEnabled,readNativeNavigationCall,proposeNativeNavigation,completeNativeNavigation,nativeExplicitNavigationFallback,nativeDirectNavigationFastCue,nativeNavigationAckMatches,nativeNavigationResponse,nativeSemanticNavigationCue,nativeSemanticNavigationAcknowledgement,takeNativeNavigationRepair} from '../lib/coaching/native-semantic-navigation.mjs'
import {geminiOwnerPracticeSetup,geminiLiveStartMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {issueOwnerNativeDirectToken} from '../lib/coaching/owner-native-direct-token.mjs'
import {readFileSync} from 'node:fs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import {chooseResume,directResumeAcknowledgementText,directResumeAcknowledgementMatches,reuseNativeNavigationAcknowledgement,createResumeAcknowledgement,resumeLiveNavigationCue,resumeChoiceInstruction,resumeNavigationContext} from '../lib/coaching/native-resume-voice-choice.mjs'

const socket={}
const ctx={pending:true,humanSpeech:true,allowContinue:true,ready:true,socket,generation:1}
const call=action=>({functionCalls:[{id:'call-1',name:NATIVE_NAVIGATION_TOOL,args:{action}}]})
const row=text=>({role:'client',text})
test('native model owns meaning; no phrase dictionary is required for the final microphone row',()=>{
 for(const [action,phrase] of [['restart','Я же уже сказал, давай заново.'],['restart','Давайте оставим то, что было, и откроем чистую страницу.'],['continue','Вернёмся туда, на чём оборвался разговор.'],['restart','Forget the earlier attempt; a clean slate would be better.']]){
  const parsed=readNativeNavigationCall(call(action))
  const candidate=proposeNativeNavigation(parsed,ctx)
  assert.equal(completeNativeNavigation(candidate,row(phrase),ctx),action)
  assert.equal(completeNativeNavigation(candidate,row(phrase),{...ctx,humanSpeech:false}),null)
  assert.equal(completeNativeNavigation(candidate,{...row(phrase),rejected:true},ctx),null)
  assert.equal(completeNativeNavigation(candidate,row(phrase),{...ctx,generation:2}),null)
  assert.equal(completeNativeNavigation(candidate,row(phrase),{...ctx,socket:{}}),null)
  assert.equal(completeNativeNavigation(candidate,{role:'coach',text:phrase},ctx),null)
  assert.equal(completeNativeNavigation(candidate,row(''),ctx),null)
 }
})
test('a tool call is neither microphone evidence nor authorization to start a practice',()=>{
 const parsed=readNativeNavigationCall(call('continue'))
 for(const patch of [{pending:false},{humanSpeech:false},{ready:false},{parked:true},{resolving:true},{prior:parsed},{allowContinue:false}])assert.equal(proposeNativeNavigation(parsed,{...ctx,...patch}),null)
 assert.equal(proposeNativeNavigation(parsed,{...ctx,socket:null}),null)
 assert.equal(readNativeNavigationCall(call('practice')),null)
 assert.equal(readNativeNavigationCall({functionCalls:[...call('continue').functionCalls,...call('restart').functionCalls]}),null)
 assert.equal(readNativeNavigationCall({functionCalls:[{id:'1',name:NATIVE_NAVIGATION_TOOL,args:{action:'restart',consent:true}}]}),null)
 assert.equal(nativeNavigationResponse(parsed,true).toolResponse.functionResponses[0].response.result.status,'received_pending_verification')
 assert.equal(nativeNavigationResponse(parsed,false).toolResponse.functionResponses[0].response.result.status,'not_available')
})
test('tool-free handshake stays default; negotiated pilot has just one navigation tool',()=>{
 assert.equal(nativeSemanticNavigationEnabled(undefined),false)
 const args=['gemini-3.1-flash-live-preview','Kore','ru','clarity','clarity_day_1',null,null,'merlin']
 assert.equal(geminiOwnerPracticeSetup(...args).setup.tools,undefined)
 assert.deepEqual(geminiOwnerPracticeSetup(...args,NATIVE_SEMANTIC_NAVIGATION).setup.tools,[{functionDeclarations:[nativeNavigationDeclaration()]}])
 assert.throws(()=>geminiOwnerPracticeSetup(...args,'unknown'))
 const mixed=[...args];mixed[6]='legacy'
 assert.throws(()=>geminiOwnerPracticeSetup(...mixed,NATIVE_SEMANTIC_NAVIGATION))
})
test('the initial cue has no fixed confirmation phrase; the acknowledgement asks no question',()=>{
 const recovery={kind:'resume',entry:{id:'private-id',revision:2},cursor:'f0'}
 const preview={id:'private-id',revision:2,fields:[{id:'a'}],rows:[{fieldId:'a',status:'candidate',value:'PRIVATE'}]}
 const cue=nativeSemanticNavigationCue('ru','merlin',true,false,null,recovery,preview).clientContent.turns[0].parts[0].text
 assert.match(cue,/single application-supplied invitation/)
 assert.match(cue,/No second invitation/)
 assert.doesNotMatch(cue,/PRIVATE|private-id/)
 assert.match(nativeSemanticNavigationAcknowledgement('ru','restart').clientContent.turns[0].parts[0].text,/Do not ask a question/)
})

test('one automatic repair budget survives technical reconnects until a new pending entry',()=>{
 const state={}
 assert.equal(takeNativeNavigationRepair(state),true)
 assert.equal(takeNativeNavigationRepair(state),false)
 assert.equal(takeNativeNavigationRepair(state),false)
 assert.equal(takeNativeNavigationRepair(null),false)
 state.resumeClarificationSent=false
 assert.equal(takeNativeNavigationRepair(state),true)
})
test('token negotiation locks identical tool declaration on token and socket; default remains tool-free',async()=>{
 const project={model:'gemini-3.1-flash-live-preview',apiKey:'AIza'+'f'.repeat(35)}
 for(const locale of ['ru','en'])for(const navigationMode of [null,NATIVE_SEMANTIC_NAVIGATION]){
  const selection={personaId:'merlin',locale,courseSessionId:'clarity_day_1'},now=Date.now()
  let body
  const token=await issueOwnerNativeDirectToken(project,selection,'clarity',now+170000,{now,navigationMode,fetcher:async(_url,options)=>{body=JSON.parse(options.body);return {ok:true,json:async()=>({name:'auth_tokens/semantic-fixture-123456789'})}}})
  const setup=geminiOwnerPracticeSetup(token.model,token.voiceName,locale,'clarity',selection.courseSessionId,null,null,selection.personaId,token.navigationMode??null).setup
  assert.deepEqual(body.bidiGenerateContentSetup.tools,setup.tools??[])
  assert.equal(body.fieldMask.split(',').includes('tools'),true)
  assert.equal(token.navigationMode,navigationMode??undefined)
  const policy=body.bidiGenerateContentSetup.systemInstruction.parts[0].text
  for(const action of ['restart','continue'])assert.ok(policy.includes(JSON.stringify(directResumeAcknowledgementText(locale,action))))
  assert.ok(policy.includes('Never wait for one'))
  const cue=(navigationMode?nativeSemanticNavigationCue:resumeLiveNavigationCue)(locale,'merlin',true,false,null,null,null)
  assert.doesNotMatch(cue.clientContent.turns[0].parts[0].text,/FAST NATIVE ACK|select_session_navigation|Хорошо, начнём заново|Okay, let’s continue/)
  assert.equal(body.bidiGenerateContentSetup.systemInstruction.parts[0].text.includes('SEMANTIC NAVIGATION V1:'),navigationMode!==null)
 }
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 assert.match(server,/HH_OWNER_NATIVE_SEMANTIC_NAVIGATION_ENABLED==='true'&&request.headers.get\(NATIVE_NAVIGATION_HEADER\)===NATIVE_SEMANTIC_NAVIGATION/)
})

test('missing optional navigation tool cannot strand a clear final voice choice',()=>{
 for(const [locale,phrase,action] of [['ru','Новая сессия','restart'],['ru','Продолжить сессию','continue'],['en','New session','restart'],['en','Continue the session','continue'],['ru','Начнём заново','restart'],['ru','Ну давайте продолжим','continue'],['en','Start over','restart'],['en','Continue please','continue']]){
  assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,ctx),action)
  for(const patch of [{pending:false},{humanSpeech:false},{socket:null},{generation:null}])assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,{...ctx,...patch}),null)
  assert.equal(nativeExplicitNavigationFallback({...row(phrase),rejected:true},locale,ctx),null)
  assert.equal(nativeExplicitNavigationFallback({role:'coach',text:phrase},locale,ctx),null)
  assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,{...ctx,allowContinue:false}),action==='restart'?action:null)
 }
 for(const [locale,phrase] of [['ru','Да'],['ru','Какой у нас план?'],['ru','Продолжить или начать заново'],['ru','«Начнём заново»'],['ru','Начнём заново?'],['ru','Не продолжим'],['en','Yes'],['en','What is the plan?'],['en','Continue or start over'],['en','Start over?'],['en','“Start over”']]){
  assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,ctx),null)
  assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,{...ctx,allowContinue:false}),null)
 }
 // The active Phase 0 fallback explicitly opts into RU/EN navigation.
 // Keep ordinary callers locale-strict, and never infer cross-language consent.
 for(const [locale,phrase,action] of [['ru','start over','restart'],['en','начнём заново','restart'],['ru','Continue the session','continue'],['en','Продолжить сессию','continue']]){
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true}),null)
  assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,ctx),action)
  assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,{...ctx,allowContinue:false}),action==='restart'?action:null)
  for(const patch of [{pending:false},{humanSpeech:false},{socket:null},{generation:null}])assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,{...ctx,...patch}),null)
  assert.equal(nativeExplicitNavigationFallback({...row(phrase),rejected:true},locale,ctx),null)
  assert.equal(nativeExplicitNavigationFallback({role:'coach',text:phrase},locale,ctx),null)
 }
 for(const [locale,phrase] of [['ru','Yes'],['en','Да'],['ru','Start over?'],['en','«Начнём заново»'],['ru','Continue or start over'],['en','Не продолжим']]){
  for(const allowContinue of [true,false])assert.equal(nativeExplicitNavigationFallback(row(phrase),locale,{...ctx,allowContinue,continueOffered:true}),null)
 }
})
test('pending recovery exposes explicit choice and archived fields separately from active review',()=>{
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(host,/nativeExplicitNavigationFallback\(row,r.locale,navigationContext\)/)
 assert.match(host,/reuseNativeNavigationAcknowledgement\(action,navigation,r.semanticNavigationAck\)/)
 const portrait=host.slice(host.indexOf('<CoachCallPortrait'),host.indexOf('</CoachCallPortrait>'))
 const hintPanel=portrait.match(/<section\b(?=[^>]*\bdata-coach-first-screen-suggestions\b)[^>]*>/)?.[0]
 assert.ok(hintPanel,'the hint panel is inside the first-screen portrait')
 assert.match(hintPanel,/data-native-resume-choice=\{firstScreenHint==='choice'\?true:undefined\}/)
 assert.match(portrait,/data-express-resume-continue/)
 assert.match(portrait,/data-express-resume-restart/)
 assert.equal(host.match(/data-native-resume-choice/g)?.length,1)
 assert.doesNotMatch(host.slice(host.indexOf('<section ref={chatScreenRef}')),/data-native-resume-choice/)
 assert.match(host,/data-native-entry-awaiting-choice/)
 const protocol=readFileSync(new URL('../components/native-rehearsal-protocol.jsx',import.meta.url),'utf8')
 assert.match(host,/previousProtocol=\{previousPreview\} awaitingChoice=\{Boolean\(choice\)\}/)
 assert.match(protocol,/data-native-recovery-protocol-preview/)
 assert.match(protocol,/preview\.fields\.map[^\n]+<ProtocolFieldChecks[^\n]+persisted=\{Boolean\(row\)\}/)
 assert.match(protocol,/data-native-protocol-tab-panel="previous"/)
 assert.match(protocol,/data-native-protocol-tab-panel="final"/)
 assert.match(protocol,/awaitingChoice\?<p role="status">\{t.waiting\}<\/p>:children/)
 assert.match(host,/recoveryChoice:null,protocolOpen:true/)
})


test('direct Phase 0 plays first native PCM before final ASR without authorizing navigation',()=>{
 const gate=new NativeCoachInputGate();gate.userSpeech=true
 const select=()=>{throw Error('direct playback must not authorize or classify a choice')}
 const stream={streamDirect:true}
 const first=gate.filterNavigationReply({interimInputTranscription:{text:'начнём'}},['pcm1'],0,select,stream)
 assert.deepEqual(first.audio,['pcm1']);assert.equal(first.delivered,true)
 const next=gate.filterNavigationReply({inputTranscription:{text:'начнём заново',finished:true}},['pcm2'],5,select,stream)
 assert.deepEqual(next.audio,['pcm2'])
 const end=gate.filterNavigationReply({turnComplete:true},[],10,select,stream)
 assert.equal(end.delivered,true)
 const rejected=new NativeCoachInputGate();rejected.userSpeech=true
 rejected.filterNavigationReply({interimInputTranscription:{text:'maybe'}},['pcm'],0,select,stream)
 const denied=rejected.filterNavigationReply({inputRejected:true},['late'],10,select,stream)
 assert.deepEqual(denied.audio,[]);assert.equal(denied.delivered,false);assert.equal(denied.played,true);assert.equal(denied.rejected,true)
 assert.deepEqual(new NativeCoachInputGate().filterNavigationReply({},['unsolicited'],0,select,stream).audio,[])
 const legacy=new NativeCoachInputGate();legacy.userSpeech=true
 assert.deepEqual(legacy.filterNavigationReply({interimInputTranscription:{text:'continue'}},['pcm'],0,()=>null).audio,[])
})
test('legacy exact caption matching is diagnostic, not the navigation playback gate',()=>{
 for(const locale of ['ru','en'])for(const action of ['continue','restart']){
  const phrase=directResumeAcknowledgementText(locale,action)
  assert.equal(directResumeAcknowledgementMatches({role:'coach',text:phrase},locale,action),true)
  assert.equal(directResumeAcknowledgementMatches({role:'coach',text:phrase+'?'},locale,action),false)
  assert.equal(directResumeAcknowledgementMatches({role:'client',text:phrase},locale,action),false)
  assert.equal(directResumeAcknowledgementMatches({role:'coach',text:directResumeAcknowledgementText(locale,action==='continue'?'restart':'continue')},locale,action),false)
  assert.match(resumeLiveNavigationCue(locale,'merlin',true,false,null,null,null).clientContent.turns[0].parts[0].text,/immediately in this same native audio reply/)
 }
 assert.match(resumeChoiceInstruction(),/speak a short natural acknowledgement immediately/)
})

test('Phase 0 common choices bypass blocking tool and reuse the already spoken acknowledgement',()=>{
 for(const [locale,phrase,action] of [['ru','Давай заново.','restart'],['ru','Давайте продолжим.','continue'],['en','Start over.','restart'],['en','Continue please.','continue']]){
  const accepted=nativeExplicitNavigationFallback(row(phrase),locale,ctx)
  const coach={role:'coach',text:directResumeAcknowledgementText(locale,action)}
  assert.equal(accepted,action)
  assert.equal(nativeNavigationAckMatches(accepted,coach,locale),true)
  assert.equal(nativeNavigationAckMatches(null,coach,locale),false)
  assert.equal(nativeNavigationAckMatches(accepted,{...coach,rejected:true},locale),false)
  assert.equal(nativeNavigationAckMatches(accepted,{role:'client',text:coach.text},locale),false)
  assert.equal(nativeNavigationAckMatches(accepted,{...coach,text:directResumeAcknowledgementText(locale,action==='restart'?'continue':'restart')},locale),false)
  assert.equal(nativeNavigationAckMatches(accepted,{role:'coach',text:'A natural acknowledgement.'},locale,{semanticCandidate:true}),true)
  const prompt=nativeDirectNavigationFastCue(locale,true)
  assert.match(prompt,/without calling any tool/)
  assert.ok(prompt.includes(JSON.stringify(coach.text)))
  assert.match(nativeDirectNavigationFastCue(locale,false),/Continue is unavailable/)
  assert.ok(!nativeDirectNavigationFastCue(locale,false).includes(JSON.stringify(directResumeAcknowledgementText(locale,'continue'))))
 }
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(host,/if\(!r.semanticNavigationAck\)\{r.semanticNavigationAck=createResumeAcknowledgement\(\{startOnComplete:true\}\);r.recoveryAck=r.semanticNavigationAck\}/)
 assert.doesNotMatch(host,/if\(!semantic\|\|r.semanticNavigation\)\{\s*if\(!r.semanticNavigationAck\)/)
 assert.match(host,/reuseNativeNavigationAcknowledgement\(action,navigation,r.semanticNavigationAck\)/)
 assert.match(host,/acknowledgement.complete\(r.player.playing\)\s*void r.resolveRecovery\(action,'voice',acknowledgement\)/)
})

test('Merlin restart: reuse the delivered natural native turn, not a second generation',async()=>{
 for(const [locale,phrase,reply,action] of [
  ['ru','Давай заново.','Хорошо, давайте начнём заново. Рад, что наши пути сегодня встретились.','restart'],
  ['ru','Продолжим.','Конечно, продолжим с того места, где остановились.','continue'],
  ['en','Start over.','Absolutely, a fresh start.','restart'],
  ['en','Continue please.','Sure, let us pick up there.','continue']
 ]){
  const gate=new NativeCoachInputGate();gate.userSpeech=true
  const choose=()=>null
  const first=gate.filterNavigationReply({inputTranscription:{text:phrase,finished:true},outputTranscription:{text:reply}},['pcm'],0,choose,{streamDirect:true})
  const end=gate.filterNavigationReply({turnComplete:true},[],10,choose,{streamDirect:true})
  const explicit=nativeExplicitNavigationFallback(row(phrase),locale,ctx)
  assert.equal(explicit,action)
  assert.equal(first.delivered,true)
  assert.equal(end.delivered,true)
  assert.equal(directResumeAcknowledgementMatches({role:'coach',text:reply},locale,action),false)
  let timerCount=0
  const ack=createResumeAcknowledgement({startOnComplete:true,schedule:()=>{timerCount++;return 1},cancel:()=>{}})
  ack.noteAudio()
  assert.equal(timerCount,0)
  assert.equal(reuseNativeNavigationAcknowledgement(explicit,end,ack),true)
  ack.complete(true)
  assert.equal(timerCount,1)
  ack.playbackEnd()
  assert.equal(await ack.promise,true)
  for(const bad of [{delivered:false},{delivered:true,rejected:true}])assert.equal(reuseNativeNavigationAcknowledgement(explicit,bad,ack),false)
  assert.equal(reuseNativeNavigationAcknowledgement(null,end,ack),false)
  assert.equal(reuseNativeNavigationAcknowledgement(explicit,end,null),false)
 }
})
test('verified restart enters the registered scenario without a second confirmation',()=>{
 const text=geminiLiveStartMessage({restartConfirmed:true}).clientContent.turns[0].parts[0].text
 assert.match(text,/NAVIGATION_RESTART_CONFIRMED=1/)
 assert.match(text,/Do not acknowledge the restart again/)
 assert.match(text,/first required step/)
 assert.match(text,/registered invitation directly/)
 assert.match(text,/navigation is not consent/)
 assert.doesNotMatch(geminiLiveStartMessage().clientContent.turns[0].parts[0].text,/NAVIGATION_RESTART_CONFIRMED/)
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(host,/geminiLiveStartMessage\(\{restartConfirmed:r\.entryData\?\.action==='restart'&&r\.recoveryAcknowledged===true\}\)/)
 assert.doesNotMatch(host,/directResumeAcknowledgementMatches/)
 assert.match(host,/createResumeAcknowledgement\(\{startOnComplete:true\}\)/)
})

test('Phase 0 inactivity bound starts only after voiced PCM, follows real speech and audio, and resets at turn/transport boundaries',()=>{
 const gate=new NativeCoachInputGate()
 assert.equal(gate.phaseZeroReplyStalled(100000),false)
 gate.notePhaseZeroProgress(100)
 assert.equal(gate.phaseZeroReplyStalled(100000),false)
 gate.noteSentFrame(.02,24)
 gate.notePhaseZeroProgress(100)
 assert.equal(gate.phaseZeroReplyStalled(100000),false)
 gate.noteSentFrame(.02,24)
 gate.notePhaseZeroProgress(120)
 assert.equal(gate.phaseZeroReplyStalled(8119),false)
 assert.equal(gate.phaseZeroReplyStalled(8120),true)
 gate.notePhaseZeroProgress(7000)
 assert.equal(gate.phaseZeroReplyStalled(14999),false)
 assert.equal(gate.phaseZeroReplyStalled(15000),true)
 gate.notePhaseZeroProgress(6000) // older timestamp cannot move the deadline backward
 assert.equal(gate.phaseZeroReplyStalled(14999),false)
 gate.notePhaseZeroProgress(NaN)
 assert.equal(gate.phaseZeroReplyStalled(15000),true)
 gate.playbackStart()
 assert.equal(gate.phaseZeroReplyStalled(30000),false)
 gate.playbackEnd(30000)
 gate.notePhaseZeroProgress(30000)
 assert.equal(gate.phaseZeroReplyStalled(37999),false)
 assert.equal(gate.phaseZeroReplyStalled(38000),true)
 gate.pendingInputCompletion=38001
 assert.equal(gate.phaseZeroReplyStalled(38000),false)
 gate.pendingInputCompletion=null
 gate.finishCoachTurn()
 assert.equal(gate.phaseZeroReplyStalled(100000),false)
 gate.noteSentFrame(.02,48);gate.notePhaseZeroProgress(100001)
 assert.equal(gate.phaseZeroReplyStalled(108001),true)
 gate.resetTransport(108001)
 assert.equal(gate.phaseZeroReplyStalled(200000),false)
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(host,/r\.pendingRecovery&&r\.ready&&!r\.parked&&!r\.resolvingRecovery&&r\.socket\?\.readyState===1&&!r\.player\?\.playing&&r\.inputGate\.phaseZeroReplyStalled/)
 assert.match(host,/!r\.inputGate\.navigationAudioSent&&!r\.phaseZeroStallRecovered&&canResumeNativePractice\(r\)/)
 const stall=host.slice(host.indexOf('if(r.pendingRecovery&&r.ready&&!r.parked&&!r.resolvingRecovery&&r.socket?.readyState===1&&!r.player?.playing&&r.inputGate.phaseZeroReplyStalled'),host.indexOf('const pendingAccent=r.pendingBackgroundAccent',host.indexOf('if(r.pendingRecovery&&r.ready&&!r.parked&&!r.resolvingRecovery&&r.socket?.readyState===1&&!r.player?.playing&&r.inputGate.phaseZeroReplyStalled')))
 assert.match(stall,/r\.phaseZeroStallRecovered=true[\s\S]*?reconnect\(r\);return/)
 assert.match(stall,/r\.phaseZeroStallNotified=true/)
 assert.doesNotMatch(stall,/interruptTransport|checkpointCurrent===true/)
 assert.match(host,/stalledChoice\(r\.locale,[\s\S]*?r\.recoveryAction=choice\.action;r\.recoverySource='voice'[\s\S]*?clearSemanticNavigation\(r\)/)
 assert.match(host,/if\(!r\.phaseZeroAckRecovered&&canResumeNativePractice\(r\)\)\{r\.phaseZeroAckRecovered=true;reconnect\(r\);return\}/)
 assert.match(host,/r\.pendingRecovery&&frame\.level>=r\.inputGate\.speechThreshold\)r\.inputGate\.notePhaseZeroProgress/)
 const navigationAudio=/if\(!r\.player\.append\(data\)\)throw Error\(\)\s*if\(!r\.outputMuted\)\{\s*r\.inputGate\.notePhaseZeroProgress\(performance\.now\(\)\)\s*r\.inputGate\.noteReplyProgress\(performance\.now\(\)\)\s*\}/
 const progressOnAudibleAppend=host.match(navigationAudio)?.[0]
 assert.ok(progressOnAudibleAppend)
 const exercise=new Function('r','data','performance',progressOnAudibleAppend)
 for(const [outputMuted,appended] of [[false,true],[true,true],[false,false]]){
  const progress=[],slice='synthetic audio',r={outputMuted,player:{append:data=>{assert.equal(data,slice);return appended}},inputGate:{notePhaseZeroProgress:time=>progress.push(['phase',time]),noteReplyProgress:time=>progress.push(['reply',time])}}
  if(!appended)assert.throws(()=>exercise(r,slice,{now:()=>42}))
  else exercise(r,slice,{now:()=>42})
  assert.deepEqual(progress,appended&&!outputMuted?[['phase',42],['reply',42]]:[])
 }
 assert.match(host,/if\(r\.pendingRecovery\)r\.inputGate\.notePhaseZeroProgress\(performance\.now\(\)\);r\.recoveryAck\?\.playbackEnd/)
 assert.match(host,/r\.resumeClarificationSent=false;r\.phaseZeroStallRecovered=false;clearSemanticNavigation\(r\)/)
})

test('one Phase 0 invitation and one verified acknowledgement, never replayed',async()=>{
 const {createNativePhaseZeroSpeechGate}=await import('../lib/coaching/native-phase-zero-speech.mjs')
 const {resumeChoiceText,chooseResume}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 for(const locale of ['ru','en'])for(const coach of ['mira','harry','sofia','alex','merlin','genie','max','caesar']){
  const invitation=resumeChoiceText(locale,coach,true,false,null)
  const phrase=locale==='ru'?'Новая сессия':'New session'
  const ack=directResumeAcknowledgementText(locale,'restart')
  const gate=createNativePhaseZeroSpeechGate()
  const send=(content,audio,opts={})=>gate.filter({content,audio},{locale,invitation,select:row=>chooseResume(row.text,locale,{humanSpeech:true}),now:1,...opts})
  assert.deepEqual(send({outputTranscription:{text:invitation}},['first']).audio,[])
  assert.deepEqual(send({turnComplete:true},['last']).audio,['first','last'])
  assert.deepEqual(send({turnComplete:true,outputTranscription:{text:invitation}},['repeat']).audio,[])
  const bad=send({turnComplete:true,inputTranscription:{text:phrase,finished:true},outputTranscription:{text:ack+' '+invitation}},['bad'],{mode:'reply'})
  assert.equal(bad.action,'restart');assert.deepEqual(bad.audio,[])
  assert.equal(bad.content.outputTranscription,undefined)
  assert.deepEqual(send({turnComplete:true,outputTranscription:{text:ack}},['ack'],{mode:'ack',expectedAction:'restart'}).audio,['ack'])
  assert.deepEqual(send({turnComplete:true,outputTranscription:{text:ack}},['replay'],{mode:'ack',expectedAction:'restart'}).audio,[])
  const fresh=createNativePhaseZeroSpeechGate()
  const f=(content,audio,opts={})=>fresh.filter({content,audio},{locale,invitation,select:row=>chooseResume(row.text,locale,{humanSpeech:true}),now:1,...opts})
  assert.deepEqual(f({turnComplete:true,outputTranscription:{text:invitation+' '+invitation}},['duplicate']).audio,[])
  assert.deepEqual(f({turnComplete:true,outputTranscription:{text:invitation}},['retry']).audio,[])
  const ambiguous=f({turnComplete:true,inputTranscription:{text:locale==='ru'?'Не знаю':'Not sure',finished:true},outputTranscription:{text:ack}},['false-ack'],{mode:'reply'})
  assert.equal(ambiguous.action,null);assert.deepEqual(ambiguous.audio,[])
  const valid=f({turnComplete:true,inputTranscription:{text:phrase,finished:true},outputTranscription:{text:ack}},['native-ack'],{mode:'reply'})
  assert.equal(valid.action,'restart');assert.deepEqual(valid.audio,['native-ack'])
 }
 const interrupted=createNativePhaseZeroSpeechGate()
 interrupted.filter({content:{outputTranscription:{text:'partial'}},audio:['old']},{now:1})
 interrupted.retireInvitation()
 assert.deepEqual(interrupted.filter({content:{turnComplete:true,outputTranscription:{text:'partial'}},audio:['late']},{invitation:'partial',now:2}).audio,[])
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(host,/recoveryQuestion\(r,true\)|resumeNavigationReplyCue\(r\./)
 assert.match(host,/r\.phaseZeroSpeech\.filter/)
 assert.match(host,/const action=verified\.action/)
})


test('short Phase 0 invitation names both routes, with an unambiguous single-option continuation question',async()=>{
 const {resumeChoiceText,resumeContinueQuestion,chooseResume}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 for(const locale of ['ru','en']){
  const invite=resumeChoiceText(locale,'merlin',true,false,null)
  const restart=locale==='ru'?'новая сессия':'new session'
  assert.ok(invite.toLowerCase().includes(restart))
  assert.ok(invite.split(/\s+/u).length<=16)
  assert.equal(resumeContinueQuestion(invite,locale),true)
  assert.equal(chooseResume(restart,locale,{humanSpeech:true,allowContinue:true}),'restart')
  assert.ok(nativeDirectNavigationFastCue(locale,true).includes(restart))
  assert.ok(directResumeAcknowledgementText(locale,'restart').split(/\s+/u).length<=4)
  assert.ok(directResumeAcknowledgementText(locale,'continue').split(/\s+/u).length<=4)
 }
})

test('stalled Phase 0 retains only explicit final microphone navigation, not draft or tool guesses',async()=>{
 const {createNativePhaseZeroSpeechGate}=await import('../lib/coaching/native-phase-zero-speech.mjs')
 for(const [locale,phrase,action] of [['ru','Начать заново.','restart'],['ru','Давайте продолжим.','continue'],['en','Start over.','restart'],['en','Continue.','continue']]){
  const gate=createNativePhaseZeroSpeechGate()
  const opts={mode:'reply',locale,now:1}
  gate.filter({content:{inputTranscription:{text:phrase,finished:false}},audio:[]},opts)
  assert.equal(gate.stalledChoice(locale,{humanSpeech:true,allowContinue:true}),null)
  gate.filter({content:{inputTranscription:{finished:true}},audio:[]},opts)
  assert.equal(gate.stalledChoice(locale,{humanSpeech:false,allowContinue:true}),null)
  assert.deepEqual(gate.stalledChoice(locale,{humanSpeech:true,allowContinue:true}),{action,text:phrase})
  assert.equal(gate.stalledChoice(locale,{humanSpeech:true,allowContinue:false})?.action??null,action==='continue'?null:'restart')
  gate.retireInvitation()
  assert.equal(gate.stalledChoice(locale,{humanSpeech:true,allowContinue:true}),null)
 }
 for(const content of [{inputTranscription:{text:'Да',finished:true}},{inputTranscription:{text:'Начать заново? ',finished:true}},{interimInputTranscription:{text:'Начать заново'}},{inputTranscription:{text:'Начать заново'}}]){
  const gate=createNativePhaseZeroSpeechGate()
  gate.filter({content,audio:[]},{mode:'reply',locale:'ru',now:1})
  assert.equal(gate.stalledChoice('ru',{humanSpeech:true,allowContinue:true}),null)
 }
 const gate=createNativePhaseZeroSpeechGate()
 gate.filter({content:{inputTranscription:{text:'Начать заново',finished:true}},audio:[]},{mode:'reply',locale:'ru',blocked:true,now:1})
 assert.equal(gate.stalledChoice('ru',{humanSpeech:true,allowContinue:true}),null)
})

test('verified generation is audible early, never an early action, including late human ASR and manual selection',async()=>{
 const {createNativePhaseZeroSpeechGate}=await import('../lib/coaching/native-phase-zero-speech.mjs')
 const {chooseResume}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 for(const locale of ['ru','en']){
  const opts={mode:'reply',locale,select:v=>chooseResume(v.text,locale,{humanSpeech:true})}
  const ack=directResumeAcknowledgementText(locale,'restart')
  const text=locale==='ru'?'Начать заново':'Start over'
  const interim={inputTranscription:{text,finished:false}}
  const final={inputTranscription:{text,finished:true}}
  const start=()=>{const gate=createNativePhaseZeroSpeechGate();return (content,audio=[],extra={})=>gate.filter({content,audio},{...opts,...extra})}
  const f=start()
  assert.deepEqual(f({...interim,outputTranscription:{text:ack},generationComplete:true},['pcm']).audio,[])
  const early=f(final)
  assert.equal(early.action,null);assert.deepEqual(early.audio,['pcm'])
  assert.equal(f({},[]).delivered,true)
  const end=f({turnComplete:true})
  assert.equal(end.action,'restart');assert.deepEqual(end.audio,[]);assert.equal(end.delivered,true)
  const implicit=start()
  const heard=implicit({inputTranscription:{text},outputTranscription:{text:ack},generationComplete:true},['direct'])
  assert.deepEqual(heard.audio,['direct']);assert.equal(heard.action,null)
  assert.equal(implicit({turnComplete:true}).action,'restart')
  const provisional=start()
  assert.deepEqual(provisional({interimInputTranscription:{text},outputTranscription:{text:ack},generationComplete:true},['unsafe']).audio,[])
  assert.equal(provisional({turnComplete:true}).action,null)
  const manual=start(),options={mode:'ack',expectedAction:'restart'}
  assert.deepEqual(manual({outputTranscription:{text:ack},generationComplete:true},['manual'],options).audio,['manual'])
  assert.deepEqual(manual({turnComplete:true},[],options).audio,[])
  assert.deepEqual(manual({outputTranscription:{text:ack},turnComplete:true},['duplicate'],options).audio,[])
  const reject=start()
  assert.deepEqual(reject({...final,outputTranscription:{text:ack},generationComplete:true},['voice']).audio,['voice'])
  const cancelled=reject({inputRejected:true,turnComplete:true})
  assert.equal(cancelled.delivered,false);assert.equal(cancelled.cancelled,true);assert.equal(cancelled.action,null)
  const duplicate=start()
  duplicate({...final,outputTranscription:{text:ack}},['one'])
  assert.deepEqual(duplicate({outputTranscription:{text:ack+' '+ack},generationComplete:true},['two']).audio,[])
  const question=start()
  const q=locale==='ru'?'Где мы остановились?':'Where did we stop?'
  const answer=locale==='ru'?'Мы на первом этапе.':'We are at the first stage.'
  const response=question({inputTranscription:{text:q,finished:true},outputTranscription:{text:answer},generationComplete:true},['answer'])
  assert.deepEqual(response.audio,['answer']);assert.equal(response.action,null)
  assert.equal(question({turnComplete:true}).action,null)
 }
})

test('a retired generation cannot swallow the next acknowledgement and punctuation cannot replay it',async()=>{
 const {NativeBargeFence}=await import('../lib/coaching/native-duplex-capture.mjs')
 const {createNativePhaseZeroSpeechGate}=await import('../lib/coaching/native-phase-zero-speech.mjs')
 const gate=createNativePhaseZeroSpeechGate(),fence=new NativeBargeFence()
 const send=(content,audio=[])=>gate.filter({content:fence.filter(content,{...content,audio,output:content.outputTranscription?.text}),audio},{mode:'reply',locale:'ru',select:row=>nativeExplicitNavigationFallback(row,'ru',ctx)})
 fence.interrupt(true)
 assert.deepEqual(fence.filter({generationComplete:true},{audio:[]}),{})
 send({interrupted:true})
 send({generationComplete:true})
 send({inputTranscription:{text:'Начать заново',finished:true}})
 send({outputTranscription:{text:'Хорошо, начнём заново'}},['ack'])
 assert.deepEqual(send({generationComplete:true}).audio,['ack'])
 const done=send({turnComplete:true,outputTranscription:{text:'.'}})
 assert.equal(done.delivered,true);assert.equal(done.cancelled,false)
 assert.deepEqual(done.audio,[]);assert.equal(done.action,'restart')
})

test('worklet warmup is local, bounded with fallback and safe on rejection',async()=>{
 const {primeCoachCapture}=await import('../lib/coaching/coach-capture-worklet.mjs')
 const old=globalThis.window
 try{
  globalThis.window={AudioWorkletNode:class{}}
  for(const mode of ['ready','error','stalled']){
   const calls=[]
   const ready=primeCoachCapture({audioWorklet:{addModule:path=>{
    calls.push(path)
    if(mode==='error')return Promise.reject(Error('worklet unavailable'))
    if(mode==='stalled')return new Promise(()=>{})
    return Promise.resolve()
   }},createScriptProcessor:()=>assert.fail('no audio graph during preload')},{timeoutMs:5})
   assert.deepEqual(calls,['/audio/my-coach-gemini-live-worklet.js'])
   assert.equal(await ready,mode==='ready')
  }
 }finally{if(old===undefined)delete globalThis.window;else globalThis.window=old}
})


test('voice-first Phase 0 accepts natural and explicit bilingual navigation without a screen click',async()=>{
 const {chooseResume,resumeChoiceText}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 const {filterGeminiSessionInput}=await import('../lib/coaching/gemini-live-transport.mjs')
 const {createNativePhaseZeroSpeechGate}=await import('../lib/coaching/native-phase-zero-speech.mjs')
 const cases=[["ru","Давай продолжим нашу сессию","continue"],["ru","Давай продолжим с того момента, где остановились","continue"],["ru","Начать с нуля","restart"],["ru","Давайте начнём с чистого листа","restart"],["ru","Нет, лучше начнём с самого начала","restart"],["ru","Давай начнём новую","restart"],["en","Let’s pick up where we left off","continue"],["en","I’d rather start from scratch","restart"],["en","Please carry on","continue"],["en","Let’s start fresh","restart"],["en","Давай начнем заново","restart"],["ru","Let’s continue our conversation","continue"]]
 for(const [locale,phrase,action] of cases){
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,allowBilingual:true}),action,phrase)
  assert.equal(chooseResume(phrase,locale,{humanSpeech:false,allowBilingual:true}),null,phrase)
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,rejected:true,allowBilingual:true}),null,phrase)
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,allowContinue:false,allowBilingual:true}),action==='continue'?null:action,phrase)
 }
 for(const [locale,phrase] of [["ru","Давай продолжим или начнем заново"],["ru","Не хочу начинать заново"],["ru","Давай начнем с нуля?"],["ru","Я не уверен, что хочу начать заново"],["en","Do you want to start over?"],["en","I don't want to start from scratch"],["en","continue or start from scratch"],["en","Да"],["ru","Yes"],["en","«Начать с нуля»"]])assert.equal(chooseResume(phrase,locale,{humanSpeech:true,allowBilingual:true}),null,phrase)
 assert.equal(chooseResume('Ну давайте лучше начнём сначала','en',{humanSpeech:true}),null)
 assert.equal(chooseResume('Start over','ru',{humanSpeech:true}),null)
 assert.equal(chooseResume('Ну давайте лучше начнём сначала','en',{humanSpeech:true,allowBilingual:true}),'restart')
 assert.equal(chooseResume('Yes','ru',{humanSpeech:true,allowBilingual:true,continueOffered:true}),null)
 const bilingual={inputTranscription:{text:'Давайте начнём с нуля',finished:true,languageCode:'ru-RU'}}
 assert.equal(filterGeminiSessionInput(bilingual,'en',{markRejected:true}).inputRejected,true)
 assert.deepEqual(filterGeminiSessionInput(bilingual,'en',{markRejected:true,allowNavigationChoice:true}),bilingual)
 assert.equal(filterGeminiSessionInput({inputTranscription:{text:'Сегодня прекрасный день',finished:true}},'en',{markRejected:true,allowNavigationChoice:true}).inputRejected,true)
 for(const [locale,phrase,action,ack] of [['en','Давай начнем заново','restart','Sure, let’s start fresh.'],['ru','Давай продолжим нашу сессию','continue','Конечно, тогда продолжим нашу беседу.']]){
  const gate=createNativePhaseZeroSpeechGate(),opts={mode:'reply',locale,select:row=>chooseResume(row.text,locale,{humanSpeech:true,allowBilingual:true})}
  const early=gate.filter({content:{inputTranscription:{text:phrase,finished:true},outputTranscription:{text:ack},generationComplete:true},audio:['pcm']},opts)
  assert.deepEqual(early.audio,['pcm']);assert.equal(early.action,null)
  const final=gate.filter({content:{turnComplete:true},audio:[]},opts)
  assert.equal(final.action,action);assert.equal(final.delivered,true);assert.deepEqual(final.audio,[])
 }
 assert.doesNotMatch(resumeChoiceText('en','max',true,true),/screen/i)
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(host,/You can choose to continue or start a new session on screen/)
 assert.match(host,/allowNavigationChoice:Boolean\(r.pendingRecovery&&r.inputGate.userSpeech/)
})

test('local Phase 0 understands an explicit new-session choice without guessing a decision',async()=>{
 const {coachRecoveryCommand}=await import('../lib/coaching/coach-private-greeting.mjs')
 for(const [locale,restart,proceed] of [['ru','Новая сессия','Продолжить'],['en','New session','Continue'],['es','Nueva sesión','Continuar']]){
  assert.equal(coachRecoveryCommand(restart,locale,['restart','continue']),'restart')
  assert.equal(coachRecoveryCommand(proceed,locale,['restart','continue']),'continue')
  assert.equal(coachRecoveryCommand(restart,locale,['continue']),null)
  assert.equal(coachRecoveryCommand(restart+'?',locale,['restart','continue']),null)
  assert.equal(coachRecoveryCommand(restart+' '+proceed,locale,['restart','continue']),null)
 }
 const shared=readFileSync(new URL('../components/coach-recovery-actions.jsx',import.meta.url),'utf8')
 assert.match(shared,/data-coach-first-screen-suggestions data-coach-recovery-hints[\s\S]*?\{choiceButtons\}\{voiceChoice\}/)
 assert.match(shared,/\{!compact&&voiceChoice\}/)
})


test('Phase 0 prefers actual voice with an optional manual disclosure and truthful unavailable states',async()=>{
 const {nativeResumeChoicePresentation}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 for(const phase of ['connecting','listening','speaking','thinking','reconnecting']){
  assert.deepEqual(nativeResumeChoicePresentation({phase,micReady:true}),{hint:'voice',manualOpen:false})
  assert.deepEqual(nativeResumeChoicePresentation({phase}),{hint:'waiting',manualOpen:false})
 }
 for(const [input,hint] of [[{requiresEditionChoice:true,phase:'listening',micReady:true},'edition'],[{phase:'idle'},'manual'],[{phase:'error'},'manual'],[{phase:'paused'},'paused'],[{phase:'listening',micMuted:true},'muted'],[{phase:'listening',outputMuted:true},'muted'],[{phase:'listening',stalled:true,micReady:true},'stalled']])assert.deepEqual(nativeResumeChoicePresentation(input),{hint,manualOpen:true})
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(host,/nativeResumeChoicePresentation\(\{requiresEditionChoice:choice.requiresEditionChoice,phase,micReady,micMuted,outputMuted,stalled:active.current\?\.phaseZeroStallNotified===true\}\)/)
 assert.match(host,/<details[^>]+data-native-manual-resume-choice open=\{recoveryPresentation.manualOpen\}>[\s\S]*?<summary>\{hintCopy.options\}<\/summary>[\s\S]*?data-express-resume-continue disabled=\{choice.remaining===0\|\|ongoing&&!micReady\}[\s\S]*?chooseRecoveryManually\(e,'continue'\)[\s\S]*?data-express-resume-restart disabled=\{ongoing&&!micReady\}[\s\S]*?chooseRecoveryManually\(e,'restart'\)/)
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.match(css,/\.phaseZeroManualChoice summary\{min-height:44px/)
 assert.match(css,/\.nativeRehearsal \.phaseZeroManualChoice button\{[\s\S]*?min-height:44px/)
})


// Keep S00 metadata bounded to a verified prior checkpoint, not private content.
test("S00 rejects malformed prior navigation evidence in both native cue paths",()=>{
 const recovery={kind:'resume',entry:{id:'private-note',revision:4,text:'PRIVATE_HISTORY'},cursor:'practice_feedback',remaining:95};
 const preview={id:'private-note',revision:4,fields:[{id:'one'},{id:'two'}],rows:[{fieldId:'one',status:'candidate',value:'PRIVATE_ANSWER',label:'PRIVATE_LABEL'}]};
 const expected={checkpoint:'practice_feedback',savedAnswerCount:1,total:2};
 const cases=[
  ['valid counts',()=>[recovery,preview,expected]],
  ['valid zero counts',()=>[recovery,{...preview,rows:[]},{...expected,savedAnswerCount:0}]],
  ['zero revision allowed',()=>[{...recovery,entry:{...recovery.entry,revision:0}},{...preview,revision:0},expected]],
  ['foreign revision',()=>[recovery,{...preview,revision:3},null]],
  ['private cursor',()=>[{...recovery,cursor:'PRIVATE_CURSOR'},preview,null]],
  ['duplicate rows',()=>[recovery,{...preview,rows:[preview.rows[0],preview.rows[0]]},null]],
  ['duplicate field identity',()=>[recovery,{...preview,fields:[{id:'one'},{id:'one'}]},null]],
  ['missing field identity',()=>[recovery,{...preview,fields:[{id:'one'},{}]},null]],
  ['null field',()=>[recovery,{...preview,fields:[{id:'one'},null]},null]],
  ['field id number',()=>[recovery,{...preview,fields:[{id:'one'},{id:2}]},null]],
  ['blank field',()=>[recovery,{...preview,fields:[{id:'one'},{id:'  '}]},null]],
  ['whitespace field',()=>[recovery,{...preview,fields:[{id:'one'},{id:' two '}]},null]],
  ['control in field',()=>[recovery,{...preview,fields:[{id:'one'},{id:'tw'+String.fromCharCode(10)+'o'}]},null]],
  ['oversized field',()=>[recovery,{...preview,fields:[{id:'one'},{id:'x'.repeat(129)}]},null]],
  ['absent revisions',()=>[{...recovery,entry:{id:'private-note'}},{...preview,revision:undefined},null]],
  ['negative revisions',()=>[{...recovery,entry:{id:'private-note',revision:-1}},{...preview,revision:-1},null]],
  ['fractional revisions',()=>[{...recovery,entry:{id:'private-note',revision:4.5}},{...preview,revision:4.5},null]],
  ['non-string id',()=>[{...recovery,entry:{id:7,revision:4}},{...preview,id:7},null]],
  ['foreign row ID',()=>[recovery,{...preview,rows:[{fieldId:'foreign',status:'candidate'}]},null]],
  ['untrusted status',()=>[recovery,{...preview,rows:[{fieldId:'one',status:'invented'}]},null]]
 ];
 
 for(const [name,args] of cases){
  const [recovery,preview,expected]=args()
  assert.deepEqual(resumeNavigationContext(recovery,preview),expected,name)
  for(const locale of ['ru','en'])for(const [cue,coach] of [[resumeLiveNavigationCue,'mira'],[nativeSemanticNavigationCue,'caesar']]){
   const text=cue(locale,coach,true,false,null,recovery,preview).clientContent.turns[0].parts[0].text
   assert.doesNotMatch(text,/PRIVATE_|private-note|revision/,name)
   if(expected)assert.match(text,/"savedAnswerCount":/,name)
   else assert.doesNotMatch(text,/"savedAnswerCount":|"checkpoint":|"total":/,name)
  }
 }
})
