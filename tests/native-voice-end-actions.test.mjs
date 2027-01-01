import {DEEP_REST_RELEASE,deepRestQuestion} from '../lib/coaching/express-deep-rest.mjs'
import {createNativeCompletionGate,nativeCompletionInstruction,nativeCompletionCheckpoint} from '../lib/coaching/native-completion-consent.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nativeMiniFarewell} from '../lib/coaching/native-mini-farewell.mjs'
import {nativeProtocolReviewState} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'

const native=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')

test('native hangup and confirmed natural end share the same completion flow',()=>{
 assert.match(readFileSync(new URL('../components/coach-call-portrait.jsx',import.meta.url),'utf8'),/onClick=\{onHangup\}[^\n]+data-coach-native-hangup/)
 assert.match(native,/onHangup=\{\(\)=>\{if\(active\.current\)stop\(active\.current\);else if\(switchOpen\)endPrevious\(\)\}\}/)
 assert.match(native,/if\(r\.attemptClock\.exhausted\(performance\.now\(\)\)\)\{finishProviderWindow\(r\);return\}/)
 assert.match(native,/r\.timer=setTimeout\(\(\)=>finishProviderWindow\(r\)/)
 assert.match(native,/if\(Date\.now\(\)>=r\.expiresAtMs-1000\)\{finishProviderWindow\(r\);return\}/)
 assert.match(native,/endActionsOpen:setEndActionsOpen/)
 assert.match(native,/\(phase==='ended'\|\|phase==='paused'\|\|phase==='error'\)&&endActionsOpen&&createPortal\(<MyCoachEarlyExit[^\n]+nativeEnd/)
 assert.match(native,/data-native-reopen-end-actions/)
})

test('completed sessions show the end menu while pending and empty protocols remain reviewable',()=>{
 const body=native.slice(native.indexOf(' function stop(r,'),native.indexOf(' // A failed voice connection'))
 const rawCapture=native.slice(native.indexOf(' function captureNativeDraftInput('),native.indexOf(' function publishCaptions('))
 const row={fieldId:'field',status:'candidate',value:'synthetic answer'}
 const cases=[
  {next:'ended',rows:[row],reviewed:[row],elapsed:150,protocolOpen:undefined,menu:true},
  {next:'ended',rows:[row],reviewed:[],elapsed:150,protocolOpen:true,menu:true},
  {next:'ended',rows:[row],reviewed:[],excluded:[row],elapsed:150,protocolOpen:undefined,menu:true},
  {next:'ended',rows:[row],reviewed:[row],deleted:true,elapsed:150,protocolOpen:undefined,menu:true},
  {next:'ended',rows:[],reviewed:[],elapsed:150,protocolOpen:true,menu:true},
  {next:'error',rows:[],reviewed:[],elapsed:150,recoverable:true,protocolOpen:true,menu:true},
  {next:'error',rows:[row],reviewed:[],elapsed:150,recoverable:true,protocolOpen:true,menu:false},
  {next:'idle',rows:[],reviewed:[],elapsed:0,protocolOpen:true,menu:false},
 ]
 for(const {next,rows,reviewed,excluded=[],deleted=false,elapsed,recoverable,protocolOpen,menu} of cases){
  const snapshot={rows},presentation={}
  const attempt={entryReady:true,protocolCapture:{snapshot:()=>snapshot},reviewedSave:{status:()=>({reviewed,excluded,deleted}),flush:()=>true}}
  const stop=new Function('nativeWindow','pauseAttempt','reviewedPresentation','elapsedVoice','publish','clean','nativeProtocolReviewState','nativeCompletionCheckpoint','safeError','t',rawCapture+'\n'+body+';return stop')(
   attempt,()=>{},(_attempt,captured)=>captured,()=>elapsed,(_attempt,patch)=>Object.assign(presentation,patch),()=>{},nativeProtocolReviewState,nativeCompletionCheckpoint,
   (_copy,code)=>{assert.fail('Unexpected protocol stop error: '+code)},{},
  )
  stop(attempt,next,null,null,recoverable)
  assert.deepEqual(presentation.sampleProtocol,snapshot)
  assert.equal(presentation.protocolOpen,protocolOpen)
  assert.equal(presentation.endActionsOpen,menu)
 }
 assert.match(native,/role="alert" data-native-empty-protocol/)
 const choose=native.slice(native.indexOf(" async function chooseEndAction"),native.indexOf(" useImperativeHandle(ref,"))
 assert.match(choose,/if\(!href\)return/)
 assert.match(choose,/if\(reviewBeforeLeave\(false,action==='session-type'\?href:null\)\)return/)
 assert.ok(choose.indexOf("reviewBeforeLeave(false,action==='session-type'?href:null)")<choose.indexOf("await flushNativeReviewedScope(accountId,spec)"))
 assert.ok(choose.indexOf("await flushNativeReviewedScope(accountId,spec)")<choose.indexOf("window.location.assign(href)"))
})

test('parking opens a distinct pause dialog and a new attempt clears it',()=>{
 const park=native.slice(native.indexOf(' function park(r,options)'),native.indexOf(' async function persistEntry(r)'))
 assert.match(park,/stop\(r,'idle'\)/)
 assert.match(park,/phase:'paused'/)
 assert.match(park,/phase:'paused',endActionsOpen:true/)
 assert.match(park,/r\.pauseTimer=setTimeout\(/)
 assert.match(native,/r\.parked=false;r\.parkedProviderTurn=null;clearTimeout\(r\.pauseTimer\)/)
 const resume=native.match(/onResume=\{(e=>void start\(e\.nativeEvent\.isTrusted,topic,null,false,true\))\}/)
 assert.ok(resume,'resume must explicitly continue the interrupted topic')
 for(const trusted of [true,false]){
  const calls=[]
  const handler=new Function('start','topic','return '+resume[1])((...args)=>calls.push(args),'existing-topic')
  handler({nativeEvent:{isTrusted:trusted}})
  assert.deepEqual(calls,[[trusted,'existing-topic',null,false,true]])
 }
 const start=native.slice(native.indexOf(' async function start(trusted'),native.indexOf('function chooseRecoveryManually'))
 assert.match(start,/if\(trusted!==true\|\|!accountId\|\|!ids\?\.includes\(selectedTopic\)\|\|document\.visibilityState==='hidden'\|\|deferredSessionSwitchRef\.current\|\|endBusyRef\.current\)return/)
 const continued=start.slice(start.indexOf('    if(continueInterrupted){'),start.indexOf("    if(recovery.kind==='closed')"))
 assert.match(continued,/decision=nativeInterruptedContinueDecision\(recovery,expectedIds\)/)
 assert.match(continued,/if\(!decision\|\|!matchesRecoveryFence\(recovery\)\)\{\s*stop\(r,'error','protocol-recovery',[^\n]+true\);return/)
 assert.match(continued,/r\.interruptedContinue=true/)
 assert.match(modal,/data-native-resume-session/)
 assert.match(modal,/data-native-finish-paused/)
 assert.match(native,/r\.presentation\.endActionsOpen=false/)
})

test('shared native modal has actionable controls and true duration',()=>{
 assert.match(modal,/el\.showModal\(\)/)
 for(const marker of ['data-native-end-results','data-native-end-switch','data-native-end-daybook','data-native-end-home'])assert.ok(modal.includes(marker),marker)
 assert.match(modal,/formatNativeTime\(spent\).*formatNativeTime\(total\)/)
 assert.match(native,/sessionSeconds=\{seconds\}/)
 assert.match(native,/setProtocolOpen\(true\)/)
 assert.match(native,/switch:'\/'\+lang\+'\/my-coach'/)
 assert.match(native,/daybook:expressPracticeHref\?\(nextLessonCoachId\?'\/'\+lang\+'\/app\/daybook\?program=express-relax&view=reports':expressPracticeHref\):'\/'\+lang\+'\/app\/daybook'/)
 assert.match(native,/exit:'\/'\+lang/)
 assert.ok(native.indexOf('await flushNativeReviewedScope(accountId,spec)',native.indexOf('async function chooseEndAction'))<native.indexOf('window.location.assign(href)',native.indexOf('async function chooseEndAction')))
})

// A provider lease expiring before the logical session ends is an interruption, not completion.
test('provider expiry needs both an exhausted clock and confirmed completion',()=>{
 const body=native.slice(native.indexOf('function finishProviderWindow(r)'),native.indexOf('function releaseCapture(r)'))
 const finish=new Function('ru','performance','interruptTransport','stop','console',body+';return finishProviderWindow')
 const cases=[
  {exhausted:false,confirmed:false,expected:['interrupted']},
  {exhausted:false,confirmed:true,expected:['interrupted']},
  {exhausted:true,confirmed:false,expected:['interrupted','provider']},
  {exhausted:true,confirmed:true,expected:['ended']},
  {exhausted:false,confirmed:true,earlyCompleted:true,expected:['ended']},
 ]
 for(const {exhausted,confirmed,earlyCompleted,expected} of cases){
  const events=[]
  const attemptClock={elapsed:()=>exhausted?300:245,remaining:()=>exhausted?0:55,exhausted:()=>exhausted}
  finish(false,{now:()=>1000},(_attempt,code)=>events.push(code?['interrupted',code]:['interrupted']),()=>events.push(['ended']),{info(){}})(
   {attemptClock,earlyCompleted,completionGate:{confirmed:()=>confirmed}}
  )
  assert.deepEqual(events,[expected])
 }
})


test('Mini recognizes a completed farewell but never a question, quoted example or rejected caption',()=>{
 for(const [locale,text,expected] of [["ru","Спасибо, что уделили время на этот отдых. Хорошего дня!",true],["ru","До свидания.",true],["ru","Наша практика завершена. Берегите себя!",true],["en","Thank you for taking this time. Have a good day!",true],["en","Goodbye.",true],["ru","Хорошего дня?",false],["ru","Представьте, что кто-то говорит: «Хорошего дня!»",false],["ru","Спасибо. Хотите продолжить?",false],["ru","Хорошего дня! Теперь начнем упражнение.",false],["ru","Визуализируйте солнечное утро. Хорошего дня!",false],["en","Imagine someone says \"Have a good day!\"",false],["en","Thank you. Shall we start again?",false]])assert.equal(nativeMiniFarewell([{role:'coach',text}],locale),expected,text)
 assert.equal(nativeMiniFarewell([{role:'client',text:'Хорошего дня!'}],'ru'),false)
 assert.equal(nativeMiniFarewell([{role:'coach',text:'Хорошего дня!',rejected:true}],'ru'),false)
 assert.equal(nativeMiniFarewell([],'ru'),false)
})

test('early Mini finish retires the socket once and drains queued farewell audio',()=>{
 const body=native.slice(native.indexOf(' function finishMiniFarewell(r)'),native.indexOf(' function park(r,options)'))
 for(const playing of [true,false]){
  const events=[],timers=[]
  const r={socket:{close:()=>events.push('closed')},ready:true,closed:false,resumeHandle:'resume',interval:1,reconnectTimer:2,setupTimer:3,socketErrorTimer:4,practicePacer:{reset:()=>events.push('pacer')},player:{playing}}
  const finish=new Function('nativeWindow','clearInterval','clearTimeout','releaseCapture','publish','stop','setTimeout',body+';return finishMiniFarewell')(r,()=>events.push('interval'),()=>events.push('timer'),()=>events.push('mic'),()=>events.push('publish'),()=>events.push('ended'),(fn,ms)=>{assert.equal(ms,20000);timers.push(fn);return 1})
  finish(r);finish(r)
  assert.equal(r.earlyCompleted,true);assert.equal(r.ready,false);assert.equal(r.socket,null);assert.equal(r.resumeHandle,null)
  assert.equal(events.filter(x=>x==='closed').length,1)
  assert.ok(events.includes('mic'));assert.ok(events.includes('interval'));assert.ok(events.includes('pacer'))
  assert.equal(events.includes('ended'),!playing)
  assert.equal(timers.length,playing?1:0)
  if(playing){timers[0]();assert.equal(events.filter(x=>x==='ended').length,1)}
 }
 assert.match(native,/onEnd:\(\)=>\{if\(current\(\)\)\{if\(r\.earlyCompleted\)\{stop\(r\);return\}/)
 assert.match(native,/const tick=\(\)=>\{if\(current\(\)&&!r\.earlyCompleted\)/)
 assert.match(native,/function reconnect\(r\)\{\s*preserveFinalNativeInput\(r\)\s*r\.duplex\?\.reset\(\);r\.bargeFence\?\.reset\(\);r\.player\?\.setVolume\?\.\(1\)\s*if\(r\.earlyCompleted\)return\s*if\(r\.completionGate\?\.confirmed\(\)\)\{finishMiniFarewell\(r\);return\}\s*clearPracticeHold\(r\)\s*r\.completionGate\?\.reset\(\);r\.completionTurnAudio=false\s*if\(!canResumeNativePractice\(r\)\)/)
 assert.match(native,/r\.completionGate\.observe\(captionRows,\{turnComplete:true,coachAudio:coachAudio&&!r\.outputMuted\}\)\s*if\(r\.completionGate\.confirmed\(\)\)\{\s*r\.completionRepairPending=false/)
 // Execute the actual source reconnect branch, not just a regex. Confirmed
 // completion must win over reset, transport interruption, and reconnect.
 const reconnectBody=native.slice(native.indexOf(' function reconnect(r)'),native.indexOf(' function connect(r,'))
 for(const earlyCompleted of [false,true]){
  const calls=[]
  const r={earlyCompleted,completionGate:{confirmed:()=>true,reset:()=>calls.push('reset')}}
  const reconnect=new Function('preserveFinalNativeInput','finishMiniFarewell','clearPracticeHold','canResumeNativePractice','interruptTransport',reconnectBody+';return reconnect')(
   ()=>calls.push('capture'),()=>calls.push('farewell'),()=>calls.push('clear'),()=>{calls.push('resume');return false},()=>calls.push('interrupt'))
  reconnect(r)
  assert.deepEqual(calls,earlyCompleted?['capture']:['capture','farewell'])
 }
 // The accepted decision is terminal, even with silent/muted audio.
 const finishBlock=native.slice(native.indexOf('      if(r.completionGate.confirmed()){',native.indexOf('r.completionGate.observe(captionRows')),native.indexOf('      // A delivered readiness question',native.indexOf('r.completionGate.observe(captionRows')))
 assert.ok(finishBlock.includes('if(!coachAudio&&!r.outputMuted&&!r.completionFarewellPending)'))
 const runFinish=new Function('r','coachAudio','finishMiniFarewell','setTimeout','publish',finishBlock)
 for(const scenario of [{audio:true,muted:false,pending:false,expected:'finish'},{audio:false,muted:true,pending:false,expected:'finish'},{audio:false,muted:false,pending:true,expected:'finish'},{audio:false,muted:false,pending:false,expected:'retry'},{audio:false,muted:false,pending:false,sendFailure:true,expected:'finish'}]){
  const events=[]
  const r={completionGate:{confirmed:()=>true},completionRepairPending:true,outputMuted:scenario.muted,completionFarewellPending:scenario.pending,
   turnDirector:{appTurn:()=>events.push('appTurn')},inputGate:{beginCoachTurn:()=>events.push('coachTurn')},
   socket:{send:message=>{events.push('send');assert.match(message,/FINAL FAREWELL/);if(scenario.sendFailure)throw Error('closed')}}}
  runFinish(r,scenario.audio,()=>events.push('finish'),(fn,ms)=>{assert.equal(ms,6000);events.push('timer');return 1},()=>events.push('retry'))
  assert.equal(r.completionRepairPending,false)
  assert.equal(events.filter(x=>x==='finish').length,scenario.expected==='finish'?1:0)
  assert.equal(events.filter(x=>x==='retry').length,scenario.expected==='retry'?1:0)
  assert.ok(events.filter(x=>x==='send').length<=1)
 }
 assert.match(native,/if\(r\.completionGate\.awaitingConfirmation\(\)\)r\.completionRepairPending=false\s*else if\(coachAudio&&nativeMiniFarewell\(captionRows,r\.locale\)&&!r\.completionRepairSent\)r\.completionRepairPending=true/)
 assert.doesNotMatch(native,/nativeMiniFarewell\(captionRows,r\.locale\)\)\{finishMiniFarewell\(r\)/)
 assert.match(native,/if\(nativeGoAwayReady\(r\)\)reconnect\(r\)/)
})

test('native Express end modal reuses the next coach portrait card and flushes before continuation',()=>{
 const card=readFileSync(new URL('../components/express-relax-completion.jsx',import.meta.url),'utf8')
 assert.match(native,/nextLessonCoachId=phase==='ended'&&mini&&spec\?\.compactExpress===true&&spec\.protocolCourseId==='express-relax'&&spec\.coachId===personaId&&expressRelaxCompletionTarget\(locale,personaId,spec\.releaseId\)&&\(!isDeepRestSpec\(spec\)\|\|sampleProtocol\?\.rows\?\.some\([^\n]+\)\)\?personaId:null/)
 assert.match(native,/nativeEnd nextLessonCoachId=\{nextLessonCoachId\} chatAvailable=\{Boolean\(accountId&&sampleProtocol\?\.id\)\}/)
 assert.match(modal,/chatAvailable&&<button[^\n]+onClick=\{\(\)=>onChoice\('chat'\)\} data-native-end-chat/)
 assert.equal((modal.match(/data-native-end-chat/g)||[]).length,2,'chat is available in both native completion layouts')
 assert.match(modal,/expressModal\?<><button[\s\S]*?className=\{styles\.handoffMore\}[\s\S]*?data-native-end-chat[\s\S]*?<\/details>/)
 assert.match(modal,/canContinue\?<><button[\s\S]*?data-native-finish-paused[\s\S]*?<\/>\s*:\s*<>[\s\S]*?data-native-end-chat/)
 assert.match(modal,/const expressModal=!canContinue&&Boolean\(nextLessonCoachId\)/)
 assert.match(modal,/expressModal&&\(expressFeedback\|\|<ExpressRelaxNextLesson[^\n]+busy=\{saving\} compact onContinue=\{\(\)=>onChoice\('next-lesson'\)\}/)
 assert.match(native,/action==='next-lesson'\?\(nextLessonCoachId\?expressRelaxCompletionTarget\(lang,nextLessonCoachId,spec\.releaseId\)\?\.href:null\)/)
 const choose=native.slice(native.indexOf('async function chooseEndAction'),native.indexOf('useImperativeHandle(ref,()=>'))
 const saveIndex=choose.indexOf('await flushNativeReviewedScope(accountId,spec)'),rawIndex=choose.indexOf('await recoverNativeDraftOutbox'),navigateIndex=choose.indexOf('window.location.assign(href)')
 assert.ok(saveIndex>=0&&rawIndex>saveIndex&&navigateIndex>rawIndex)
 assert.match(choose,/action==='chat'\?\(accountId&&coachSessionHref\(lang,personaId\)/)
 assert.match(choose,/if\(!href\)return/)
 assert.match(choose,/if\(reviewBeforeLeave\(false,action==='session-type'\?href:null\)\)return/)
 assert.match(card,/const continueButton=.*<button type="button"[^\n]+disabled=\{busy\}[^\n]+onClick=\{onContinue\}/)
 assert.match(card,/onContinue\?continueButton\(t\.next/)
 assert.match(card,/target\.kind==='results'\)return onContinue\?continueButton\(t\.results/)
})


test('native Express feedback appears only in the compact popup with real ratings and guarded navigation',()=>{
 const card=readFileSync(new URL('../components/express-relax-completion.jsx',import.meta.url),'utf8')
 const tension=readFileSync(new URL('../components/express-relax-tension.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-early-exit.module.css',import.meta.url),'utf8')
 const cardCss=readFileSync(new URL('../components/express-relax-completion.module.css',import.meta.url),'utf8')
 assert.ok(native.includes('expressFeedback={nextLessonCoachId&&sampleProtocol?.id&&accountId?<ExpressRelaxTension'))
 assert.ok(native.includes("afterOpen finished compact navigationBusy={endSaving} onContinue={()=>void chooseEndAction('next-lesson')}"))
 assert.ok(native.includes("mini&&!nextLessonCoachId&&spec.coachId&&sampleProtocol&&phase==='ended'&&<ExpressRelaxTension"))
 assert.ok(tension.includes('compact={compact} navigationBusy={navigationBusy} onContinue={onContinue}'))
 assert.ok(tension.includes('open={compact?undefined:!validTensionRating(state.tension.after)}'))
 assert.ok(tension.includes('finished&&!compact&&resultRef.current'))
 assert.ok(tension.includes('controller.current?.setCoachRating(snapshot,value)'))
 assert.ok(tension.includes('controller.current.setTension(snapshot,when,value,selectedTopic)'))
 assert.ok(card.includes('busy={busy} compact={compact} onContinue={onContinue}'))
 assert.ok(card.includes('const busy=navigationBusy||!ready'))
 assert.ok(card.includes('disabled={!ready||navigationBusy}'))
 assert.ok(card.includes('!compact&&<header'))
 assert.ok(card.includes('!compact&&<>{exercisesHref&&<a className={styles.secondary} href={exercisesHref}'))
 assert.match(modal,/expressRelaxPracticeCourseHref\(locale,nextLessonCoachId\)&&<button[^\n]+data-native-end-exercises/)
 assert.match(modal,/<ExpressRelaxNextLesson[^\n]+releaseId=\{releaseId\}/)
 for(const action of ['exercises','cabinet'])assert.ok(modal.includes('data-native-end-'+action))
 assert.ok(native.includes("action==='exercises'?expressPracticeHref"))
 assert.ok(native.includes("action==='cabinet'?(nextLessonCoachId?"))
 assert.ok(css.includes('data-express-relax-modal=true] .actions{grid-template-columns:repeat(2,minmax(0,1fr))'))
 assert.ok(css.includes('data-express-relax-modal=true] .actions button{min-height:44px'))
 assert.ok(cardCss.includes('data-compact=true] .stars button{min-width:44px;min-height:44px'))
})

test('retire only the exact detached expired voice window, never an active or unverified one',async()=>{
 const {canRetireExpiredNativeWindow:eligible}=await import('../lib/coaching/native-voice-window.mjs')
 const old={accountId:'owner',parked:true,view:null,expiresAtMs:10000,expiryMonotonic:5000,expire(){}}
 assert.equal(eligible(old,old,'owner',10000,5000),true)
 for(const [wall,mono] of [[9999,5000],[10000,4999],[20000,4999],[NaN,5000],[10000,NaN]])assert.equal(eligible(old,old,'owner',wall,mono),false)
 assert.equal(eligible(old,{...old},'owner',10000,5000),false)
 assert.equal(eligible(old,old,'other',10000,5000),false)
 for(const change of [{parked:false},{view:{}},{resuming:true},{closed:true},{expiresAtMs:null},{expiryMonotonic:undefined},{expire:undefined}]){
  const candidate={...old,...change}
  assert.equal(eligible(candidate,candidate,'owner',10000,5000),false)
 }
 const start=native.slice(native.indexOf('async function start(trusted'),native.indexOf('function chooseRecoveryManually'))
 assert.ok(start.indexOf('retireExpiredPrevious(nativeWindow)')<start.indexOf('if(nativeWindow){'))
 assert.match(start,/retired&&verified\.voiceWindow\?\.busy!==false/)
 assert.ok(start.indexOf('const verified=await readiness')<start.indexOf('getUserMedia({'))
 assert.ok(native.includes('r.expire=()=>finishProviderWindow(r)'))
 const effect=native.slice(native.indexOf('// A suspended Safari tab'),native.indexOf('useLayoutEffect(()=>{\n  switchRef.current=null'))
 assert.match(effect,/visibilitychange/)
 assert.doesNotMatch(effect,/\bstart\(|getUserMedia|native-live-token/)
})

test('Deep Rest closure uses its exact separate question and preserves an unfinished followup',()=>{
 for(const locale of ['ru','en']){
  const gate=createNativeCompletionGate(locale,{deepRest:true}),yes=locale==='ru'?'Да':'Yes',no=locale==='ru'?'Нет':'No',client=text=>({role:'client',text}),coach=text=>({role:'coach',text});
  assert.ok(nativeCompletionInstruction(locale,{deepRest:true}).includes(deepRestQuestion(locale)));
  gate.observe([client(yes)]);assert.equal(gate.confirmed(),false);
  gate.observe([coach(deepRestQuestion(locale))],{turnComplete:true,coachAudio:false});gate.observe([client(yes)]);assert.equal(gate.confirmed(),false);
  gate.observe([coach(deepRestQuestion(locale))],{turnComplete:true});gate.observe([client(no)]);assert.equal(gate.confirmed(),false);
  gate.observe([coach(deepRestQuestion(locale))],{turnComplete:true});gate.observe([client(yes)]);assert.equal(gate.confirmed(),true);
  const spec={releaseId:DEEP_REST_RELEASE,coachId:'merlin',compactExpress:true,fields:[{id:'practice_permission',options:[{value:yes}]}]};
  const snapshot={rows:[{fieldId:'practice_permission',status:'candidate',value:yes}]};
  assert.equal(nativeCompletionCheckpoint(spec,snapshot,'complete',false),'practice_followup');assert.equal(nativeCompletionCheckpoint(spec,snapshot,'complete',true),'complete');
 }
})

test('paused switch is localized, closes the exact parked call once and waits for fresh protocol review',async()=>{
 const pause=modal.slice(modal.indexOf('const nativePauseCopy='),modal.indexOf('const formatNativeTime='))
 for(const label of ['Перейти к другому коучу','Switch to another coach','Cambiar a otro coach'])assert.ok(pause.includes(label))
 const switchButton=modal.match(/\{nativePaused&&<button[^\n]+data-native-pause-switch[^\n]+/);
 assert.ok(switchButton)
 assert.match(switchButton[0],/disabled=\{saving\} onClick=\{\(\)=>onChoice\('switch'\)\}/)
 assert.ok(modal.indexOf('data-native-finish-paused')<modal.indexOf('data-native-pause-switch'))
 const source=native.slice(native.indexOf(' async function chooseEndAction('),native.indexOf(' useImperativeHandle(ref,'))
 assert.match(native,/nativeCompletionCheckpoint\([^\n]+!switchingCoach\)/)
 for(const mode of ['ok','review','save-error','draft-error','outbox-error','wrong-window']){
  const events=[],r={parked:true,closed:false},active={current:r},pendingCoachSwitchRef={current:false}
  const currentView={},viewRef={current:currentView},effects=[]
  const make=new Function('mini','phase','active','nativeWindow','pendingCoachSwitchRef','endBusyRef','stop','locale','nextLessonCoachId','reviewBeforeLeave','setReviewPrompt','setEndSaving','setEndError','viewRef','flushNativeReviewedScope','accountId','spec','pendingDraftWriters','sampleProtocol','flushPendingDraftWriter','recoverNativeDraftOutbox','appFetch','window','useEffect','pendingSessionSwitchRef','setEndActionsOpen','setSessionSwitchRetry','deferredSessionSwitchRef','cancelSessionTypeSwitch','reviewRevision','reviewPrompt','ongoing',source+';return {chooseEndAction,setPhase:p=>{phase=p}}')
  const runtime=make(false,'paused',active,mode==='wrong-window'?{}:r,pendingCoachSwitchRef,{current:false},
   (...args)=>{assert.deepEqual(args,[r,'ended',null,null,false,true]);events.push('stop');active.current=null},
   'ru',null,()=>{events.push('review');return mode==='review'},()=>{},()=>{},value=>{if(value)events.push('error')},viewRef,
   async()=>{events.push('reviewed-save');return mode!=='save-error'},'owner',{},new Set([{accountId:'owner',writer:{matches:()=>true}}]),{id:'session'},
   async()=>{events.push('draft-save');return mode!=='draft-error'},
   async()=>{events.push('draft-outbox');return {blocked:mode==='outbox-error'?['pending']:[]}},()=>{}, {location:{assign:href=>events.push(href)}},
   fn=>effects.push(fn),{current:null},()=>{},()=>{},{current:null},()=>{},0,'',false)
  await runtime.chooseEndAction('results')
  await runtime.chooseEndAction('switch')
  await runtime.chooseEndAction('switch')
  if(mode==='wrong-window'){assert.deepEqual(events,[]);continue}
  assert.deepEqual(events,['stop'])
  effects[0]();assert.deepEqual(events,['stop'])
  runtime.setPhase('ended')
  effects[0]();effects[0]()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(events.filter(event=>event==='stop').length,1)
  assert.equal(events.filter(event=>event==='review').length,1)
  assert.equal(events.includes('/ru/my-coach'),mode==='ok',mode+': '+events.join(','))
  if(mode==='ok')assert.deepEqual(events,['stop','review','reviewed-save','draft-save','draft-outbox','/ru/my-coach'])
  if(mode==='review')assert.deepEqual(events,['stop','review'])
  if(mode.endsWith('-error'))assert.ok(events.includes('error'))
 }
})

test('confirmed session-type switching shares real end-save gates and cannot retire a different call',async()=>{
 const source=native.slice(native.indexOf(' function requestSessionTypeSwitch('),native.indexOf(' useImperativeHandle(ref,'))
 const destination={id:'express-relax',href:'/ru/coaching/sessions?coach=genie&expressRelax=genie',title:'Экспресс-релакс'}
 for(const mode of ['active','paused','idle','review','save-error','draft-error','outbox-error','stale','wrong-view','busy','other-window']){
  const events=[],effects=[],view={},r={closed:false,view,parked:mode==='paused'}
  const active={current:mode==='idle'?null:r},pendingSessionSwitchRef={current:null},pendingCoachSwitchRef={current:false},endBusyRef={current:mode==='busy'}
  const ongoing=mode!=='idle',switchOpen=mode==='other-window'
  const make=new Function('mini','phase','active','nativeWindow','viewRef','ongoing','switchOpen','pendingSessionSwitchRef','pendingCoachSwitchRef','endBusyRef','setSessionSwitchRetry','setEndActionsOpen','stop','locale','reviewBeforeLeave','setReviewPrompt','setEndSaving','setEndError','flushNativeReviewedScope','accountId','spec','pendingDraftWriters','sampleProtocol','flushPendingDraftWriter','recoverNativeDraftOutbox','appFetch','window','useEffect','deferredSessionSwitchRef','cancelSessionTypeSwitch','reviewRevision','reviewPrompt',source+';return {requestSessionTypeSwitch,setPhase:p=>{phase=p}}')
  const runtime=make(false,mode==='idle'?'idle':mode==='paused'?'paused':'speaking',active,mode==='stale'?{}:r,{current:mode==='wrong-view'?{}:view},ongoing,switchOpen,pendingSessionSwitchRef,pendingCoachSwitchRef,endBusyRef,
   value=>events.push(value?'target':'cleared'),()=>{},(...args)=>{assert.deepEqual(args,[r,'ended',null,null,false,true]);events.push('stop');active.current=null},
   'ru',()=>{events.push('review');return mode==='review'},()=>{},()=>{},value=>{if(value)events.push('error')},
   async()=>{events.push('reviewed-save');return mode!=='save-error'},'owner',{},new Set([{accountId:'owner',writer:{matches:()=>true}}]),{id:'session'},
   async()=>{events.push('draft-save');return mode!=='draft-error'},async()=>{events.push('outbox');return {blocked:mode==='outbox-error'?['pending']:[]}},()=>{}, {location:{assign:href=>events.push(href)}},fn=>effects.push(fn),{current:null},()=>{},0,'')
  assert.equal(runtime.requestSessionTypeSwitch({href:null}),false)
  const accepted=runtime.requestSessionTypeSwitch(destination)
  if(['stale','wrong-view','busy','other-window'].includes(mode)){assert.equal(accepted,false);assert.deepEqual(events,[]);continue}
  assert.equal(accepted,true)
  if(mode!=='idle'){
   assert.deepEqual(events,['target','stop'])
   assert.equal(runtime.requestSessionTypeSwitch(destination),false)
   effects[0]();assert.deepEqual(events,['target','stop'])
   runtime.setPhase('ended');effects[0]();effects[0]()
  }
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(events.filter(x=>x==='stop').length,mode==='idle'?0:1)
  assert.equal(events.filter(x=>x==='review').length,1)
  if(['active','paused','idle'].includes(mode))assert.deepEqual(events,['target',...(mode==='idle'?[]:['stop']),'review','reviewed-save','draft-save','outbox','cleared',destination.href])
  else {
   assert.equal(events.includes(destination.href),false)
   assert.equal(events.includes('cleared'),false)
   if(mode==='review')assert.deepEqual(events,['target','stop','review'])
   else assert.ok(events.includes('error'))
  }
 }
})

test('Harry red hangup closes media even when cleanup fails and never shows next-call wait as call status',()=>{
 const body=native.slice(native.indexOf(' function clean(r)'),native.indexOf(' // A failed voice connection'))
 const capture=native.slice(native.indexOf(' function captureNativeDraftInput('),native.indexOf(' function publishCaptions('))
 const status=native.match(/<p className=\{styles.nativeCallStatus\} role="status">\{(.+)\}<\/p>/)[1]
 const dock=new Function('notice','phase','t','waitSeconds','ongoing','switchOpen','nextVoiceLabel','return '+status)
 const copy={ended:'Conversation ended'}
 for(const mode of ['active','paused','entry','draft-error','safety']){
  const events=[]
  const fail=()=>{throw Error('optional cleanup failed')}
  const r={accountId:'owner',personaId:'harry',tokenRequestStarted:true,parked:mode==='paused',
   presentation:{notice:'Reconnecting',recoveryChoice:mode==='entry'?{id:'prior'}:null},
   socket:{close:code=>events.push(code)},stream:{getTracks:()=>[{stop:()=>events.push('mic')}]},
   player:{stop:()=>events.push('player')},context:{close:async()=>events.push('context')},
   abort:new AbortController(),token:{},resumeHandle:'old',screenWakeLock:{release:fail},
   view:{active:{},waveRef:{current:null},stopOwnerSimli:fail,refreshWindow:()=>events.push('read')}}
  r.view.active.current=r
  const stop=new Function('nativeWindow','finishDraftWriter','pauseAttempt','publish','safeError','t',capture+body+';return stop')(
   r,mode==='draft-error'?fail:()=>{},()=>{},(runtime,patch)=>Object.assign(runtime.presentation,patch),()=> 'Check save',copy)
  stop(r,'ended',null,mode==='safety'?'Safety notice':null)
  stop(r)
  assert.deepEqual(events,[1000,'mic','player','context','read'])
  assert.equal(r.closed,true)
  assert.equal(r.token,null)
  assert.equal(r.resumeHandle,null)
  assert.equal(r.presentation.endActionsOpen,true)
  assert.equal(r.presentation.recoveryChoice,null)
  for(const seconds of [228,0]){
   assert.equal(dock(r.presentation.notice,r.presentation.phase,copy,seconds,false,false,'Next voice call'),
    mode==='draft-error'?'Check save':mode==='safety'?'Safety notice':'Conversation ended')
  }
 }
 assert.match(native,/phase!=='ended'&&<time className=\{styles.nativePortraitStatus\}/)
 assert.doesNotMatch(native,/The voice window is still reserved/)
})


test('ending a previous coach clears the exact mounted switch prompt immediately, without minting or losing unrelated notices',async()=>{
 const {canEndPreviousNativeWindow}=await import('../lib/coaching/native-voice-window.mjs')
 const body=native.slice(native.indexOf(' useEffect(()=>{',native.indexOf('// A suspended Safari tab')),native.indexOf(' useLayoutEffect(()=>{\n  switchRef.current=null'))
 const stopBody=native.slice(native.indexOf('  r.view=null\n  // Notify other mounted views'),native.indexOf(' // A failed voice connection'))
 assert.ok(body.includes('observers.add(reconcile)'))
 assert.ok(stopBody.includes('r.switchObservers?.clear()'))
 assert.doesNotMatch(body,/\bstart\(|getUserMedia|native-live-token/)
 for(const mode of ['ended','already-closed','replaced','active','expired','unmounted','different-account','unrelated-notice']){
  const old={accountId:'owner',closed:mode==='already-closed',expiryMonotonic:5000},other={accountId:'owner',closed:false}
  let current=mode==='replaced'?other:old,notice=mode==='unrelated-notice'?'Save warning':'Busy',target=old,reads=0,cleanup
  const ref={current:old}
  const notify=new Function('r',stopBody.slice(0,stopBody.lastIndexOf(' }')))
  const retire=()=>{if(mode!=='expired')return false;current=null;old.closed=true;notify(old);return true}
  const run=new Function('useEffect','switchTarget','switchRef','accountId','canEndPreviousNativeWindow','readCurrent','retireExpiredPrevious','setSwitchTarget','setNotice','busyLabel','refreshWindow','document','performance','setTimeout','clearTimeout',body.replace('previous,nativeWindow,accountId','previous,readCurrent(),accountId'))
  run(fn=>{cleanup=fn()},old,ref,mode==='different-account'?'other':'owner',canEndPreviousNativeWindow,()=>current,retire,value=>{target=value},fn=>{notice=fn(notice)},'Busy',()=>{reads++},{addEventListener(){},removeEventListener(){}},{now:()=>0},()=>1,()=>{})
  if(mode==='unmounted')cleanup()
  if(['ended','unmounted','unrelated-notice'].includes(mode)){current=null;old.closed=true;notify(old)}
  const stays=['active','unmounted'].includes(mode)
  assert.equal(target,stays?old:null,mode)
  assert.equal(reads,stays?0:1,mode)
  assert.equal(notice,mode==='unrelated-notice'?'Save warning':stays?'Busy':'',mode)
  assert.equal(other.closed,false)
  cleanup()
  assert.equal(old.switchObservers.size,0)
 }
})


test('Express practice end action stays on the exact current coach and all navigation remains save gated',async()=>{
 const {expressRelaxPracticeCourseHref}=await import('../lib/coaching/express-relax-completion.mjs')
 const choose=native.slice(native.indexOf(' async function chooseEndAction('),native.indexOf(' // Stop publishes the final snapshot'))
 const make=new Function('active','phase','mini','locale','spec','personaId','nextLessonCoachId','expressRelaxPracticeCourseHref','reviewBeforeLeave','endBusyRef','setReviewPrompt','setEndSaving','setEndError','viewRef','flushNativeReviewedScope','accountId','pendingDraftWriters','sampleProtocol','flushPendingDraftWriter','recoverNativeDraftOutbox','appFetch','window','cancelSessionTypeSwitch',choose+';return chooseEndAction')
 for(const lang of ['ru','en','es']){
  const practice='/'+lang+'/app/daybook?program=express-relax&coachId=genie'
  const reports='/'+lang+'/app/daybook?program=express-relax&view=reports'
  for(const row of [
   {action:'exercises',mini:true,next:'genie',expected:practice},
   {action:'exercises',mini:true,next:null,expected:practice},
   {action:'daybook',mini:true,next:'genie',expected:reports},
   {action:'daybook',mini:true,next:null,expected:practice},
   {action:'daybook',mini:false,next:null,expected:'/'+lang+'/app/daybook'},
   {action:'exercises',mini:false,next:null,expected:null},
   {action:'exercises',mini:true,next:'genie',other:true,expected:null},
   {action:'exercises',mini:true,next:'genie',review:true,expected:null},
   {action:'exercises',mini:true,next:'genie',saveError:true,expected:null},
   {action:'exercises',mini:true,next:'genie',rawError:true,expected:null},
   {action:'exercises',mini:true,next:'genie',active:true,expected:null},
   {action:'exercises',mini:true,next:'genie',closing:true,expected:practice},
   {action:'exercises',mini:true,next:'genie',closing:true,replaceView:true,expected:null},
   {action:'exercises',mini:true,next:'genie',closing:true,activeAfterClose:true,expected:null}
  ]){
   const events=[],viewRef={current:{}},active={current:row.active?{}:null},spec={protocolCourseId:'express-relax',coachId:row.other?'mira':'genie'}
   let settleClose
   if(row.closing)viewRef.current.relayClosing=new Promise(resolve=>{settleClose=resolve})
   const fn=make(active,'ended',row.mini,lang,spec,'genie',row.next,expressRelaxPracticeCourseHref,()=>{events.push('review');return Boolean(row.review)},{current:false},()=>{},()=>{},v=>{if(v)events.push('error')},viewRef,async()=>{events.push('reviewed');return !row.saveError},'owner',new Set([{accountId:'owner',writer:{matches:()=>true}}]),{id:'session'},async()=>{events.push('draft');return true},async()=>{events.push('outbox');return {blocked:row.rawError?['pending']:[]}},()=>{}, {location:{assign:href=>events.push(href)}},()=>{})
   const navigating=fn(row.action)
   if(row.closing){
    await new Promise(resolve=>setImmediate(resolve))
    assert.deepEqual(events,['review','reviewed','draft','outbox'])
    if(row.replaceView)viewRef.current={}
    if(row.activeAfterClose)active.current={}
    events.push('relay-close');settleClose(true)
   }
   await navigating
   if(row.expected)assert.deepEqual(events,['review','reviewed','draft','outbox',...(row.closing?['relay-close']:[]),row.expected])
   else {assert.ok(!events.some(event=>event.startsWith('/')));if(row.review)assert.deepEqual(events,['review']);if(row.saveError)assert.deepEqual(events,['review','reviewed','error']);if(row.rawError)assert.deepEqual(events,['review','reviewed','draft','outbox','error']);if(row.active)assert.deepEqual(events,['review','reviewed','draft','outbox']);if(row.replaceView||row.activeAfterClose)assert.deepEqual(events,['review','reviewed','draft','outbox','relay-close'])}
  }
 }
})
