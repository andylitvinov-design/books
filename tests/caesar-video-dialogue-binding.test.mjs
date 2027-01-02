import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bindCaesarOutput,reviewedCaesarOutput} from '../lib/coaching/caesar-video-dialogue-binding.mjs'

test('unreviewed, foreign or revoked audio cannot reach the video renderer',()=>{
  const source={personaId:'caesar',accountId:'account-A',protocolId:'protocol-A',
    isApproved:()=>true,subscribeReviewedAssistantPcm:callbacks=>{sink=callbacks;return ()=>{unsubscribed++}}}
  let sink,unsubscribed=0,active=true,scheduled=0,cleared=0,stopped=0,later
  const scope={accountId:'account-A',protocolId:'protocol-A',isCurrent:()=>active}
  const layer={schedule(_samples,_start,_ctx,allowed){scheduled++;later=allowed},clear(){cleared++},stop(){stopped++}}
  for(const foreign of [null,{}, {...source,personaId:'max'}, {...source,accountId:'account-B'},
    {...source,protocolId:'protocol-B'},{...source,isApproved:()=>false}]){
    assert.equal(reviewedCaesarOutput(foreign,scope.accountId,scope.protocolId),false)
    assert.equal(bindCaesarOutput(foreign,layer,scope),null)
  }
  const detach=bindCaesarOutput(source,layer,scope)
  const samples=new Float32Array([0,0.2])
  sink.output(samples,0,{})
  assert.equal(scheduled,1);assert.equal(later(),true)
  active=false
  assert.equal(later(),false);sink.output(samples,0,{});assert.equal(scheduled,1)
  active=true;sink.revoked()
  assert.equal(later(),false);sink.output(samples,0,{});assert.equal(scheduled,1)
  detach();assert.equal(unsubscribed,1);assert.ok(cleared>=1);assert.ok(stopped>=1)
})

test('Caesar entry, existing sign-in and shared host are connected without starting the microphone or minting on click',()=>{
  const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
  const greeting=read('components/my-coach-greeting-gate.jsx')
  const host=read('components/my-coach-live-dialogue.jsx')
  const gemini=read('components/my-coach-gemini-live.jsx')
  const entry=read('components/caesar-video-layer.jsx')
  const check=host.slice(host.indexOf('async function requestCaesarVideo()'),host.indexOf('const speakerLabel=',host.indexOf('async function requestCaesarVideo()')))
  assert.match(greeting,/<CaesarVideoEntry[\s\S]*?gate\.begin\(\{id:'caesar-video',locale:lang\}\)/)
  assert.match(entry,/if\(personaId!=='caesar'/)
  assert.match(check,/requestStatus\(\)/);assert.doesNotMatch(check,/requestStart|getUserMedia|sessionToken/)
  assert.match(host,/<CaesarVideoLayer ref=\{caesarVideo\}/)
  assert.doesNotMatch(gemini,/X-HH-Caesar-Video-Session|propsRef\.current\.caesarVideoBinding/)
  assert.match(gemini,/!nativeMini&&!nativeAcquaintance&&!caesarVideoBinding&&personaId==='caesar'/)
  assert.doesNotMatch(gemini,/onScheduledPcm:[^\n]*caesarVideoBinding/)
  assert.match(host,/reviewedCaesarAudio=null/)
  assert.match(host,/liveVoiceSelected&&liveVoiceReady\?<MyCoachGeminiLive/)
  assert.match(entry,/\},\[available,identity,locale,motionTicket\]\)/)
})

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const selectedFunction=(source,first,last,name,scope)=>{
 const start=source.indexOf(first),end=source.indexOf(last,start)
 assert.ok(start>=0&&end>start,'Expected the actual existing '+name+' body')
 return new Function(...Object.keys(scope),source.slice(start,end)+'\nreturn '+name)(...Object.values(scope))
}
const defer=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}}
const reviewed=()=>({personaId:'caesar',accountId:'owner-A',protocolId:'protocol-A',
 isApproved:()=>true,subscribeReviewedAssistantPcm:()=>()=>{}})
function prepareVideoRequest(overrides={},getStatus=async()=>({approvedForConsent:true})){
 const calls={status:0,mint:0,mic:0,fetch:0,choices:[],sessions:[],notices:[]}
 const intro=Symbol('existing-owner-S00')
 const scope={
  caesarRequest:{current:0},conversationLang:'en',personaId:'caesar',caesarOwner:'owner-A',
  protocolOwnerRef:{current:'owner-A'},reviewedCaesarAudio:reviewed(),
  clarityDay:null,businessRunId:null,courseRunId:null,selectedCourseId:'ordinary',
  ANTI_STRESS_SESSION_IDS:['anti_stress_relief'],goalTopic:null,INTRODUCTORY_COACH_SESSION_ID:intro,
  setCaesarNotice:value=>calls.notices.push(value),
  setCaesarChoice:value=>calls.choices.push(value),
  offerFreshSession:value=>calls.sessions.push(value),
  createCaesarVideoHttp:()=>({
   requestStatus:async()=>{calls.status++;return getStatus()},
   requestStart:()=>{calls.mint++;throw Error('No mint from entry')},
  }),
  navigator:{mediaDevices:{getUserMedia(){calls.mic++;throw Error('No microphone from entry')}}},
  fetch(){calls.fetch++;throw Error('No alternate request from entry')},
  ...overrides,
 }
 const run=selectedFunction(read('components/my-coach-live-dialogue.jsx'),
  '  async function requestCaesarVideo(){','\n  const portraitCaption=','requestCaesarVideo',scope)
 return {run,scope,calls,intro}
}
test('actual Caesar preparation requires current reviewed source and opens only existing owner S00',async()=>{
 const invalid=[
  {personaId:'mira'},{caesarOwner:null},{protocolOwnerRef:{current:'owner-B'}},
  {reviewedCaesarAudio:null},{reviewedCaesarAudio:{...reviewed(),personaId:'max'}},
  {reviewedCaesarAudio:{...reviewed(),accountId:'owner-B'}},
  {reviewedCaesarAudio:{...reviewed(),isApproved:()=>false}},
  {reviewedCaesarAudio:{...reviewed(),isApproved:()=>{throw Error('revoked')}}},
  {reviewedCaesarAudio:{...reviewed(),subscribeReviewedAssistantPcm:null}},
  {clarityDay:1},{businessRunId:'bound-business'},{courseRunId:'bound-course'},
  {selectedCourseId:'anti_stress_relief'},
 ]
 for(const values of invalid){
  const f=prepareVideoRequest(values)
  await f.run()
  assert.deepEqual(f.calls.choices,[])
  assert.deepEqual(f.calls.sessions,[])
  assert.equal(f.calls.mint,0);assert.equal(f.calls.mic,0);assert.equal(f.calls.fetch,0)
  assert.ok(f.calls.status<=1,'No status retry or provider request')
 }
 for(const getStatus of [async()=>({approvedForConsent:false}),async()=>null,async()=>{throw Error('unavailable')}]){
  const f=prepareVideoRequest({},getStatus);await f.run()
  assert.deepEqual(f.calls.sessions,[]);assert.equal(f.calls.mint,0)
  assert.equal(f.calls.notices.at(-1),'Live video is unavailable for this conversation.')
 }
 const yes=prepareVideoRequest()
 await yes.run()
 assert.deepEqual(yes.calls.choices,[{owner:'owner-A'}])
 assert.equal(yes.calls.sessions.length,1);assert.equal(yes.calls.sessions[0],yes.intro)
 assert.equal(yes.calls.status,1)
 assert.equal(yes.calls.mint,0);assert.equal(yes.calls.mic,0);assert.equal(yes.calls.fetch,0)
 for(const [conversationLang,expected] of [
  ['ru','Видео для этой беседы сейчас недоступно.'],
  ['es','El vídeo no está disponible para esta conversación.'],
 ]){
  const f=prepareVideoRequest({conversationLang,reviewedCaesarAudio:null})
  await f.run();assert.equal(f.calls.notices.at(-1),expected)
 }
})
test('late identity changes, revoked review and superseded entry cannot open Caesar S00',async()=>{
 for(const change of [
  f=>{f.scope.protocolOwnerRef.current='owner-B'},
  f=>{f.scope.caesarRequest.current++},
  f=>{f.scope.reviewedCaesarAudio.isApproved=()=>false},
 ]){
  const pending=defer(),f=prepareVideoRequest({},()=>pending.promise)
  const running=f.run();change(f);pending.resolve({approvedForConsent:true});await running
  assert.deepEqual(f.calls.choices,[]);assert.deepEqual(f.calls.sessions,[])
  assert.equal(f.calls.status,1);assert.equal(f.calls.mint,0);assert.equal(f.calls.mic,0)
 }
})
test('actual mount gate defaults closed and binds only the current owner protocol after S00',()=>{
 const host=read('components/my-coach-live-dialogue.jsx')
 const start=host.indexOf('  const caesarBound=')+'  const caesarBound='.length
 const end=host.indexOf('\n  useEffect',start)
 assert.ok(start>0&&end>start)
 const parameters=['greetingAccepted','personaId','caesarChoice','caesarOwner','caesarProtocol','reviewedCaesarAudio','reviewedCaesarOutput']
 const bound=new Function(...parameters,'return ('+host.slice(start,end)+')')
 const good=[true,'caesar',{owner:'owner-A'},'owner-A','protocol-A',reviewed(),reviewedCaesarOutput]
 assert.equal(bound(...good),true)
 for(const [index,value] of [
  [0,false],[1,'mira'],[2,null],[2,{owner:'owner-B'}],[3,null],[4,null],[4,'protocol-B'],
  [5,null],[5,{}],[5,{...reviewed(),accountId:'owner-B'}],[5,{...reviewed(),isApproved:()=>false}],
 ]){
  const args=[...good];args[index]=value;assert.equal(bound(...args),false)
 }
})
test('actual layer Start requires explicit consent and current visible identity; late readiness never starts a microphone',async()=>{
 const entry=read('components/caesar-video-layer.jsx')
 function fixture({consent=true,available=true,hidden=false,pending=null,connected=true,state='playing',missing=false}={}){
  const calls={starts:[],ready:0,mic:0}
  const adapter={start:async body=>{calls.starts.push(body);return pending?pending.promise:connected},getState:()=>state}
  const scope={consent,latest:{current:{available,onReady:()=>calls.ready++}},session:{current:missing?null:adapter},
   document:{hidden},navigator:{mediaDevices:{getUserMedia(){calls.mic++;throw Error('No implicit microphone')}}}}
  const start=selectedFunction(entry,'  async function start(){','\n  const active=','start',scope)
  return {start,scope,calls,adapter}
 }
 for(const options of [{consent:false},{available:false},{hidden:true},{missing:true}]){
  const f=fixture(options);await f.start()
  assert.deepEqual(f.calls.starts,[]);assert.equal(f.calls.ready,0);assert.equal(f.calls.mic,0)
 }
 const yes=fixture();await yes.start()
 assert.deepEqual(yes.calls.starts,[{consent:true}]);assert.equal(yes.calls.ready,1);assert.equal(yes.calls.mic,0)
 for(const options of [{connected:false},{state:'unconfirmed'}]){
  const f=fixture(options);await f.start()
  assert.equal(f.calls.ready,0);assert.equal(f.calls.mic,0)
 }
 const pending=defer(),late=fixture({pending})
 const running=late.start();late.scope.session.current=null;pending.resolve(true);await running
 assert.deepEqual(late.calls.starts,[{consent:true}]);assert.equal(late.calls.ready,0);assert.equal(late.calls.mic,0)
})

test('Smart Start, Tarot and any registered native topic require an exact active reviewed Caesar run',()=>{
 const host=read('components/anti-stress-native-rehearsal.jsx')
 const start=host.indexOf('const caesarEligible=')+'const caesarEligible='.length
 const end=host.indexOf('\n const caesarBound=',start)
 assert.ok(start>0&&end>start)
 const gate=new Function('topic','personaId','running','caesarRun','viewRef','accountId','locale','reviewedCaesarAudio','reviewedCaesarOutput','ownerSimliEligible','outputMuted','return '+host.slice(start,end))
 const view={},source=reviewed(),run={view,accountId:'owner-A',videoProtocolId:'protocol-A',courseSessionId:'mini',personaId:'caesar',locale:'en',entryReady:true,started:true,ready:true,closed:false,parked:false}
 const good=['mini','caesar',true,run,{current:view},'owner-A','en',source,reviewedCaesarOutput,false,false]
 assert.equal(gate(...good),true)
 for(const topic of ['smart_start','anti_stress_mini','module_tarot_session_v1','new_year','registered_future_scenario']){
  const args=[...good];args[0]=topic;args[3]={...run,courseSessionId:topic}
  assert.equal(gate(...args),true)
  for(const change of [{entryReady:false},{earlyCompleted:true},{locale:'ru'},{personaId:'mira'},{courseSessionId:'wrong'}]){
   args[3]={...run,courseSessionId:topic,...change}
   assert.equal(gate(...args),false)
  }
 }
 for(const [i,value] of [[0,false],[1,'mira'],[2,false],[3,null],[3,{...run,ready:false}],[3,{...run,closed:true}],[3,{...run,parked:true}],[3,{...run,courseSessionId:'other'}],[4,{current:{}}],[5,'foreign'],[7,null],[7,{...source,protocolId:'foreign'}],[7,{...source,isApproved:()=>false}],[9,true],[10,true]]){
  const args=[...good];args[i]=value;assert.equal(gate(...args),false)
 }
 assert.match(host,/reviewedCaesarAudio=null/)
 assert.match(host,/r\.videoProtocolId=sessionId/)
 assert.match(host,/r\.attemptClock=createNativeAttemptClock/)
 assert.match(host,/data-native-caesar-video-entry/)
 assert.match(host,/try\{r\.view\?\.stopCaesarVideo\?\.\(\)\}catch\{\}\s+r\.closed=true/)
 assert.match(host,/r\.view\?\.stopCaesarVideo\?\.\(\);r\.parked=true/)
 assert.match(host,/try\{r\.view\?\.stopOwnerSimli\?\.\(\)\}catch\{\}\s+try\{r\.view\?\.stopCaesarVideo\?\.\(\)\}catch\{\}\s+r\.earlyCompleted=true/)
 assert.match(host,/ownerSimliEligible&&ownerSimliPortrait&&<SimliDialoguePilot/)
 assert.match(host,/r\.view\?\.stopCaesarVideo\?\.\(\);pauseAttempt/)
 assert.doesNotMatch(host,/caesarVideo[^\n]*schedule\([^\n]*(reply\.audio|packet\.audio)/)
})
test('native Mini video status only, stale hidden or revoked source cannot allocate or open a new session',async()=>{
 const host=read('components/anti-stress-native-rehearsal.jsx')
 const start=host.indexOf('async function requestCaesarVideo(){'),end=host.indexOf('\n }\n',start)+3
 assert.ok(start>=0&&end>start)
 function fixture({eligible=true,visible=true,approved=true,pending=null}={}){
  const view={},source=reviewed(),run={view,videoProtocolId:'protocol-A',ready:true,parked:false,closed:false}
  const calls={status:0,choice:0,notice:0}
  const scope={caesarRequest:{current:0},caesarEligible:eligible,portraitVisible:visible,caesarRun:run,
   caesarCurrent:{current:{run,eligible:eligible&&visible,source,accountId:'owner-A',locale:'ru'}},active:{current:run},viewRef:{current:view},
   reviewedCaesarAudio:source,accountId:'owner-A',locale:'ru',ru:true,reviewedCaesarOutput,
   setCaesarNotice:()=>calls.notice++,setCaesarChoice:()=>calls.choice++,createCaesarVideoHttp:()=>({
    requestStatus:async()=>{calls.status++;if(pending)await pending.promise;return {approvedForConsent:approved}},
    requestStart:()=>assert.fail('no mint from status click')})}
  const request=new Function(...Object.keys(scope),host.slice(start,end)+'\nreturn requestCaesarVideo')(...Object.values(scope))
  return {scope,calls,request}
 }
 for(const opts of [{eligible:false},{visible:false},{approved:false},{}]){
  const f=fixture(opts);await f.request()
  assert.equal(f.calls.status,opts.eligible===false||opts.visible===false?0:1)
  assert.equal(f.calls.choice,Object.keys(opts).length?0:1)
 }
 for(const change of [f=>{f.scope.caesarCurrent.current.eligible=false},f=>{f.scope.active.current=null},f=>{f.scope.reviewedCaesarAudio.isApproved=()=>false},f=>{f.scope.caesarRequest.current++}]){
  const pending=defer(),f=fixture({pending}),request=f.request();change(f);pending.resolve();await request
  assert.equal(f.calls.status,1);assert.equal(f.calls.choice,0)
 }
})
