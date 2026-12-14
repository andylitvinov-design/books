import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createClarityGreetingPreflight,claritySessionTemplate} from '../lib/coaching/clarity-protocol-template.mjs'
import {clarityPlaybackRelease} from '../lib/coaching/clarity-dialogue-scope.mjs'
import {scenarioModuleRequiresDedicatedRuntime} from '../lib/coaching/scenario-module-catalog.mjs'
import {standardScenarioTopic} from '../lib/coaching/standard-scenario-public.mjs'

const localized={en:'A question',ru:'Вопрос',es:'Una pregunta'}
const templateFor=(sessionId='clarity_day_1')=>{
 const release=clarityPlaybackRelease(sessionId,undefined)
 return {sessionId,templateVersion:'preflight-fixture-v1',schemaVersion:release.scenarioVersion,
  releaseId:release.id,programType:'coaching',durationSeconds:1200,
  stages:[{id:'opening',label:localized,from:0,to:1200}],
  fields:[{id:'topic',questionId:'topic-question',stageId:'opening',label:localized,question:localized,kind:'text'}]}
}
function fixture(){
 let scope={accountId:'owner-a',personaId:'merlin',locale:'ru'},serial=0
 const requests=[],states=[],timers=new Map()
 const reader=createClarityGreetingPreflight({
  readScope:()=>scope,onState:state=>states.push(state),
  fetcher:(url,options)=>new Promise((resolve,reject)=>requests.push({url,options,resolve,reject})),
  schedule:(callback,delay)=>{const id=++serial;timers.set(id,{callback,delay});return id},
  cancelTimer:id=>timers.delete(id),
 })
 const reply=(index,body={drafts:[],clarityRegistryRequired:true,clarityProtocolTemplate:templateFor()},ok=true)=>{
  requests[index].resolve({ok,json:async()=>body})
 }
 return {reader,requests,states,timers,reply,setScope:next=>{scope=next}}
}
test('selected greeting preparation performs one owner-scoped read and validates the existing template',async()=>{
 const x=fixture(),pending=x.reader.prepare('clarity_day_1')
 assert.equal(x.reader.read().status,'loading')
 assert.equal(x.requests.length,1)
 assert.equal(x.requests[0].url,'/api/app/my-coach/draft?view=summary&personaId=merlin&courseSessionId=clarity_day_1')
 const options=x.requests[0].options
 assert.deepEqual(options.headers,{'X-HH-Account-ID':'owner-a'})
 assert.equal(options.credentials,'same-origin');assert.equal(options.cache,'no-store')
 assert.equal(options.method,undefined);assert.equal(options.body,undefined)
 assert.equal([...x.timers.values()][0].delay,10000)
 await x.reader.prepare('clarity_day_1')
 assert.equal(x.requests.length,1)
 x.reply(0);const ready=await pending
 assert.equal(ready.status,'ready')
 assert.equal(ready.template,claritySessionTemplate('clarity_day_1',ready.template,undefined))
 assert.equal(ready.registryRequired,true)
 assert.equal(x.reader.read(),ready)
 await x.reader.prepare('clarity_day_1')
 assert.equal(x.requests.length,1);assert.equal(x.timers.size,0)
})
test('only an explicit disabled registry permits the existing legacy no-template path',async()=>{
 for(const body of [
  {drafts:[],clarityRegistryRequired:false},
  {drafts:[],clarityRegistryRequired:false,clarityProtocolTemplate:null},
 ]){
  const x=fixture(),pending=x.reader.prepare('clarity_day_1')
  x.reply(0,body);const ready=await pending
  assert.equal(ready?.status,'ready');assert.equal(ready.template,null)
  assert.equal(ready.registryRequired,false);assert.equal(x.timers.size,0)
 }
})
test('unknown registry, malformed or wrong edition, incomplete reply and HTTP denial fail closed',async()=>{
 const template=templateFor()
 for(const body of [
  {},{drafts:[]},{drafts:[],clarityRegistryRequired:true},
  {drafts:[],clarityRegistryRequired:'false'},
  {drafts:[],clarityRegistryRequired:false,clarityProtocolTemplate:0},
  {drafts:[],clarityRegistryRequired:false,clarityProtocolTemplate:{}},
  {drafts:[],clarityRegistryRequired:true,clarityProtocolTemplate:{...template,sessionId:'clarity_day_2'}},
  {drafts:[],clarityRegistryRequired:true,clarityProtocolTemplate:{...template,releaseId:'clarity-20261128-contact'}},
  {drafts:[],clarityRegistryRequired:true,clarityProtocolTemplate:{...template,schemaVersion:'unapproved'}},
  {drafts:[],clarityRegistryRequired:true,clarityProtocolTemplate:{...template,programType:'therapy'}},
  {drafts:[],clarityRegistryRequired:true,clarityProtocolTemplate:{...template,durationSeconds:180}},
  {drafts:[],clarityRegistryRequired:true,clarityProtocolTemplate:{...template,fields:[]}},
  {drafts:null,clarityRegistryRequired:true,clarityProtocolTemplate:template},
 ]){
  const x=fixture(),pending=x.reader.prepare('clarity_day_1')
  x.reply(0,body);assert.equal(await pending,null)
  assert.equal(x.reader.read()?.status,'error');assert.equal(x.timers.size,0)
 }
 const x=fixture(),pending=x.reader.prepare('clarity_day_1')
 x.reply(0,{drafts:[],clarityRegistryRequired:false},false)
 assert.equal(await pending,null);assert.equal(x.reader.read().status,'error')
})
test('missing owner, persona or locale and non-Clarity topics perform no request',async()=>{
 for(const scope of [null,{accountId:'',personaId:'merlin',locale:'ru'},
  {accountId:'owner-a',personaId:'',locale:'ru'},{accountId:'owner-a',personaId:'merlin',locale:'de'}]){
  const x=fixture();x.setScope(scope)
  assert.equal(await x.reader.prepare('clarity_day_1'),null)
  assert.equal(x.requests.length,0);assert.equal(x.reader.read(),null)
 }
 for(const topic of [null,'introductory','business_step_1','acquaintance','clarity_day_4']){
  const x=fixture()
  assert.equal(await x.reader.prepare(topic),null)
  assert.equal(x.requests.length,0);assert.equal(x.timers.size,0)
 }
})
test('owner, persona and locale changes invalidate both in-flight and completed readiness',async()=>{
 for(const scope of [
  null,{accountId:'owner-b',personaId:'merlin',locale:'ru'},
  {accountId:'owner-a',personaId:'mira',locale:'ru'},
  {accountId:'owner-a',personaId:'merlin',locale:'en'},
 ]){
  for(const completed of [false,true]){
   const x=fixture(),pending=x.reader.prepare('clarity_day_1')
   if(completed){x.reply(0);await pending}
   x.setScope(scope)
   assert.equal(x.reader.read(),null)
   x.reader.syncScope()
   assert.equal(x.reader.read(),null);assert.equal(x.timers.size,0)
   if(!completed){assert.equal(x.requests[0].options.signal.aborted,true);x.reply(0);assert.equal(await pending,null)}
   assert.equal(x.reader.read(),null)
  }
 }
})
test('late completion cannot replace a newer selected day, even if fetch ignores abort',async()=>{
 const x=fixture(),old=x.reader.prepare('clarity_day_1'),next=x.reader.prepare('clarity_day_2')
 assert.equal(x.requests[0].options.signal.aborted,true)
 x.reply(0);assert.equal(await old,null)
 assert.equal(x.reader.read().sessionId,'clarity_day_2')
 assert.equal(x.reader.read().status,'loading')
 x.reply(1,{drafts:[],clarityRegistryRequired:true,clarityProtocolTemplate:templateFor('clarity_day_2')})
 await next
 assert.equal(x.reader.read().sessionId,'clarity_day_2')
 assert.equal(x.reader.read().status,'ready');assert.equal(x.timers.size,0)
})
test('deselection and unmount cancel pending read without starting any other work',async()=>{
 for(const cancel of [reader=>reader.prepare(null),reader=>reader.cancel(false)]){
  const x=fixture(),pending=x.reader.prepare('clarity_day_1')
  await cancel(x.reader)
  const count=x.states.length
  assert.equal(x.requests[0].options.signal.aborted,true)
  assert.equal(x.reader.read(),null);assert.equal(x.timers.size,0)
  x.reply(0);assert.equal(await pending,null);assert.equal(x.states.length,count)
 }
 const x=fixture();x.reader.cancel();x.reader.cancel()
 assert.deepEqual(x.states,[])
})
test('bounded timeout rejects late success; error retries only after an explicit action',async()=>{
 const x=fixture(),pending=x.reader.prepare('clarity_day_1')
 const timer=[...x.timers.values()][0]
 timer.callback()
 assert.equal(x.requests[0].options.signal.aborted,true)
 assert.equal(x.reader.read().status,'error')
 await x.reader.prepare('clarity_day_1')
 assert.equal(x.requests.length,1)
 x.reply(0);assert.equal(await pending,null);assert.equal(x.reader.read().status,'error')
 const retry=x.reader.prepare('clarity_day_1',{retry:true})
 assert.equal(x.requests.length,2);assert.equal(x.reader.read().status,'loading')
 x.reply(1);assert.equal((await retry).status,'ready');assert.equal(x.timers.size,0)
})
test('transport and JSON failure release the timeout and remain explicitly retryable',async()=>{
 for(const malformed of [false,true]){
  const x=fixture(),pending=x.reader.prepare('clarity_day_1')
  if(malformed)x.requests[0].resolve({ok:true,json:async()=>{throw Error('invalid JSON')}})
  else x.requests[0].reject(Error('offline'))
  assert.equal(await pending,null);assert.equal(x.reader.read().status,'error')
  assert.equal(x.timers.size,0)
 }
})

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
function cardPreparation(overrides={}){
 const source=read('components/my-coach-greeting-gate.jsx')
 const start=source.indexOf(' const needsClarityPreparation='),end=source.indexOf(' const liveNotice=',start)
 assert.ok(start>0&&end>start)
 const effects=[],calls=[]
 const values={mainEntry:{kind:'new'},nativeClarityEntry:false,accountSaving:true,selectedTopic:'clarity_day_1',
  clarityCourseDay:id=>/^clarity_day_[123]$/.test(id)?Number(id.at(-1)):null,
  clarityDay:null,courseRunId:null,clarityPreparation:null,onPrepareClaritySession:(...args)=>calls.push(args),
  useRef:value=>({current:value}),useEffect:effect=>effects.push(effect),entryPending:false,resumeBusy:false,
  resumeLookupReady:true,accountId:'owner-a',personaId:'merlin',lang:'ru',clarityLiveReady:true,...overrides}
 const result=Function(...Object.keys(values),source.slice(start,end)+
  '\nreturn {needsClarityPreparation,clarityPreparationPending,clarityPreparationFailed,readyForLive}')(...Object.values(values))
 effects.forEach(effect=>effect())
 return {result,calls}
}
test('only a fresh unbound Clarity main waits; saved resume, completion and other programs keep their own entry',()=>{
 assert.deepEqual(cardPreparation().result,{needsClarityPreparation:true,clarityPreparationPending:true,clarityPreparationFailed:false,readyForLive:false})
 for(const kind of ['resume','choose','route','lookup']){
  const x=cardPreparation({mainEntry:{kind}})
  assert.equal(x.result.needsClarityPreparation,false)
  assert.equal(x.result.clarityPreparationPending,false)
 }
 for(const changes of [{mainEntry:null},{accountSaving:false},{clarityDay:1},{courseRunId:'run-a'},
   {selectedTopic:'business_step_1'},{selectedTopic:'acquaintance'},{selectedTopic:'introductory'}]){
  const x=cardPreparation(changes)
  assert.equal(x.result.needsClarityPreparation,false);assert.equal(x.result.clarityPreparationPending,false)
 }
 const ready=cardPreparation({clarityPreparation:{sessionId:'clarity_day_1',status:'ready'}})
 assert.equal(ready.result.readyForLive,true);assert.deepEqual(ready.calls,[['clarity_day_1']])
 const nativeReady=cardPreparation({nativeClarityEntry:true,clarityPreparation:{sessionId:'clarity_day_1',status:'ready'}})
 assert.equal(nativeReady.result.readyForLive,false,'native owner entry must never activate the private voice path')
 assert.equal(nativeReady.result.clarityPreparationPending,false)
 assert.equal(cardPreparation({clarityPreparation:{sessionId:'clarity_day_2',status:'ready'}}).result.readyForLive,false)
 assert.equal(cardPreparation({clarityPreparation:{sessionId:'clarity_day_1',status:'error'}}).result.clarityPreparationFailed,true)
 for(const pending of [{entryPending:true},{resumeBusy:true},{resumeLookupReady:false}])
  assert.deepEqual(cardPreparation(pending).calls,[])
})

function entryFixture(overrides={}){
 const source=read('components/my-coach-live-dialogue.jsx')
 const start=source.indexOf('  function enterCoachingFromGreeting('),end=source.indexOf('  const motionPhase=',start)
 assert.ok(start>0&&end>start)
 const events=[],pins=[],resolutions=[]
 const template=templateFor(),owner='owner-a'
 const values={
  scenarioModuleRequiresDedicatedRuntime,
  writtenChatEntry:false,geminiCapabilities:{gemini_free:true,gemini_paid:true},
  draftMountedRef:{current:true},greetingEntered:{current:false},resumeInFlight:{current:false},
  greetingIdentity:{status:'ready',hasPreviousProtocol:false},entryMemoryGrant:null,
  protocolOwnerRef:{current:owner},protocolOwnerReady:true,personaId:'merlin',courseRunId:null,clarityDay:null,
  initialBusinessCourseId:null,goalTopic:null,clarityCourseId:day=>day?'clarity_day_'+day:null,
  lang:'en',settings:{},coachSessionHref:(locale,persona)=>'/'+locale+'/coaching/sessions?coach='+persona,
  clarityCoachHref:(href,day)=>href+'&clarityDay='+day,
  COACH_ACQUAINTANCE_ID:'acquaintance',draftRecovery:null,entryKindFor:()=> 'course',
  profileV3Enabled:false,coachProfileTrackForCourse:()=>null,businessDaybookCoachSession:()=>null,businessRunId:null,
  resumeList:{owner,items:[],clarityRegistryRequired:undefined},resumeBusy:false,resumeError:null,
  validBoundClarityStart:()=>false,clarityPlaybackRelease,standardScenarioTopic,
  clarityCourseDay:id=>/^clarity_day_[123]$/.test(id)?Number(id.at(-1)):null,
  preparedGreetingClarity:{sessionId:'clarity_day_1',status:'ready',template,registryRequired:true},
  preflightTemplate:null,claritySessionTemplate,unavailableCourseText:'Unavailable',
  setError:value=>events.push(['error',value]),
  resolveEntry:(id,profile,pin)=>{resolutions.push({id,profile,pin});return {kind:'course',scenarioVersion:pin.template?.schemaVersion,dialogueRelease:pin.template?.releaseId}},
  protocolIdRef:{current:null},clarityTimeLimit:{current:false},setClarityHomeworkAccepted:value=>events.push(['homework',value]),
  INTRODUCTORY_COACH_SESSION_ID:'introductory',coachCourseFocusLabel:()=> 'Selected focus',
  conversationLang:'ru',selectedMethod:null,resolveCoachMethodId:()=>null,
  directRecovery:{current:{reset:()=>events.push(['reset'])}},restoredMethod:{current:null},
  directRecoveryOrigin:{current:null},autoSaveRef:{current:false},flushSync:callback=>callback(),
  engineManuallySelectedRef:{current:false},setCoachEngine:value=>events.push(['engine',value]),
  setAutoSaveEnabled:value=>events.push(['save',value]),setFreshPrivateProfile:()=>{},
  setMethodSession:()=>{},setSessionPin:pin=>pins.push(pin),setSelectedCourseId:value=>events.push(['selected',value]),
  setSelectedGoal:()=>{},setGreetingAccepted:value=>events.push(['entered',value]),
  setViewExpanded:value=>events.push(['expanded',value]),
  startFreshVoiceRef:{current:(id,consent)=>events.push(['voice',id,consent])},
  window:{location:{assign:()=>assert.fail('A trusted main must not reload its prepared document')}},
  crypto:{randomUUID:()=>assert.fail('Preparation must not invent a protocol')},...overrides,
 }
 const enter=Function(...Object.keys(values),source.slice(start,end)+'\nreturn enterCoachingFromGreeting')(...Object.values(values))
 const intent={accountId:owner,personaId:'merlin',kind:'course',courseSessionId:'clarity_day_1',courseRunId:null,startVoice:true,liveConsent:true}
 return {enter,intent,values,events,pins,resolutions,template}
}
test('one current trusted main consumes the exact selected pin without navigation or language loss',()=>{
 const x=entryFixture()
 assert.equal(x.enter(x.intent),true)
 assert.equal(x.pins.length,1);assert.equal(x.pins[0].template,x.template)
 assert.equal(x.pins[0].templateOwner,'owner-a');assert.equal(x.pins[0].locale,'ru')
 assert.equal(x.pins[0].legacyClarity,false)
 assert.deepEqual(x.events.filter(row=>row[0]==='expanded'),[['expanded',true]])
 assert.ok(x.events.findIndex(row=>row[0]==='expanded')<x.events.findIndex(row=>row[0]==='voice'))
 assert.deepEqual(x.events.filter(row=>row[0]==='voice'),[['voice','clarity_day_1',true]])
 assert.equal(x.values.protocolIdRef.current,null)
 assert.equal(x.enter(x.intent),false)
 assert.equal(x.events.filter(row=>row[0]==='voice').length,1)
})
test('a failed, stale or absent selected preparation cannot enter, capture or allocate a protocol',()=>{
 for(const prepared of [null,{sessionId:'clarity_day_1',status:'loading'},
  {sessionId:'clarity_day_1',status:'error'},{sessionId:'clarity_day_2',status:'ready'},
  {sessionId:'clarity_day_1',status:'ready',template:null,registryRequired:undefined},
  {sessionId:'clarity_day_1',status:'ready',template:{},registryRequired:false}]){
  const x=entryFixture({preparedGreetingClarity:prepared})
  assert.equal(x.enter(x.intent),false)
  assert.deepEqual(x.pins,[]);assert.equal(x.events.some(row=>row[0]==='voice'),false)
  assert.equal(x.values.greetingEntered.current,false);assert.equal(x.values.protocolIdRef.current,null)
 }
})
test('current owner and original S00 checks remain before any fresh main entry',()=>{
 for(const changes of [
  {protocolOwnerReady:false},{protocolOwnerRef:{current:'owner-b'}},
  {resumeList:{owner:'owner-b',items:[]}},{resumeBusy:true},{resumeError:'offline'},
  {draftRecovery:{owner:'owner-a'}},{entryMemoryGrant:{status:'loading'}},
 ]){
  const x=entryFixture(changes)
  assert.equal(x.enter(x.intent),false);assert.deepEqual(x.pins,[])
  assert.equal(x.events.some(row=>row[0]==='voice'),false)
 }
 const confirmed=entryFixture()
 assert.equal(confirmed.enter(confirmed.intent,{confirmedFresh:true}),true)
 assert.equal(confirmed.events.some(row=>row[0]==='voice'),false)
 const text=entryFixture()
 assert.equal(text.enter({...text.intent,startVoice:false}),true)
 assert.equal(text.events.some(row=>row[0]==='voice'),false)
})
test('explicit server legacy preparation and already-bound template preserve existing entry contracts',()=>{
 const legacy=entryFixture({preparedGreetingClarity:{sessionId:'clarity_day_1',status:'ready',template:null,registryRequired:false}})
 assert.equal(legacy.enter(legacy.intent),true);assert.equal(legacy.pins[0].legacyClarity,true)
 assert.equal(legacy.pins[0].template,null);assert.equal(legacy.pins[0].templateOwner,'owner-a')
 const template=templateFor()
 const bound=entryFixture({clarityDay:1,preparedGreetingClarity:null,preflightTemplate:template,
  resumeList:{owner:'owner-a',items:[],clarityRegistryRequired:true}})
 assert.equal(bound.enter(bound.intent),true);assert.equal(bound.pins[0].template,template)
})


test('written chat entry must not enter a prepared Clarity voice course',()=>{
 const x=entryFixture({writtenChatEntry:true})
 assert.equal(x.enter(x.intent,{confirmedFresh:true,writtenChatEngine:'gemini_paid'}),false)
 assert.deepEqual(x.pins,[])
 assert.deepEqual(x.events,[])
})


test('dedicated New Year module cannot enter the private voice path or allocate a protocol',()=>{
 const x=entryFixture()
 assert.equal(x.enter({...x.intent,courseSessionId:'new-year-dream-session'}),false)
 assert.deepEqual(x.pins,[])
 assert.equal(x.events.some(row=>row[0]==='voice'||row[0]==='entered'),false)
 assert.equal(x.values.protocolIdRef.current,null)
})
