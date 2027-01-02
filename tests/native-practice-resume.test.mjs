import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {canResumeNativePractice,nativeGoAwayReady,canRetryNativeStartup,nativeRetryableProviderError,updateNativeResumeCheckpoint,canRetryDirectResume,createNativeRecoveryFence,nativeInterruptedContinueDecision} from '../lib/coaching/native-practice-resume.mjs'
const fixture={canResume:true,started:true,token:{token:'fixture'},resumeHandle:'fixture-handle',expiresAtMs:20000,reconnects:0}
test('bounded recovery requires original valid handle and lease',()=>{
 assert.equal(canResumeNativePractice(fixture,1000),true)
 for(const changes of [{canResume:false},{started:false},{token:null},{resumeHandle:null},{resumeHandle:'x'.repeat(8193)},{reconnects:4}])assert.equal(canResumeNativePractice({...fixture,...changes},1000),false)
 assert.equal(canResumeNativePractice(fixture,15001),false)
})
test('native reconnect preserves parked window and defers media until trusted resume',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(source,/if\(r\.parked\)return \/\/ reconnect only after a new trusted owner resume gesture/)
 assert.match(source,/if\(nativeWindow!==r\|\|r\.closed\|\|r\.earlyCompleted\|\|r\.parked\|\|!r\.view\)return/)
 assert.match(source,/r\.socketAttempted=true/)
 assert.match(source,/safeCode!==1008/)
 assert.match(source,/finishSocketFailure\(e\.code\)/)
 assert.match(source,/if\(r\.earlyCompleted\|\|r\.entryReady\|\|!r\.ready\|\|r\.parked/)
 assert.match(source,/if\(!r\.entrySaved\)\{void persistEntry\(r\);return\}/)
 assert.match(source,/if\(r\.started\)return/)
 assert.match(source,/continueConnection\(r\)/)
 assert.doesNotMatch(source,/localStorage|sessionStorage/)
})
test('occupied window precedes mint, administrator has no product quota, definitive rejection retires unused lease',()=>{
 const source=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const prepare=source.slice(source.indexOf('export async function prepareOwnerNativeDirectToken'))
 assert.ok(prepare.indexOf('await reserve(')>=0&&prepare.indexOf('await reserve(')<prepare.indexOf('await issueOwnerNativeDirectToken('))
 assert.doesNotMatch(prepare,/consumeRate|geminiLiveTokenQuota/)
 assert.match(prepare,/if\(error\?\.definitive===true&&definitiveCodes\.has\(error\.message\)\)\{\s*await retireRejected\(config,actor,grant\)\.catch\(\(\)=>\{\}\)/)
})

// Exercise the actual browser callbacks without credentials or network. Keep the
// existing source guards above; the changed code path must reject policy close.
test('socket error retains provider close evidence and never resumes a policy denial',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const section=source.slice(source.indexOf('const finishSocketFailure='),source.indexOf('  clearTimeout(r.setupTimer);r.setupTimer=setTimeout'))
 assert.ok(section.length>0)
 const install=new Function('r','opened','setupSent','current','socket','console','stop','interruptTransport','finishProviderWindow','reconnect','safeError','t','setTimeout','clearTimeout','canRetryNativeStartup',section)
 for(const [opened,setupSent,ready,code,started,expected] of [[false,false,false,1006,false,'socket'],[true,true,false,1006,false,'setup'],[true,true,false,1008,true,'provider'],[true,true,true,1008,true,'provider'],[true,true,true,1011,false,'provider'],[true,true,true,1006,true,'resume'],[false,false,false,0,false,'socket']]){
  let current=true,timer=null,reconnects=0,stopped=null,interruptions=0;const warnings=[],socket={}
  const r={ready,started,canResume:true,resumeHandle:'fixture-handle',expiresAtMs:Date.now()+60000}
  install(r,opened,setupSent,()=>current,socket,{warn:(...args)=>warnings.push(args)},(_r,_phase,kind,notice)=>{stopped={kind,notice};current=false},(_r,kind,notice)=>{interruptions++;stopped={kind,notice};current=false},()=>{throw Error('unexpected expiry')},()=>{reconnects++;current=false},(_t,kind)=>kind,{},fn=>{timer=fn;return 1},()=>{timer=null},canRetryNativeStartup)
  socket.onerror()
  assert.equal(stopped,null);assert.equal(reconnects,0);assert.equal(warnings.length,0);assert.equal(typeof timer,'function')
  const fallback=timer
  if(code)socket.onclose({code,reason:'sensitive provider detail'})
  else timer()
  assert.equal(reconnects,expected==='resume'?1:0)
  if(expected!=='resume')assert.equal(stopped.kind,expected)
  assert.equal(interruptions,started&&expected!=='resume'?1:0)
  assert.deepEqual(warnings,[['HH_NATIVE_FREE_SOCKET_CLOSE',ready?'LIVE':setupSent?'SETUP_SENT':opened?'OPEN':'CONNECT',code]])
  assert.doesNotMatch(JSON.stringify({warnings,stopped}),/sensitive provider detail|fixture-handle/)
  fallback();assert.equal(warnings.length,1)
 }
})

test('completed Mini cannot reconnect or greet, while valid open windows retain their existing entry path',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 // Execute the actual entry gates, including the reconnect transport cleanup.
 const gate=(name,params)=>{
  const lines=source.split('\n')
  const start=lines.findIndex(line=>line.trim().startsWith('function '+name+'('))
  assert.ok(start>=0)
  const prefix=lines.slice(start+1,start+(name==='reconnect'?4:2))
  if(name==='reconnect'){
   assert.equal(prefix[0].trim(),'preserveFinalNativeInput(r)')
   assert.equal(prefix[1].trim(),'r.duplex?.reset();r.bargeFence?.reset();r.player?.setVolume?.(1)')
  }
  const line=prefix.at(-1)
  assert.ok(line?.trim().startsWith('if(')&&line.trim().endsWith('return'))
  return new Function('preserveFinalNativeInput',...params,prefix.join('\n')+'\nreturn true').bind(null,r=>r.drain?.())
 }
 const connect=gate('connect',['r','nativeWindow'])
 const greet=gate('greet',['r'])
 const reconnect=gate('reconnect',['r'])
 const valid={closed:false,earlyCompleted:false,parked:false,view:{},ready:true,entryReady:false,socket:{readyState:1}}
 assert.equal(connect(valid,valid),true)
 assert.equal(greet(valid),true)
 assert.equal(reconnect(valid),true)
 for(const patch of [{closed:true},{parked:true},{view:null},{earlyCompleted:true}]){
  const r={...valid,...patch}
  assert.equal(connect(r,r),undefined)
 }
 assert.equal(connect(valid,{}),undefined)
 for(const patch of [{earlyCompleted:true},{parked:true},{entryReady:true},{ready:false},{socket:null}]){
  assert.equal(greet({...valid,...patch}),undefined)
 }
 const cleanup=[]
 assert.equal(reconnect({...valid,earlyCompleted:true,drain:()=>cleanup.push('final-input'),duplex:{reset:()=>cleanup.push('duplex')},bargeFence:{reset:()=>cleanup.push('fence')},player:{setVolume:value=>cleanup.push(value)}}),undefined)
 assert.deepEqual(cleanup,['final-input','duplex','fence',1])
})

test('initial closed socket can retry once with the exact original credential only',()=>{
 const socket={readyState:3},r={socket,token:{connectUntilMs:10000},expiresAtMs:20000,socketAttempted:true,startupRetries:0}
 for(const code of [1006,1011,1012,1013])assert.equal(canRetryNativeStartup(r,socket,code,1000),true)
 for(const code of [0,1000,1008,1009,1010,4403,4429])assert.equal(canRetryNativeStartup(r,socket,code,1000),false)
 for(const patch of [{started:true},{ready:true},{parked:true},{closed:true},{earlyCompleted:true},{startupRetries:1},{socketAttempted:false},{token:null},{socket:{readyState:3}}])assert.equal(canRetryNativeStartup({...r,...patch},socket,1006,1000),false)
 assert.equal(canRetryNativeStartup(r,socket,1006,8001),false)
 assert.equal(canRetryNativeStartup({...r,expiresAtMs:2500},socket,1006,1000),false)
 socket.readyState=2;assert.equal(canRetryNativeStartup(r,socket,1006,1000),false)
})
test('only explicit transient provider failures are eligible for a handle-based reconnect',()=>{
 for(const status of ['INTERNAL','UNAVAILABLE','DEADLINE_EXCEEDED'])assert.equal(nativeRetryableProviderError({status}),true)
 for(const status of ['PERMISSION_DENIED','RESOURCE_EXHAUSTED','INVALID_ARGUMENT','UNAUTHENTICATED','UNKNOWN'])assert.equal(nativeRetryableProviderError({status,code:503}),false)
 for(const code of [500,503,504])assert.equal(nativeRetryableProviderError({code}),true)
 for(const code of [400,401,403,429,502])assert.equal(nativeRetryableProviderError({code}),false)
 assert.equal(nativeRetryableProviderError(null),false)
})
test('native startup retry never mints a second credential; interrupted modal retains an available recheck',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')
 const retry=source.slice(source.indexOf('if(canRetryNativeStartup(r,socket,safeCode))'),source.indexOf('if(r.started&&r.canResume&&r.resumeHandle&&safeCode!==1008)'))
 assert.match(retry,/r\.startupRetries\+\+;r\.socket=null;r\.socketAttempted=false/)
 assert.match(retry,/connect\(r\)/)
 assert.doesNotMatch(retry,/fetch\(|start\(|mint|expiresAtMs\s*=/)
 assert.match(source,/interruptTransport\(r,kind,notice\)/)
 assert.match(source,/if\(!left\)\{clearInterval\(timer\);refreshWindow\(\)\}/)
 assert.match(modal,/data-native-recovery-recheck/)
 assert.match(modal,/data-native-recovery-wait/)
 assert.match(modal,/data-native-interruption-detail/)
})

test('GoAway waits for a quiet resumable checkpoint',()=>{
 const base={...fixture,ready:true,goAwayPending:true,inputGate:{},player:{}}
 assert.equal(nativeGoAwayReady(base,1000),true)
 for(const patch of [{goAwayPending:false},{ready:false},{parked:true},{earlyCompleted:true},{resumeHandle:null},{inputGate:{userSpeech:true}},{inputGate:{coachPending:true}},{inputGate:{playing:true}},{player:{playing:true}},{reconnects:4}])assert.equal(nativeGoAwayReady({...base,...patch},1000),false)
 assert.equal(nativeGoAwayReady(base,15001),false)
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(source,/if\(packet.goAway\)reconnect\(r\)/)
 assert.match(source,/r\.goAwayPending=true/)
 assert.match(source,/if\(nativeGoAwayReady\(r\)\)reconnect\(r\)/)
 assert.match(source,/if\(current\(\)&&!r.ready\)\{if\(resume&&canResumeNativePractice\(r\)\)reconnect\(r\)/)
})

test('temporary nonresumable turn preserves the last valid handle but cannot trigger planned handoff',()=>{
 const r={...fixture,ready:true,goAwayPending:true}
 updateNativeResumeCheckpoint(r,{resumable:true,resumeHandle:'previous'})
 assert.equal(r.resumeHandle,'previous')
 assert.equal(r.checkpointCurrent,true)
 updateNativeResumeCheckpoint(r,{resumable:false,resumeHandle:null})
 assert.equal(r.resumeHandle,'previous')
 assert.equal(r.checkpointCurrent,false)
 assert.equal(canResumeNativePractice(r,1000),true)
 assert.equal(nativeGoAwayReady(r,1000),false)
 updateNativeResumeCheckpoint(r,{resumable:null,resumeHandle:null})
 assert.equal(r.checkpointCurrent,false)
 updateNativeResumeCheckpoint(r,{resumable:true,resumeHandle:'fresh'})
 assert.equal(r.resumeHandle,'fresh')
 assert.equal(nativeGoAwayReady(r,1000),true)
 updateNativeResumeCheckpoint(r,{resumable:true,resumeHandle:'x'.repeat(8193)})
 assert.equal(r.resumeHandle,'fresh')
 assert.equal(r.checkpointCurrent,false)
})
test('ordinary direct handshake recovery is bounded and cannot reopen other transports',()=>{
 const r={resumeHandle:'handle',reconnects:1,liveToken:{expiresAt:new Date(30000).toISOString()},stream:{active:true}}
 assert.equal(canRetryDirectResume(r,{now:1000}),true)
 for(const patch of [{ended:true},{paused:true},{expressIntro:true},{claritySelection:true},{nativeAcquaintance:true},{resumeHandle:null},{resumeHandle:'x'.repeat(8193)},{reconnects:3},{stream:{active:false}},{liveToken:null}])assert.equal(canRetryDirectResume({...r,...patch},{now:1000}),false)
 assert.equal(canRetryDirectResume(r,{now:25001}),false)
 assert.equal(canRetryDirectResume(r,{now:1000,denied:true}),false)
 assert.equal(canRetryDirectResume(r,{now:1000,online:false}),false)
})
test('all retry paths reuse their original token and avoid counting offline time',()=>{
 const native=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const ordinary=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.match(native,/updateNativeResumeCheckpoint\(r,packet\)/)
 assert.match(native,/if\(navigator\.onLine===false\)\{r\.reconnectTimer=setTimeout\(attempt,1000\);return\}\s*r\.reconnects\+\+;connect\(r,true\)/)
 assert.match(native,/const resumedEarlier=resume&&r\.checkpointCurrent===false/)
 const helper=ordinary.slice(ordinary.indexOf('  function retryDirectHandshake('),ordinary.indexOf('  function connect(r,token'))
 assert.match(helper,/canRetryDirectResume/)
 assert.match(helper,/r\.ready=false;r\.socket=null/)
 assert.match(helper,/scheduleReconnect\(r\)/)
 assert.doesNotMatch(helper,/getToken\(|fetch\(|getUserMedia/)
 assert.match(ordinary,/else if\(resume\)retryDirectHandshake\(r,socket\)/)
})


test('trusted native pause continuation emits exactly one coach turn, even after setup reconnect',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const from=source.indexOf(' function continueConnection(r){'),to=source.indexOf(' function stopForNativeDraftLimit(',from)
 assert.ok(from>=0&&to>from)
 const calls=[],cue={clientContent:{turns:[{role:'user',parts:[{text:'APPLICATION CONTINUATION EVENT'}]}],turnComplete:true}}
 const run=new Function('greet','nativePendingChoiceAction','navigationChoiceNotice','geminiLiveContinueMessage','publish','interruptTransport',source.slice(from,to)+'\nreturn continueConnection').call(null,()=>calls.push('greet'),()=> 'wait',()=>calls.push('choice'),()=>cue,(_r,value)=>calls.push(value.phase),()=>calls.push('error'))
 const make=patch=>({started:true,entryReady:true,ready:true,parked:false,pauseGeneration:3,pendingParkedContinuation:3,inputGate:{beginCoachTurn:()=>calls.push('coach-turn')},socket:{readyState:1,send:raw=>calls.push(JSON.parse(raw))},...patch})
 const r=make({ready:false,socket:null})
 run(r);assert.deepEqual(calls,[]);assert.equal(r.pendingParkedContinuation,3)
 r.ready=true;r.socket=make().socket;run(r);run(r)
 assert.deepEqual(calls,['coach-turn',cue,'thinking']);assert.equal(r.pendingParkedContinuation,null)
 for(const patch of [{parked:true},{closed:true},{earlyCompleted:true},{pendingParkedContinuation:null},{pauseGeneration:4},{pendingParkedContinuation:undefined,pauseGeneration:undefined},{pendingRecovery:{}}]){
  calls.length=0;run(make(patch));assert.deepEqual(calls,[])
 }
 const resume=source.slice(source.indexOf(' async function resumeParked('),source.indexOf(' function toggleReview('))
 assert.match(resume,/if\(trusted!==true/)
 assert.match(resume,/if\(!restoredPractice&&r\.entryReady&&!r\.pendingRecovery\)r\.pendingParkedContinuation=generation/)
 assert.ok(resume.indexOf('await bounded(audioReady)')>=0&&resume.indexOf('await bounded(audioReady)')<resume.indexOf('r.pendingParkedContinuation=generation'))
 assert.match(source,/r\.pauseGeneration=\(r\.pauseGeneration\|\|0\)\+1;r\.pendingParkedContinuation=null/)
})

test('ordinary paused Live sends the existing continuation cue once and never talks over a real turn',()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const from=source.indexOf('  function sendParkedWelcome(r){'),to=source.indexOf('  function interrupt(){',from)
 assert.ok(from>=0&&to>from)
 const calls=[],cue={clientContent:{turns:[{role:'user',parts:[{text:'APPLICATION CONTINUATION EVENT'}]}],turnComplete:true}}
 const run=new Function('sendSocket','geminiLiveContinueMessage','failPausedResume','phaseChange',source.slice(from,to)+'\nreturn sendParkedWelcome').call(null,(_r,p)=>{calls.push(p);return true},()=>cue,()=>calls.push('error'),phase=>calls.push(phase))
 const make=patch=>({parkedWelcomePending:true,ready:true,introSent:true,paused:false,socket:{readyState:1},replyWatch:{touch:()=>calls.push('watch')},...patch})
 const r=make({ready:false,socket:null})
 assert.equal(run(r),false);assert.equal(r.parkedWelcomePending,true)
 r.ready=true;r.socket={readyState:1};assert.equal(run(r),true);assert.equal(run(r),false)
 assert.deepEqual(calls,[cue,'thinking','watch']);assert.equal(r.lastAssistantTurnFinished,false)
 for(const patch of [{paused:true},{ended:true},{introSent:false},{resumePending:true},{resumeAfterDrain:true},{reconnectTimer:1},{parkedWelcomePending:false},{humanTurnPending:true},{speaking:true},{player:{playing:true}},{pendingAudio:['pcm']},{awaitingBargeReply:true}]){
  calls.length=0;assert.equal(run(make(patch)),false);assert.deepEqual(calls,[])
 }
 assert.match(source,/r\.parkedWelcomePending=r\.introSent===true&&!r\.humanTurnPending/)
 assert.match(source,/if\(r\.parkedWelcomePending\)sendParkedWelcome\(r\)/)
 assert.match(source,/r\.pauseEpoch=\(r\.pauseEpoch\|\|0\)\+1\s*r\.parkedWelcomePending=false/)
})

test('explicit interruption Continue requires exact retained attempt, never restarts or chooses another protocol',()=>{
 const fence=createNativeRecoveryFence(),scope={accountId:'owner',personaId:'harry',locale:'ru',program:'anti-stress',courseSessionId:'mini',captureSpec:{version:'v1',releaseId:'r1'}}
 fence.setAccount('owner');fence.remember(scope,'attempt-a')
 const recovery={kind:'resume',entry:{id:'attempt-a',revision:3},cursor:'f2',releaseId:'r1',scenarioReleaseId:'s1',remaining:180}
 assert.equal(fence.expected(scope),'attempt-a')
 assert.equal(fence.expected({...scope,accountId:'other'}),null)
 assert.equal(fence.expected({...scope,personaId:'mira'}),null)
 assert.deepEqual(nativeInterruptedContinueDecision(recovery,[fence.expected(scope)]),{action:'continue',id:'attempt-a',revision:3,cursor:'f2',releaseId:'r1',scenarioReleaseId:'s1',remaining:180})
 for(const ids of [[],[null],['attempt-b'],['attempt-a','attempt-b']])assert.equal(nativeInterruptedContinueDecision(recovery,ids),null)
 for(const patch of [{kind:'closed'},{kind:'new'},{entry:{id:'attempt-b'}},{remaining:0},{remaining:null}])assert.equal(nativeInterruptedContinueDecision({...recovery,...patch},['attempt-a']),null)
 fence.setAccount('other');assert.equal(fence.expected(scope),null)
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(source,/onResume=\{e=>void start\(e\.nativeEvent\.isTrusted,topic,null,false,true\)\}/)
 const lookup=source.indexOf('if(continueInterrupted){'),navigation=source.indexOf("if(recovery.kind==='resume'&&!decision)",lookup)
 assert.ok(lookup>=0&&navigation>lookup)
 assert.match(source.slice(lookup,navigation),/decision=nativeInterruptedContinueDecision\(recovery,expectedIds\)/)
 assert.match(source.slice(lookup,navigation),/!decision\|\|!matchesRecoveryFence\(recovery\)/)
 assert.match(source,/confirmedOnScreen:r\.interruptedContinue===true/)
 const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')
 assert.match(modal,/canContinue&&voiceNotice/)
})
test('warm resume cue can return to exactly one known unresolved question without exporting its text',async()=>{
 const {geminiLiveContinueMessage}=await import('../lib/coaching/gemini-live-transport.mjs')
 const msg=opts=>geminiLiveContinueMessage(opts).clientContent.turns[0].parts[0].text
 assert.match(msg({sameConversation:true,repeatPendingQuestion:true}),/last unanswered substantive question/)
 assert.match(msg({sameConversation:true,repeatPendingQuestion:true}),/Do not invent an earlier question/)
 assert.doesNotMatch(msg({sameConversation:false,repeatPendingQuestion:true}),/last unanswered substantive question/)
 assert.doesNotMatch(msg({sameConversation:true,repeatPendingQuestion:false}),/last unanswered substantive question/)
 assert.match(msg(),/PHASE_ZERO_CLOSED=1/)
 assert.match(msg(),/still-required work or practice permission/)
})

// The presentation's trusted Chat click must not disappear if the previous
// conversation completes just before start() sees it. Execute the exact
// previous-window branch and the real server-readiness gate, without media.
test('one trusted next-coach entry retires only an already completed previous window and waits for authoritative admission',async()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const offer=source.slice(source.indexOf(' function offerPrevious(r){'),source.indexOf(' function endPrevious(){'))
 const prefix=source.slice(source.indexOf(' async function start(trusted,'),source.indexOf('  const primed=playback?.take()'))
 const readiness=source.slice(source.indexOf('const verified=await readiness;'),source.indexOf('// The account-scoped preference read'))
 assert.ok(offer&&prefix&&readiness)
 const {canEndPreviousNativeWindow,nativeVoiceWaitSeconds}=await import('../lib/coaching/native-voice-window.mjs')
 const run=new Function('scenario','canEndPreviousNativeWindow','nativeVoiceWaitSeconds',`
   const {trusted=true,completed=true,confirmed=false,ownership='mine',busy=false,available=true,matching=false,replace=false,refreshOnStop=false}=scenario
   const calls=[],accountId='mine',personaId='carmen',locale='ru',program='anti-stress',topic='mini',handoff=null,ids=['mini']
   const document={visibilityState:'visible'},deferredSessionSwitchRef={current:null},endBusyRef={current:false}
   const viewRef={current:{}},active={current:null},switchRef={current:null},waitRef={current:null}
   const ready={available,model:'gemini-3.1-flash-live-preview',voiceWindow:{busy:scenario.unknown?undefined:busy}}
   const readinessRef={current:Promise.resolve({available:false,voiceWindow:{busy:true}})}
   const refreshWindow=()=>{calls.push('read');readinessRef.current=Promise.resolve(ready)}
   const previous={accountId:ownership,earlyCompleted:completed,completionGate:{confirmed:()=>confirmed},parked:true,
     stop(){calls.push('close');nativeWindow=replace?{accountId:'mine'}:null;if(refreshOnStop)refreshWindow()},
     resume(){calls.push('resume')}}
   let nativeWindow=previous
   const retireExpiredPrevious=()=>false,matchesWindow=()=>matching
   const attachView=()=>calls.push('attach'),setSwitchTarget=value=>{if(value)calls.push('choice')},setNotice=()=>{},busyLabel='busy'
   const checkingWindow=false,capability=null,performance={now:()=>1},closedReview=null,choice=null
   const reviewBeforeLeave=()=>false,setReviewPrompt=()=>{},skillPreference={status:'ready',busy:false}
   const current=()=>true,stop=(_r,phase)=>calls.push(phase),r={},safeError=(_t,code)=>code,t={}
   ${offer}
   ${prefix}
   ${readiness}
   calls.push('admitted')
   }
   return start(trusted,topic,null,true).then(()=>calls)
 `)
 const cases=[
  [{},['close','read','admitted']],
  [{refreshOnStop:true},['close','read','admitted']],
  [{completed:false,confirmed:true},['close','read','admitted']],
  [{busy:true},['close','read','idle']],
  [{unknown:true},['close','read','idle']],
  [{available:false},['close','read','error']],
  [{completed:false},['choice']],
  [{ownership:'foreign'},[]],
  [{trusted:false},[]],
  [{matching:true},['attach','resume']],
  [{replace:true},['close']],
 ]
 for(const [scenario,expected] of cases)assert.deepEqual(await run(scenario,canEndPreviousNativeWindow,nativeVoiceWaitSeconds),expected,JSON.stringify(scenario))
})
