import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {TAROT_CARDS,TAROT_DECKS,tarotSelection,tarotPickerMessage,readTarotDiscussion,readTarotCheckpointAnswer} from '../lib/coaching/coach-tarot-catalog.mjs'
import {authoredStandardScenarioTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {coachCourseProtocolSchema} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {captureTarotLivePrompt,currentTarotLivePrompt,tarotLiveRelayCanSend} from '../lib/coaching/coach-tarot-live-picker.mjs'
const scenario='module_tarot_session_v1'
const template=authoredStandardScenarioTemplates().find(x=>x.template.sessionId===scenario).template
const field=locale=>coachCourseProtocolSchema(scenario,locale,{scenarioVersion:thematicScenarioVersion(scenario),template}).checkpoints.find(row=>row.id===scenario+'_cards')
function fixture(locale='ru'){
 const scope={owner:'test-account',protocol:'test-protocol',coach:'mira',locale,course:scenario}
 const turn={role:'assistant',mode:'ai',coachId:scope.coach,locale,content:field(locale).question,inference:{provider:'gemini_live_free'}}
 return {scope,turn,prompt:captureTarotLivePrompt(turn,field(locale),scope)}
}
const dialogue=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
const picker=readFileSync(new URL('../components/coach-tarot-picker.jsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../components/coach-tarot-picker.module.css',import.meta.url),'utf8')
const anchor=dialogue.slice(dialogue.indexOf('  const nativeTarotPresentation='),dialogue.indexOf('  const insertTarotDraft='))
assert.ok(anchor.includes('const tarotCanInsert'))
function state(overrides={}){
 const scope={
  tarotInteraction:{fieldId:'module_tarot_session_v1_cards'},standardLiveTranscriptReview:true,
  voiceState:{phase:'listening'},speechRef:{current:{isConnected:()=>true}},protocolOwnerReady:true,
  protocolOwnerRef:{current:'owner'},greetingAccepted:true,openingProgress:{completed:false,declined:false},
  selectedCourseId:'module_tarot_session_v1',INTRODUCTORY_COACH_SESSION_ID:'intro',
  courseUnavailable:false,acquaintanceEntry:false,privateTextOnly:true,standardModuleVoiceAdmitted:true,
  geminiLiveConsent:true,liveVoiceReady:true,liveVoiceSelected:true,resumePending:false,entryRecoveryVisible:false,paused:false,
  voicePaused:false,protocolOpen:false,protocolSaved:false,protocolSaving:false,earlyExit:false,
  ratingOpen:false,courseGateRequired:false,courseGate:null,courseGateBusy:false,courseGateAttemptRef:{current:null},
  freshPrivateProfile:false,freshProfileAwaiting:false,profileV3Active:false,profileV3Busy:false,profileV3Fault:false,
  nameCorrectionRef:{current:null},writtenChatEntry:false,writtenChannelReady:false,busy:false,authRequired:false,draft:'',
  protocolIdRef:{current:'test-protocol'},personaId:'mira',conversationLang:'ru',speechPreview:'',courseReviewInvalid:false,
  currentTarotLivePrompt,tarotLivePromptRef:{current:null},turns:[],
  ...overrides
 }
 const result=runInNewContext(anchor+';\n({nativeTarotPicker,tarotAvailable,tarotCanChoose,tarotCanInsert})',scope)
 return JSON.parse(JSON.stringify(result))
}
test('optional browsing before the card question; only the fresh exact voice question enables submission',()=>{
 for(const phase of ['listening','thinking','speaking']){
  assert.deepEqual(state({voiceState:{phase}}),{nativeTarotPicker:true,tarotAvailable:true,tarotCanChoose:true,tarotCanInsert:false})
 }
 assert.equal(state({openingProgress:{completed:true,declined:false}}).tarotCanInsert,false,'generic intro is NOT a card question')
 const {prompt,turn}=fixture()
 const exact={protocolOwnerRef:{current:'test-account'},tarotLivePromptRef:{current:prompt},turns:[turn]}
 assert.equal(state(exact).tarotCanInsert,true,'fresh live card question does not need the unrelated generic intro')
 for(const flags of [{draft:'existing typed note'},{speechPreview:'unfinished reply'},{voiceState:{phase:'thinking'}},{courseReviewInvalid:true},{turns:[turn,{role:'user',content:'No'}]},{protocolIdRef:{current:'other'}}]){
  assert.equal(state({...exact,...flags}).tarotCanInsert,false,JSON.stringify(flags))
 }
})
test('admission, recovery, refusal, privacy, and structured review holds remain authoritative',()=>{
 const cases=[
  {tarotInteraction:null},{standardLiveTranscriptReview:false},{voiceState:{phase:'idle'}},{voiceState:{phase:'paused'}},
  {speechRef:{current:{isConnected:()=>false}}},{protocolOwnerReady:false},{protocolOwnerRef:{current:null}},
  {greetingAccepted:false},{openingProgress:{completed:false,declined:true}},{courseUnavailable:true},
  {privateTextOnly:true,standardModuleVoiceAdmitted:false},{privateTextOnly:true,geminiLiveConsent:false},
  {privateTextOnly:true,liveVoiceReady:false},{resumePending:true},{entryRecoveryVisible:true},
  {paused:true},{voicePaused:true},{protocolOpen:true},{protocolSaved:true},{protocolSaving:true},
  {earlyExit:true},{ratingOpen:true},{courseGateRequired:true},{courseGate:{}},{courseGateBusy:true},
  {courseGateAttemptRef:{current:{}}},{freshPrivateProfile:true},{freshProfileAwaiting:true},{profileV3Active:true},
  {profileV3Busy:true},{profileV3Fault:true},{nameCorrectionRef:{current:'pending'}},{writtenChatEntry:true},
 ]
 for(const flags of cases){const result=state(flags);assert.equal(result.tarotCanChoose,false,JSON.stringify(flags));assert.equal(result.tarotCanInsert,false,JSON.stringify(flags))}
 for(const flags of [{busy:true},{authRequired:true}])assert.equal(state(flags).tarotCanChoose,false)
})
test('native meditation picker is in-flow, opened once, and reveals only the chosen faces',()=>{
 assert.match(dialogue,/placement=\{nativeTarotPresentation\?'meditation':'dock'\} purpose=\{nativeTarotPresentation\?'checkpoint':'dialogue'\} initialOpen=\{Boolean\(nativeTarotPrompt&&nativeTarotPicker\)\} revealOnPick=\{nativeTarotPresentation\}/)
 assert.match(picker,/useState\(!revealOnPick\)/)
 assert.match(picker,/revealed=showFaces\|\|index>=0/)
 assert.match(picker,/revealed\?<CardFace card=\{c\} deck=\{deck\}\/>:<CardBack\/>/)
 assert.match(picker,/aria-label=\{revealed\?c\.title\[locale\]:m\.reveal\+' '\+\(i\+1\)\}/)
 assert.match(picker,/initialOpen&&!firstAdmission\.current/)
 assert.match(picker,/disabled=\{disabled\|\|submitDisabled\|\|!message\}/)
 assert.match(css,/\.panel\[data-placement=meditation\]\{position:relative/)
 assert.match(dialogue,/if\(!tarotCanInsert\|\|typeof text/)
})
test('tapping and turning the same card cannot invent, reorder, or submit any other card',()=>{
 for(const count of [1,3,5])for(const locale of ['ru','en','es']){
  let selection=[]
  const chosen=TAROT_CARDS.slice(5,5+count).map(x=>x.id)
  for(const id of chosen)selection=tarotSelection(selection,id,count)
  assert.deepEqual(selection,chosen)
  assert.equal(tarotSelection(selection,'unknown-card',count),null)
  const message=tarotPickerMessage({deck:TAROT_DECKS[0],selected:selection,count,locale,question:'Symbolic reflection'},false)
  assert.ok(message)
  assert.deepEqual(readTarotDiscussion(message,locale)?.selection.cards.map(c=>c.id),chosen)
  selection=tarotSelection(selection,chosen[0],count)
  assert.deepEqual(selection,chosen.slice(1))
  assert.equal(tarotPickerMessage({deck:TAROT_DECKS[0],selected:selection,count,locale,question:'Symbolic reflection'},false),null)
 }
})

test('fresh exact RU/EN card question only; stale, interrupted, wrong coach, other checkpoint and private replay are rejected',()=>{
 for(const locale of ['ru','en']){
  const {scope,turn,prompt}=fixture(locale)
  assert.ok(prompt)
  assert.equal(currentTarotLivePrompt(prompt,scope,[turn]),prompt)
  assert.ok(captureTarotLivePrompt({...turn,content:field(locale).question.split('?')[0]+'?'},field(locale),scope))
  for(const other of [{content:'Welcome'},{content:'For example: '+turn.content},{interrupted:true},{requestedSavedContext:true},{mode:'offline'},{coachId:'sofia'},{locale:locale==='ru'?'en':'ru'},{role:'user'},{inference:{provider:'other'}}]){
   assert.equal(captureTarotLivePrompt({...turn,...other},field(locale),scope),null,JSON.stringify(other))
  }
  for(const key of Object.keys(scope))assert.equal(currentTarotLivePrompt(prompt,{...scope,[key]:'different'},[turn]),null)
  assert.equal(currentTarotLivePrompt(prompt,scope,[{...turn}]),null,'restored history is not new audible output')
  assert.equal(currentTarotLivePrompt(prompt,scope,[turn,{role:'user',content:'no'}]),null)
  assert.equal(captureTarotLivePrompt(turn,{...field(locale),id:'another-field'},scope),null)
 }
})
test('native card submission stays on the same ready socket; pending speech, close, stale caption and foreign text all fail closed',()=>{
 for(const locale of ['ru','en'])for(const count of [1,3,5]){
  const {turn}=fixture(locale),selection=tarotPickerMessage({deck:TAROT_DECKS[0],selected:TAROT_CARDS.slice(0,count).map(x=>x.id),count,locale},true)
  assert.equal(readTarotCheckpointAnswer(selection,locale).cards.length,count)
  const r={nativeAcquaintance:{mode:'standard'},courseSessionId:scenario,ready:true,introSent:true,locale,lastAssistantTurnFinished:true,lastAudibleCaption:turn.content,clarityRelay:{snapshot:()=>({canSendAudio:true})}}
  assert.equal(tarotLiveRelayCanSend(r,selection,turn.content,10000),true)
  assert.equal(tarotLiveRelayCanSend(r,'personal topic: '+selection,turn.content,10000),false)
  for(const problem of [{ready:false},{paused:true},{ended:true},{relayDraining:true},{stalledAwaitInput:true},{lastAssistantTurnFinished:false},{lastAudibleCaption:'old question'},{speaking:true},{humanTurnPending:true},{modelTurnComplete:true},{player:{playing:true}},{pendingAudio:[1]},{inputText:'first words'},{interimInput:'draft'},{pendingInputCaption:'pending'},{inputUnfinished:true},{bargeDetector:{userActive:true}},{postBarge:true},{awaitingBargeReply:true},{reconnectSoon:true},{reconnectTimer:1},{lastHumanAudioAt:9900},{courseSessionId:'other'},{nativeAcquaintance:{mode:'mini'}},{clarityRelay:{snapshot:()=>({canSendAudio:false})}}]){
   assert.equal(tarotLiveRelayCanSend({...r,...problem},selection,turn.content,10000),false,JSON.stringify(problem))
  }
 }
 const gemini=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const source=gemini.slice(gemini.indexOf('  function sendTarotSelection('),gemini.indexOf('  useImperativeHandle(ref,()=>({startSession'))
 let sent=[]
 const send=runInNewContext(source+';sendTarotSelection',{runtime:{current:{}},tarotLiveRelayCanSend:(_r,s,q)=>s==='cards'&&q==='current',sendText:s=>{sent.push(s);return true}})
 assert.equal(send('cards','stale'),false);assert.equal(send('cards','current'),true);assert.deepEqual(sent,['cards'])
 assert.match(dialogue,/speechRef.current\?\.sendTarotSelection\?\.\(text,current.turn.content\)!==true/)
 assert.match(dialogue,/tarotLivePromptRef.current=null;setPlaybackNotice\(''\);setError\(''\);return true/)
})

test('actual host handler sends exactly one accepted card turn and never opens composer on Live, but preserves explicit written drafts',()=>{
 const {scope,turn,prompt}=fixture(),source=dialogue.slice(dialogue.indexOf('  const insertTarotDraft='),dialogue.indexOf('  const tarotReading='))
 function actual({live=true,accepted=true,changed=false,blocked=false}={}){
  let sent=[],drafts=[],composer=0
  const ref={current:prompt}
  const context={tarotCanInsert:true,nativeTarotPresentation:live,nativeTarotPrompt:prompt,tarotLivePromptRef:ref,tarotLiveScope:scope,currentTarotLivePrompt,
   protocolOwnerRef:{current:changed?'other':scope.owner},protocolIdRef:{current:scope.protocol},turnsRef:{current:[turn]},
   voicePauseRef:{current:blocked},courseGateRef:{current:null},courseGateAttemptRef:{current:null},courseGateBusyRef:{current:false},
   speechRef:{current:{sendTarotSelection:(text,q)=>{sent.push([text,q]);return accepted}}},
   setError:()=>{},setPlaybackNotice:()=>{},conversationLang:'ru',moduleVoiceNotice:'Unavailable',setDraft:fn=>drafts.push(fn('')),toggleComposer:()=>composer++}
  const handle=runInNewContext(source+';insertTarotDraft',context)
  const result=handle('cards'),duplicate=live&&handle('cards')
  return {result,duplicate,sent,drafts,composer,prompt:ref.current}
 }
 assert.deepEqual(actual(),{result:true,duplicate:false,sent:[['cards',turn.content]],drafts:[],composer:0,prompt:null})
 const refused=actual({accepted:false});assert.equal(refused.result,false);assert.equal(refused.composer,0);assert.equal(refused.prompt,prompt)
 for(const change of [{changed:true},{blocked:true}])assert.equal(actual(change).sent.length,0)
 assert.deepEqual(actual({live:false}),{result:true,duplicate:false,sent:[],drafts:['cards'],composer:1,prompt})
})
test('the accepted card selection is sent as literal text to the already-open standard relay and receives the normal audio response',async()=>{
 const {connectSmartStartRelay}=await import('../lib/coaching/smart-start-browser-relay.mjs')
 const {standardModuleTextPacket}=await import('../lib/coaching/standard-module-live.mjs')
 for(const locale of ['ru','en']){
  const {turn}=fixture(locale),selection=tarotPickerMessage({deck:TAROT_DECKS[0],selected:TAROT_CARDS.slice(0,3).map(x=>x.id),count:3,locale},true)
  const sockets=[],providerCalls=[],received=[];let opened=0
  class Socket {
   constructor(url){assert.match(url,/mode=standard-native$/);opened++;sockets.push(this);this.readyState=1;this.bufferedAmount=0}
   send(raw){const v=JSON.parse(raw);if(v.type==='hh_standard_module_text')providerCalls.push(standardModuleTextPacket(v))}
   close(){this.readyState=3}
  }
  const relay=connectSmartStartRelay({mode:'standard',entry:{type:'hh_standard_module_enter'},Socket,location:{href:'https://example.invalid/'},onReady:()=>{},onChoice:()=>{},onProvider:p=>received.push(JSON.parse(p)),onClosing:()=>{},onClosed:()=>{}})
  assert.equal(sockets.length,1);const socket=sockets[0]
  socket.onopen();socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_ready',remainingMs:600000})})
  const runtime={nativeAcquaintance:{mode:'standard'},courseSessionId:scenario,ready:true,introSent:true,locale,lastAssistantTurnFinished:true,lastAudibleCaption:turn.content,clarityRelay:relay}
  assert.equal(tarotLiveRelayCanSend(runtime,selection,turn.content),true)
  assert.equal(relay.sendText(selection),true)
  assert.equal(providerCalls.length,1)
  assert.equal(providerCalls[0].clientContent.turns[0].parts[0].text,selection)
  assert.equal(opened,1)
  socket.onmessage({data:JSON.stringify({type:'hh_standard_module_provider',packet:{serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AAABAA=='}}]},turnComplete:true}}})})
  assert.equal(received[0].serverContent.modelTurn.parts[0].inlineData.data,'AAABAA==')
  relay.finish();socket.onmessage({data:JSON.stringify({type:'hh_anti_stress_native_end',verified:true})})
  assert.equal((await relay.closed).terminalVerified,true)
 }
})
