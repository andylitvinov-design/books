// Server-only connection controller. Both sockets belong to the trusted
// relay process, not the browser. No browser timestamps, revisions, provider
// events, token or arbitrary clock mutations are accepted.
import {randomUUID} from 'node:crypto'
import {antiStressRunBinding,antiStressRunTemplate,assertAntiStressCredentialEvent,validateAntiStressRun} from './anti-stress-runs.mjs'
import {antiStressScenario} from './anti-stress-course.mjs'
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {isClarityRunId} from './clarity-course-runs.mjs'
import {ANTI_STRESS_CLOCK_MAX_GAP_MS,ANTI_STRESS_LOGICAL_SESSION_MS} from './anti-stress-clock.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './persona-registry.mjs'
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {geminiLiveDirectorMessage} from './gemini-live-transport.mjs'
import {readCoachRelayOpeningReference} from './coach-live-memory-note.mjs'
import {COACHING_ALLOWANCE_CLOSURE_CUE,createCoachingAllowanceNotices} from './coaching-allowance-live.mjs'
import {coachRelayProviderCloser} from './coach-relay-provider-close.mjs'
const OPEN=1,CONNECTING=0,PERIOD=5000,MAX_FRAME=400000,MAX_BUFFERED_SOCKET_BYTES=200000
const writable=s=>Number.isSafeInteger(s.bufferedAmount)&&s.bufferedAmount>=0&&s.bufferedAmount<=MAX_BUFFERED_SOCKET_BYTES
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const shape=(v,keys)=>record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
function parse(data){
 const text=typeof data==='string'?data:Buffer.isBuffer(data)?data.toString('utf8'):null
 if(!text||text.length>MAX_FRAME)return null
 try{return JSON.parse(text)}catch{return null}
}
function pcm(v){
 if(!shape(v,['realtimeInput'])||!shape(v.realtimeInput,['audio'])||
    !shape(v.realtimeInput.audio,['data','mimeType']))return false
 const {data,mimeType}=v.realtimeInput.audio
 return mimeType==='audio/pcm;rate=16000'&&typeof data==='string'&&data.length>=4&&data.length<=22000&&
    data.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/u.test(data)&&Buffer.from(data,'base64').length%2===0
}
const socket=v=>v&&['on','send','close','ping'].every(k=>typeof v[k]==='function')
export function bindAntiStressTrustedLiveConnection({client,provider,lease,coachId,setup,persist,retireLease=null,segmentDeadlineMs=null,persistTurn=null,readReference=null,readProgress=null,restartOpening=false,
 clock=Date.now,schedule=setTimeout,cancel=clearTimeout,uuid=randomUUID}){
 if(readReference!==null)throw Error('ANTI_STRESS_CONTEXT_PROVIDER_MISMATCH')
 if(!socket(client)||!socket(provider)||client===provider||client.readyState!==OPEN||
    ![OPEN,CONNECTING].includes(provider.readyState)||!PUBLIC_COACH_PERSONA_IDS.includes(coachId)||
    !record(setup?.setup)||typeof persist!=='function'||!isClarityRunId(lease?.leaseId))
   throw Error('ANTI_STRESS_RELAY_INVALID')
 const run=validateAntiStressRun(lease.run),sessionId=lease.sessionId,day=ANTI_STRESS_SESSION_IDS.indexOf(sessionId)+1,protocolId=lease.protocolId
 const {scenarioVersion}=antiStressRunBinding(run,sessionId,protocolId)
 const scenario=antiStressScenario(sessionId,'en',{version:scenarioVersion,template:antiStressRunTemplate(run,sessionId)})
 const allowedFieldIds=new Set(scenario.fields.map(field=>field.id))
 const current=run.clock.days.find(d=>d.status!=='time_limit')
 const expires=Date.parse(lease.expiresAt),startDeadline=Date.parse(lease.newSessionExpireTime)
 if(!current||current.day!==day||current.status==='active'||run.protocolIds[day-1]!==protocolId||
    !Number.isSafeInteger(lease.now)||!Number.isSafeInteger(expires)||!Number.isSafeInteger(startDeadline)||
    startDeadline<=lease.now||startDeadline>expires||expires-lease.now>ANTI_STRESS_LOGICAL_SESSION_MS)
   throw Error('ANTI_STRESS_RELAY_INVALID')
 // Host segments are shorter than the logical course. A deadline pauses,
 // never completes or resets the existing therapy protocol.
 if(segmentDeadlineMs!==null&&(!Number.isSafeInteger(segmentDeadlineMs)||segmentDeadlineMs<=lease.now))
  throw Error('ANTI_STRESS_RELAY_INVALID')
 const hostDeadline=segmentDeadlineMs??Infinity,deadline=Math.min(expires,hostDeadline)
 const dailyDeadline=lease.dailyAllowanceDeadlineAtMs===deadline?deadline:null
 const reportAllowance=createCoachingAllowanceNotices(dailyDeadline,{clock,emit})
 const stopAtDeadline=()=>{
  if(mediaReady&&!closing)reportAllowance()
  return stop(hostDeadline<expires?'pause':'lost_observation')
 }
 const decision=current.status==='not_started'?'start':'continue',segmentId=uuid()
 let revision=run.clock.revision,elapsed=current.elapsedMs,observedAt=null,started=false,mediaReady=false
 let closing=false,closed=false,ready=false,setupSent=false,consent=false,challenge=null,timer=null,expiryTimer=null,consentTimer=null
 let queue=Promise.resolve(),providerClosedNormally=false,resolveProviderClosed
 const openingRead=new AbortController()
 const providerClosed=new Promise(resolve=>{resolveProviderClosed=resolve})
 const closeProvider=coachRelayProviderCloser(provider,providerClosed)
 const transcript=typeof persistTurn==='function'?createAntiStressObservedTranscript():null
 let pendingTurns=[],safeBoundary=false,dailyClosureSent=false
 const reviewedFields=new Set()
 const binding={leaseId:lease.leaseId,courseRunId:run.id,protocolId,day,programKind:'therapy',reservedAtMs:lease.now,possibleExpiresAtMs:expires}
 function emit(value){
  if(client.readyState===OPEN&&writable(client))try{client.send(JSON.stringify(value));return true}catch{}
  return false
 }
 function stopSocket(s){
  if(s.readyState===OPEN||s.readyState===CONNECTING)try{s.close(1000,'session closed')}catch{}
 }
 function clear(){
  openingRead.abort()
  if(timer!==null)cancel(timer)
  if(expiryTimer!==null)cancel(expiryTimer)
  if(consentTimer!==null)cancel(consentTimer)
  timer=null;expiryTimer=null;consentTimer=null;challenge=null
 }
 function finish(){
  closed=true;closing=true;clear();transcript?.reset();pendingTurns=[];void closeProvider();stopSocket(client)
 }
 // The real provider close handshake is asynchronous. Keep the downstream
 // socket until the durable stop and bounded upstream close/retirement attempt.
 // An abnormal or missing close never retires the possible credential.
 async function finishDurably(item=null){
  if(closed)return
  closing=true;clear();await closeProvider()
  if(providerClosedNormally&&typeof retireLease==='function'){
   try{await retireLease(binding)}catch{} // keep the original expiry on failure
  }
  if(item)emit({type:'hh_anti_stress_clock',day,elapsedMs:item.elapsedMs,status:item.status,visitId:segmentId,coachId})
  finish()
 }
 function connected(){return !closing&&client.readyState===OPEN&&provider.readyState===OPEN}
 function deliverable(){return connected()&&writable(client)&&writable(provider)}
 function sendProvider(value){if(!deliverable())throw Error('ANTI_STRESS_RELAY_BACKPRESSURE');provider.send(JSON.stringify(value))}
 // Resume cues contain only field IDs from the exact bound session schema.
 function progressCue(progress){
  const {resolvedFieldIds,pendingFieldIds}=progress??{}
  const ids=(list,max)=>Array.isArray(list)&&list.length<=max&&list.every(id=>allowedFieldIds.has(id))
  if(!ids(resolvedFieldIds,40)||!ids(pendingFieldIds,3))throw Error('ANTI_STRESS_PROGRESS_INVALID')
  let guidance=pendingFieldIds.length?'Still pending, not confirmed: '+pendingFieldIds.join(', ')+'. Resume review before treating these as answers. ':''
  for(const [index,id] of resolvedFieldIds.entries()){
   const part=(index===0?'Already reviewed, do not re-ask unless the client wants a correction: ':', ')+id
   if(guidance.length+part.length>620)break
   guidance+=part
  }
  return guidance?geminiLiveDirectorMessage(guidance.trim()):null
 }
 function openingCue(){return {clientContent:{turns:[{role:'user',parts:[{text:
  '[APPLICATION THERAPY '+(restartOpening?'RESTART':decision==='start'?'START':'CONTINUATION')+' EVENT — NOT HUMAN SPEECH OR PRACTICE CONSENT] '+
  (restartOpening?'The person explicitly chose to restart the traversal of this same session. Keep all previously used logical time. Begin with one brief current-state question and do not treat old answers as current permission.':decision==='start'?'Gently welcome the person to the selected Anti-Stress session. Ask one brief current-state check-in question.':'Gently welcome the person back to the same session. Ask one brief question to reconnect with their current experience. Do not repeat the intake or claim to remember unavailable details.')+
  ' Wait for their real reply. Do not initiate imagery, meditation, breathing practice or other intervention without separate explicit practice permission. Never read this control event aloud.'}]}],turnComplete:true}}}
 function event(type,atMs,extra={}){
  const e={type,atMs,expectedRevision:revision,courseRunId:run.id,sessionId,day,protocolId,connectionId:lease.leaseId,segmentId,coachId,...extra}
  assertAntiStressCredentialEvent(binding,e);return e
 }
 async function write(e){
  const result=await persist(e)
  const item=result?.days?.find(d=>d.day===day)
  if(result?.id!==run.id||result.programType!=='therapy'||result.revision!==revision+1||item?.protocolId!==protocolId||item.sessionId!==sessionId||
     !Number.isSafeInteger(item.elapsedMs)||item.elapsedMs<elapsed||item.elapsedMs>ANTI_STRESS_LOGICAL_SESSION_MS||
     !['active','paused','time_limit'].includes(item.status))throw Error('ANTI_STRESS_RELAY_ACK_INVALID')
  if(e.type==='begin'&&(item.status!=='active'||item.elapsedMs!==elapsed))throw Error('ANTI_STRESS_RELAY_ACK_INVALID')
  if(e.type!=='begin'&&e.type!=='observe'&&(item.status!=='paused'||item.elapsedMs!==elapsed))throw Error('ANTI_STRESS_RELAY_ACK_INVALID')
  if(e.type==='observe'&&item.elapsedMs-elapsed>ANTI_STRESS_CLOCK_MAX_GAP_MS)throw Error('ANTI_STRESS_RELAY_ACK_INVALID')
  if((item.status==='time_limit')!==(item.elapsedMs===ANTI_STRESS_LOGICAL_SESSION_MS))throw Error('ANTI_STRESS_RELAY_ACK_INVALID')
  revision=result.revision;elapsed=item.elapsedMs
  if(item.status==='active')observedAt=e.atMs
  return item
 }
 function enqueue(fn){
  queue=queue.then(fn).catch(()=>{emit({type:'hh_anti_stress_unavailable'});finish()})
  return queue
 }
 function stop(reason='disconnect'){
  if(closing||closed)return queue
  closing=true;clear()
  // Close the actual provider first; delayed database ACK cannot leak audio.
  void closeProvider()
  return enqueue(async()=>{
   if(closed)return
   const item=started?await write(event(reason,clock(),{evidence:'server_observed_stop'})):null
   await finishDurably(item)
  })
 }
 function scheduleProbe(){
  if(!connected()||!started)return
  timer=schedule(()=>{
   timer=null
   if(!deliverable())return void stop()
   if(clock()>=deadline)return void stopAtDeadline()
   if(clock()-observedAt>ANTI_STRESS_CLOCK_MAX_GAP_MS)return void stop('lost_observation')
   // These are RFC 6455 pings issued on the real, server-held sockets.
   // Application JSON claiming 'pong' is never accepted as evidence.
   if(challenge)return void stop('lost_observation')
   const nonce=uuid();challenge={nonce,client:false,provider:false}
   try{client.ping(nonce);provider.ping(nonce)}catch{return void stop('lost_observation')}
   timer=schedule(()=>{timer=null;if(challenge)void stop('lost_observation')},PERIOD)
  },PERIOD)
 }
 function pong(side,data){
  const value=Buffer.isBuffer(data)?data.toString('utf8'):data
  if(!connected()||!started||!challenge||value!==challenge.nonce)return
  challenge[side]=true
  if(!challenge.client||!challenge.provider)return
  if(!deliverable()){void stop();return}
  challenge=null;if(timer!==null)cancel(timer);timer=null
  const now=clock()
  if(now>=deadline){void stopAtDeadline();return}
  if(now-observedAt>ANTI_STRESS_CLOCK_MAX_GAP_MS){void stop('lost_observation');return}
  void enqueue(async()=>{
   if(!connected()||!started)return
   if(!deliverable()){void stop();return}
   const priorObserved=observedAt,priorElapsed=elapsed
   const item=await write(event('observe',now,{evidence:'server_observed_connected'}))
   // Persist only completed upstream turns inside the durable clock boundary.
   const through=priorObserved+(elapsed-priorElapsed)
   let reviewRevision=null
   if(transcript){
    const readyTurns=pendingTurns.filter(x=>x.atMs<=through)
    pendingTurns=pendingTurns.filter(x=>x.atMs>through)
    try{for(const row of readyTurns){
     const receipt=await persistTurn({kind:'turn',proof:'server_observed_final_turn',eventId:uuid(),turnId:uuid(),
     courseRunId:run.id,sessionId,protocolId,scenarioVersion,segmentId,connectionId:lease.leaseId,coachId,...row})
     if(receipt?.protocolChanged===true&&Number.isSafeInteger(receipt.reviewRevision)&&receipt.reviewRevision>0)reviewRevision=receipt.reviewRevision
     if(Array.isArray(receipt?.reviewedFieldIds)){
      for(const id of receipt.reviewedFieldIds){
       if(allowedFieldIds.has(id))reviewedFields.add(id)
      }
     }
    }}catch{
     if(item.status!=='active'){started=false;emit({type:'hh_anti_stress_unavailable'});await finishDurably()}else void stop('disconnect')
     return
    }
   }
   if(item.status!=='active'){started=false;await finishDurably(item);return}
   const sent=emit({type:'hh_anti_stress_clock',day,elapsedMs:item.elapsedMs,status:item.status,visitId:segmentId,coachId,...(reviewRevision===null?{}:{reviewRevision})})
   if(!sent){void stop();return}
   reportAllowance()
   scheduleProbe()
  })
 }
 function maybeStart(){
  if(!ready||!consent||started||!connected())return
  void enqueue(async()=>{
   if(started||!connected()||!ready||!consent)return
   if(!deliverable()){void stop();return}
   const atMs=clock()
   if(atMs>=startDeadline||atMs>=deadline){await finishDurably();return}
   const item=await write(event('begin',atMs,{consent:{
    kind:'explicit_client_session_consent',decision,protocolId,connectionId:lease.leaseId,coachId,atMs,turnId:uuid()
   }}))
   started=true
   if(consentTimer!==null)cancel(consentTimer);consentTimer=null
   if(closing)return // queued stop follows the committed begin
   if(clock()>=deadline){void stopAtDeadline();return}
   let progress=null
   const readOptions={signal:openingRead.signal,schedule,cancel}
   try{
    if(decision==='continue'&&typeof readProgress==='function')progress=progressCue(await readCoachRelayOpeningReference(readProgress,readOptions))
   }catch{void stop();return}
   // No microphone or upstream reply before the scoped progress read and
   // the actual committed clock receipt. Stop on stale consent or disconnect.
   if(closing)return
   if(clock()>=deadline){void stopAtDeadline();return}
   if(!connected()||clock()-atMs>ANTI_STRESS_CLOCK_MAX_GAP_MS||!emit({type:'hh_anti_stress_clock',day,elapsedMs:item.elapsedMs,status:item.status,visitId:segmentId,coachId})){void stop();return}
   try{if(progress)sendProvider(progress);sendProvider(openingCue())}catch{void stop();return}
   mediaReady=true;reportAllowance();scheduleProbe()
  })
 }
 function onClient(data){
  if(closing||closed)return
  if(clock()>=deadline){void stopAtDeadline();return}
  const msg=parse(data)
  if(shape(msg,['type','decision'])&&msg.type==='hh_anti_stress_consent'&&msg.decision===decision&&!consent){
   consent=true;maybeStart();return
  }
  if(shape(msg,['type'])&&msg.type==='hh_anti_stress_pause'){void stop('pause');return}
  if(shape(msg,['type'])&&msg.type==='hh_anti_stress_change_coach'){void stop('coach_change');return}
  if(!connected()||!started||!mediaReady)return
  if(!pcm(msg)){void stop('disconnect');return}
  // Never relay client setup, fake provider messages, tool calls, checkpoint
  // instructions, or resumption handles. Only approved bounded PCM is accepted.
  try{
   if(safeBoundary&&reviewedFields.size){
    const fields=[...reviewedFields].slice(0,12)
    sendProvider(geminiLiveDirectorMessage('The application has saved decisions for these protocol field IDs: '+fields.join(', ')+
     '. Do not repeat their questions unless the person asks to correct an answer. Use the currently eligible topic and obey safety and practice consent'))
    for(const id of fields)reviewedFields.delete(id)
   }
   if(safeBoundary&&!dailyClosureSent&&dailyDeadline!==null&&dailyDeadline-clock()<=60000){
    sendProvider(geminiLiveDirectorMessage(COACHING_ALLOWANCE_CLOSURE_CUE));dailyClosureSent=true
   }
   safeBoundary=false
   sendProvider(msg)
  }catch{void stop()}
 }
 function onProvider(data){
  if(closing||closed)return
  if(clock()>=deadline){void stopAtDeadline();return}
  const msg=parse(data)
  if(!record(msg)){void stop();return}
  if(Object.hasOwn(msg,'setupComplete')&&record(msg.setupComplete)&&setupSent&&!ready){
   ready=true;if(!emit({type:'hh_anti_stress_ready',decision})){void stop();return}maybeStart();return
  }
  if(Object.hasOwn(msg,'goAway')){void stop('disconnect');return}
  // Do not leak provider credentials or its session resumption handle.
  if(started&&mediaReady&&record(msg.serverContent)){
   if(!emit({serverContent:msg.serverContent})){void stop();return}
   safeBoundary=msg.serverContent.turnComplete===true&&msg.serverContent.interrupted!==true
   if(transcript){
    const rows=transcript.observe(msg.serverContent,clock())
    if(pendingTurns.length+rows.length>32){void stop('disconnect');return}
    pendingTurns.push(...rows)
   }
  }
 }
 function onOpen(){
  if(!connected()||setupSent)return
  if(clock()>=deadline){void stopAtDeadline();return}
  if(clock()>=startDeadline){void stop();return}
  setupSent=true
  try{sendProvider(setup)}catch{void stop()}
 }
 client.on('message',onClient);provider.on('message',onProvider)
 client.on('pong',data=>pong('client',data));provider.on('pong',data=>pong('provider',data))
 client.on('close',()=>{void stop()})
 provider.on('close',code=>{
  if(ready&&setupSent&&code===1000&&provider.readyState===3)providerClosedNormally=true
  resolveProviderClosed()
  void stop()
 })
 for(const s of [client,provider])s.on('error',()=>{void stop()})
 provider.on('open',onOpen)
 consentTimer=schedule(()=>{if(!started)void stop('lost_observation')},Math.max(0,startDeadline-clock()))
 expiryTimer=schedule(()=>{void stopAtDeadline()},Math.max(0,deadline-clock()))
 if(provider.readyState===OPEN)onOpen()
 // Only trusted server lifecycle calls can request shutdown. No clock-event
 // entrypoint or arbitrary revision is returned.
 return {close:()=>stop(),settled:async()=>{let pending;do{pending=queue;await pending}while(pending!==queue)}}
}
