import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nativeMiniFarewell} from '../lib/coaching/native-mini-farewell.mjs'
import {DEEP_REST_RELEASE,isDeepRestSpec,deepRestCloseAllowed} from '../lib/coaching/express-deep-rest.mjs'
import {nativeProtocolReviewState} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'

const native=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')

test('native hangup and natural end share the same completion flow',()=>{
 assert.match(native,/onClick=\{\(\)=>\{if\(active\.current\)stop\(active\.current\);else if\(switchOpen\)endPrevious\(\)\}\}/)
 assert.match(native,/if\(r\.attemptClock\.exhausted\(performance\.now\(\)\)\)\{finishProviderWindow\(r\);return\}/)
 assert.match(native,/r\.timer=setTimeout\(\(\)=>finishProviderWindow\(r\)/)
 assert.match(native,/if\(!r\.attemptClock\?\.exhausted\(performance\.now\(\)\)\)interruptTransport\(r\)\s*else if\(isDeepRestSpec\(r\.captureSpec\)&&!deepRestCloseAllowed/)
 assert.match(native,/endActionsOpen:setEndActionsOpen/)
 assert.match(native,/\(phase==='ended'\|\|phase==='paused'\|\|phase==='error'\)&&endActionsOpen&&<MyCoachEarlyExit[^\n]+nativeEnd/)
 assert.match(native,/data-native-reopen-end-actions/)
})

test('review and empty protocol notices take precedence over the native end menu',()=>{
 const body=native.slice(native.indexOf(' function stop(r,'),native.indexOf(' // A failed voice connection'))
 const row={fieldId:'field',status:'candidate',value:'synthetic answer'}
 const cases=[
  {next:'ended',rows:[row],reviewed:[row],elapsed:150,protocolOpen:undefined,menu:true},
  {next:'ended',rows:[row],reviewed:[],elapsed:150,protocolOpen:true,menu:false},
  {next:'ended',rows:[row],reviewed:[],excluded:[row],elapsed:150,protocolOpen:undefined,menu:true},
  {next:'ended',rows:[row],reviewed:[row],deleted:true,elapsed:150,protocolOpen:undefined,menu:true},
  {next:'ended',rows:[],reviewed:[],elapsed:150,protocolOpen:true,menu:false},
  {next:'error',rows:[],reviewed:[],elapsed:150,recoverable:true,protocolOpen:true,menu:true},
  {next:'idle',rows:[],reviewed:[],elapsed:0,protocolOpen:true,menu:false},
 ]
 for(const {next,rows,reviewed,excluded=[],deleted=false,elapsed,recoverable,protocolOpen,menu} of cases){
  const snapshot={rows},presentation={}
  const attempt={entryReady:true,protocolCapture:{snapshot:()=>snapshot},reviewedSave:{status:()=>({reviewed,excluded,deleted}),flush:()=>true}}
  const stop=new Function('nativeWindow','pauseAttempt','reviewedPresentation','elapsedVoice','publish','clean','nativeProtocolReviewState',body+';return stop')(
   attempt,()=>{},(_attempt,captured)=>captured,()=>elapsed,(_attempt,patch)=>Object.assign(presentation,patch),()=>{},nativeProtocolReviewState
  )
  stop(attempt,next,null,null,recoverable)
  assert.deepEqual(presentation.sampleProtocol,snapshot)
  assert.equal(presentation.protocolOpen,protocolOpen)
  assert.equal(presentation.endActionsOpen,menu)
 }
 assert.match(native,/role="alert" data-native-empty-protocol/)
})

test('parking opens a distinct pause dialog and a new attempt clears it',()=>{
 const park=native.slice(native.indexOf(' function park(r)'),native.indexOf(' async function persistEntry(r)'))
 assert.match(park,/stop\(r,'idle'\)/)
 assert.match(park,/phase:'paused'/)
 assert.match(park,/phase:'paused',endActionsOpen:true/)
 assert.match(park,/r\.pauseTimer=setTimeout\(/)
 assert.match(native,/r\.parked=false;clearTimeout\(r\.pauseTimer\)/)
 assert.match(native,/onResume=\{e=>void start\(e\.nativeEvent\.isTrusted\)\}/)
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
 assert.match(native,/switch:'\/'\+lang\+'\/my-coach',daybook:'\/'\+lang\+'\/app\/daybook',exit:'\/'\+lang/)
 assert.ok(native.indexOf('await flushNativeReviewedScope(accountId,spec)',native.indexOf('async function chooseEndAction'))<native.indexOf('window.location.assign(href)',native.indexOf('async function chooseEndAction')))
})

// A provider lease expiring before the logical session ends is an interruption, not completion.
test('provider expiry preserves an unfinished attempt while a completed clock may end normally',()=>{
 const body=native.slice(native.indexOf('function finishProviderWindow(r)'),native.indexOf('function releaseCapture(r)'))
 const finish=new Function('nativeInterruptedAttemptId','performance','interruptTransport','stop','console','isDeepRestSpec','deepRestCloseAllowed','ru',body+';return finishProviderWindow')
 for(const [id,exhausted,expected] of [['attempt',false,'interrupted'],['attempt',true,'ended'],[null,false,'interrupted']]){
  const events=[]
  const attemptClock={elapsed:()=>exhausted?300:245,remaining:()=>exhausted?0:55,exhausted:()=>exhausted}
  finish(()=>id,{now:()=>1000},()=>events.push('interrupted'),()=>events.push('ended'),{info(){}},isDeepRestSpec,deepRestCloseAllowed,false)({attemptClock})
  assert.deepEqual(events,[expected])
 }
 for(const ready of [false,true]){
  const events=[],captureSpec={releaseId:DEEP_REST_RELEASE,coachId:'mira',locale:'en'},rows=ready?[{fieldId:'practice_followup',status:'candidate',value:'Finish'}]:[]
  const attemptClock={elapsed:()=>300,remaining:()=>0,exhausted:()=>true}
  finish(()=>null,{now:()=>1000},()=>events.push('interrupted'),(_r,next='ended')=>events.push(next),{info(){}},isDeepRestSpec,deepRestCloseAllowed,false)({attemptClock,captureSpec,protocolCapture:{snapshot:()=>({rows}),checkpointCursor:()=>ready?'complete':'practice_followup'}})
  assert.deepEqual(events,[ready?'ended':'error'])
 }
})


test('Mini recognizes a completed farewell but never a question, quoted example or rejected caption',()=>{
 for(const [locale,text,expected] of [["ru","Спасибо, что уделили время на этот отдых. Хорошего дня!",true],["ru","До свидания.",true],["ru","Наша практика завершена. Берегите себя!",true],["en","Thank you for taking this time. Have a good day!",true],["en","Goodbye.",true],["ru","Хорошего дня?",false],["ru","Представьте, что кто-то говорит: «Хорошего дня!»",false],["ru","Спасибо. Хотите продолжить?",false],["ru","Хорошего дня! Теперь начнем упражнение.",false],["ru","Визуализируйте солнечное утро. Хорошего дня!",false],["en","Imagine someone says \"Have a good day!\"",false],["en","Thank you. Shall we start again?",false]])assert.equal(nativeMiniFarewell([{role:'coach',text}],locale),expected,text)
 assert.equal(nativeMiniFarewell([{role:'client',text:'Хорошего дня!'}],'ru'),false)
 assert.equal(nativeMiniFarewell([{role:'coach',text:'Хорошего дня!',rejected:true}],'ru'),false)
 assert.equal(nativeMiniFarewell([],'ru'),false)
})

test('early Mini finish retires the socket once and drains queued farewell audio',()=>{
 const body=native.slice(native.indexOf(' function finishMiniFarewell(r)'),native.indexOf(' function park(r)'))
 for(const playing of [true,false]){
  const events=[]
  const r={socket:{close:()=>events.push('closed')},ready:true,closed:false,resumeHandle:'resume',interval:1,reconnectTimer:2,setupTimer:3,socketErrorTimer:4,practicePacer:{reset:()=>events.push('pacer')},player:{playing}}
  const finish=new Function('nativeWindow','clearInterval','clearTimeout','releaseCapture','publish','stop',body+';return finishMiniFarewell')(r,()=>events.push('interval'),()=>events.push('timer'),()=>events.push('mic'),()=>events.push('publish'),()=>events.push('ended'))
  finish(r);finish(r)
  assert.equal(r.earlyCompleted,true);assert.equal(r.ready,false);assert.equal(r.socket,null);assert.equal(r.resumeHandle,null)
  assert.equal(events.filter(x=>x==='closed').length,1)
  assert.ok(events.includes('mic'));assert.ok(events.includes('interval'));assert.ok(events.includes('pacer'))
  assert.equal(events.includes('ended'),!playing)
 }
 assert.match(native,/onEnd:\(\)=>\{if\(current\(\)\)\{if\(r\.earlyCompleted\)\{stop\(r\);return\}/)
 assert.match(native,/const tick=\(\)=>\{if\(current\(\)&&!r\.earlyCompleted\)/)
 assert.match(native,/function reconnect\(r\)\{\s*r\.duplex\?\.reset\(\);r\.bargeFence\?\.reset\(\);r\.player\?\.setVolume\?\.\(1\)\s*if\(r\.earlyCompleted\)return\s*if\(!canResumeNativePractice\(r\)\)/)
 assert.match(native,/nativeMiniFarewell\(captionRows,r\.locale\)&&deepRestCloseAllowed\(r\.captureSpec,[^\n]+\)\)\{finishMiniFarewell\(r\);return\}\s*if\(nativeGoAwayReady\(r\)\)reconnect\(r\)/)
})

test('native Express end modal reuses the next coach portrait card and flushes before continuation',()=>{
 const card=readFileSync(new URL('../components/express-relax-completion.jsx',import.meta.url),'utf8')
 assert.match(native,/nextLessonCoachId=phase==='ended'&&mini&&spec\?\.compactExpress===true&&spec\.protocolCourseId==='express-relax'&&spec\.coachId===personaId&&expressRelaxCompletionTarget\(locale,personaId\)&&\(!isDeepRestSpec\(spec\)\|\|sampleProtocol\?\.rows\?\.some\([^\n]+\)\)\?personaId:null/)
 assert.match(native,/nativeEnd nextLessonCoachId=\{nextLessonCoachId\}/)
 assert.match(modal,/const expressModal=!canContinue&&Boolean\(nextLessonCoachId\)/)
 assert.match(modal,/expressModal&&\(expressFeedback\|\|<ExpressRelaxNextLesson[^\n]+busy=\{saving\} compact onContinue=\{\(\)=>onChoice\('next-lesson'\)\}/)
 assert.match(native,/action==='next-lesson'\?\(nextLessonCoachId\?expressRelaxCompletionTarget\(lang,nextLessonCoachId\)\?\.href:null\)/)
 const choose=native.slice(native.indexOf('async function chooseEndAction'),native.indexOf('useImperativeHandle(ref,()=>'))
 assert.ok(choose.indexOf('await flushNativeReviewedScope(accountId,spec)')<choose.indexOf('window.location.assign(href)'))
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
 assert.ok(card.includes('!compact&&<><a className={styles.secondary}'))
 for(const action of ['exercises','cabinet']){assert.ok(modal.includes('data-native-end-'+action));assert.ok(native.includes("action==='"+action+"'?(nextLessonCoachId?"))}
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
