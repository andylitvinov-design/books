import {canAutoEnterStandardScenario,standardSessionVoiceFirst} from '../lib/coaching/standard-scenario-public.mjs'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'
import {issueCoachRecoveryProof, verifyCoachRecoveryProof} from '../lib/coaching/coach-session-recovery.mjs'
import * as direct from '../lib/coaching/coach-session-recovery.mjs'
import {createCoachDirectRecoveryClient} from '../lib/coaching/coach-direct-recovery-client.mjs'

test('S00 proof is scoped to the authenticated owner and exact recovery revision',()=>{
  const key=randomBytes(32), now=1000000
  const binding=['acquaintance','owner-one','mira','ru','active',1,7,'encounter',4,1180000]
  const proof=issueCoachRecoveryProof(key,binding,now)
  assert.equal(verifyCoachRecoveryProof(key,binding,proof,now+1),true)
  for(const [index,value] of [[1,'owner-two'],[2,'harry'],[5,2],[6,8],[7,'another'],[8,5],[9,1180001]]){
    const changed=binding.slice()
    changed[index]=value
    assert.equal(verifyCoachRecoveryProof(key,changed,proof,now+1),false)
  }
  for(const invalid of [undefined,'',proof+'0',proof.replace(/.$/,proof.endsWith('0')?'1':'0')]){
    assert.equal(verifyCoachRecoveryProof(key,binding,invalid,now),false)
  }
  assert.equal(verifyCoachRecoveryProof(key,binding,proof,now-1),false)
  assert.equal(verifyCoachRecoveryProof(key,binding,proof,now+5*60000),false)
})

test('browser shares one S00 acknowledgment and clears it on a logical restart',async t=>{
 const calls=[]
 t.mock.method(globalThis,'fetch',async (url,{body})=>{
  const input=JSON.parse(body)
  calls.push({url,input})
  return {ok:true,json:async()=>input.action==='prepare-recovery'?{challenge:'prepared',mode:'start'}:
   {sessionId:input.sessionId,recoveryProof:'server-proof'}}
 })
 const client=createCoachDirectRecoveryClient()
 const scope={personaId:'mira',courseSessionId:'introductory'}
 const [first,duplicate]=await Promise.all([client.headers(scope),client.headers(scope)])
 assert.deepEqual(first,duplicate)
 assert.equal(calls.length,2)
 assert.equal(calls[0].url,'/api/app/my-coach/session')
 assert.deepEqual(Object.keys(calls[0].input).sort(),['action','courseSessionId','personaId','sessionId'])
 assert.equal(calls[1].input.challenge,'prepared')
 assert.equal(calls[1].input.confirmed,true)
 client.reset()
 const second=await client.headers(scope)
 assert.notEqual(first['X-HH-Coach-Session-ID'],second['X-HH-Coach-Session-ID'])
})

test('an account switch after a private preview requires a fresh account-scoped preparation',async t=>{
 let account='first'
 const headers=[]
 t.mock.method(globalThis,'fetch',async(_url,request)=>{
  headers.push(request.headers['X-HH-Account-ID'])
  return {ok:true,json:async()=>({challenge:'prepared',mode:'start',preview:{kind:'none'}})}
 })
 const client=createCoachDirectRecoveryClient(()=>account),scope={personaId:'mira',courseSessionId:'introductory'}
 await client.prepare(scope)
 account='second'
 await assert.rejects(client.confirm(scope),/COACH_RECOVERY_REQUIRED/)
 await client.prepare(scope)
 assert.deepEqual(headers,['first','second'])
})

test('interactive S00 displays the prepared context before minting transport authorization',async t=>{
 const calls=[]
 t.mock.method(globalThis,'fetch',async (_url,{body})=>{
  const input=JSON.parse(body)
  calls.push(input.action)
  return {ok:true,json:async()=>input.action==='prepare-recovery'?{challenge:'prepared',mode:'start',
   preview:{kind:'topic',value:'Returning to work'}}:{sessionId:input.sessionId,recoveryProof:'approved'}}
 })
 const client=createCoachDirectRecoveryClient()
 const scope={personaId:'mira',courseSessionId:'introductory'}
 const snapshot=await client.prepare(scope)
 assert.deepEqual(snapshot,{kind:'topic',value:'Returning to work'})
 assert.deepEqual(calls,['prepare-recovery'])
 await assert.rejects(client.headers(scope),/COACH_RECOVERY_REQUIRED/)
 const headers=await client.confirm(scope)
 assert.equal(headers['X-HH-Coach-Recovery'],'approved')
 assert.deepEqual(await client.headers(scope),headers)
 assert.deepEqual(calls,['prepare-recovery','confirm-recovery'])
})

test('ordinary transport recovery is bound to login, logical session and scenario',()=>{
 const key=randomBytes(32),now=1000000
 const scope={personaId:'mira',courseSessionId:'introductory',sessionId:'11111111-1111-4111-8111-111111111111'}
 const actor={id:'owner-one',claims:{session_id:'login-one'}}
 const context={key,actor,now}
 const {challenge}=direct.prepareDirectCoachRecovery(scope,context)
 assert.throws(()=>direct.confirmDirectCoachRecovery(scope,challenge,{...context,confirmed:false}),/COACH_RECOVERY_REQUIRED/)
 const proof=direct.confirmDirectCoachRecovery(scope,challenge,{...context,confirmed:true})
 assert.equal(direct.requireDirectCoachRecovery(scope,proof,context),true)
 for(const changed of [{personaId:'max'},{courseSessionId:'life_direction'},
  {sessionId:'22222222-2222-4222-8222-222222222222'},{courseScenarioVersion:'another'}])
  assert.throws(()=>direct.requireDirectCoachRecovery({...scope,...changed},proof,context),/COACH_RECOVERY_REQUIRED/)
 assert.throws(()=>direct.requireDirectCoachRecovery(scope,proof,{...context,actor:{...actor,claims:{session_id:'another'}}}),/COACH_RECOVERY_REQUIRED/)
 assert.throws(()=>direct.requireDirectCoachRecovery(scope,undefined,context),/COACH_RECOVERY_REQUIRED/)
})

test('a prepared S00 cannot confirm a different saved choice or be used as a provider credential',()=>{
 const scope={personaId:'mira',courseSessionId:'introductory',sessionId:'11111111-1111-4111-8111-111111111111',
  draftId:'22222222-2222-4222-8222-222222222222',mode:'continue'}
 const context={key:randomBytes(32),actor:{id:'owner-one',claims:{session_id:'login-one'}},now:1000000,decision:'saved-choice',confirmed:true}
 const {challenge}=direct.prepareDirectCoachRecovery(scope,context)
 assert.throws(()=>direct.requireDirectCoachRecovery(scope,challenge,context),/COACH_RECOVERY_REQUIRED/)
 assert.throws(()=>direct.confirmDirectCoachRecovery(scope,challenge,{...context,decision:'changed'}),/COACH_RECOVERY_REQUIRED/)
 assert.throws(()=>direct.confirmDirectCoachRecovery({...scope,mode:'restart'},challenge,context),/COACH_RECOVERY_REQUIRED/)
 const proof=direct.confirmDirectCoachRecovery(scope,challenge,context)
 assert.equal(direct.requireDirectCoachRecovery(scope,proof,context),true)
 assert.throws(()=>direct.requireDirectCoachRecovery({...scope,draftId:undefined,mode:'start'},proof,context),/COACH_RECOVERY_REQUIRED/)
})

test('a fresh recap change requires a new preparation before confirmation',()=>{
 const scope={personaId:'mira',courseSessionId:'introductory',sessionId:'11111111-1111-4111-8111-111111111111'}
 const preview={kind:'topic',value:'Earlier topic'}
 const context={key:randomBytes(32),actor:{id:'owner-one',claims:{session_id:'login-one'}},now:1000000,preview,confirmed:true}
 const {challenge}=direct.prepareDirectCoachRecovery(scope,context)
 assert.throws(()=>direct.confirmDirectCoachRecovery(scope,challenge,{...context,preview:{kind:'unavailable'}}),/COACH_RECOVERY_REQUIRED/)
 const prior={...context,preview:{kind:'none',consentRevision:1}}
 const prepared=direct.prepareDirectCoachRecovery(scope,prior)
 assert.throws(()=>direct.confirmDirectCoachRecovery(scope,prepared.challenge,{...prior,preview:{kind:'none',consentRevision:3}}),/COACH_RECOVERY_REQUIRED/)
 assert.equal(direct.requireDirectCoachRecovery(scope,direct.confirmDirectCoachRecovery(scope,challenge,context),context),true)
})

test('ordinary My Coach starts a new encounter despite saved drafts and waits for explicit acknowledgment',async()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const functions=source.slice(source.indexOf('  function offerFreshSession('),source.indexOf('  function enterCoachingFromGreeting('))
 const owner='active-owner',calls=[],trainingResets=[],dismissals=[]
 const prior={id:'old-protocol',courseSessionId:'introductory',personaId:'mira'}
 const context={canAutoEnterStandardScenario,standardSessionVoiceFirst,conversationLang:'ru',businessRunId:null,courseRunId:null,entryKindFor:()=>'free-method',crypto:{randomUUID:()=> 'allocated-protocol'},protocolOwnerRef:{current:owner},clarityCourseDay:()=>false,clarityCourseId:()=>null,initialBusinessCourseId:null,goalTopic:null,clarityDay:null,draftMountedRef:{current:true},
  freshRecoveryAttempt:{current:null},resumeInFlight:{current:false},draftRecovery:{owner,item:prior},resumeList:{owner,items:[prior]},personaId:'mira',COACH_ACQUAINTANCE_ID:'acquaintance',
  canResumeWithSelectedCoach:()=>true,restorePrivateDraft:()=>assert.fail('explicit new conversation must not restore an archived draft'),
  setDraftRecovery:value=>{context.draftRecovery=value;dismissals.push(value)},
  resolveEntry:()=>({scenarioVersion:'course-v5'}),
  setTrainingPreview:value=>trainingResets.push(value),
  setFreshRecovery:value=>{context.freshRecovery=value;calls.push(value?.status||'closed')},
  directRecovery:{current:{prepare:async()=>({kind:'topic',value:'Earlier topic'}),confirm:async()=>{calls.push('confirmed')},template:scope=>({sessionId:scope.courseSessionId})}},
  enterCoachingFromGreeting:(intent,options)=>{
   assert.deepEqual({...intent},{accountId:owner,personaId:'mira',courseRunId:null,courseSessionId:'introductory',kind:'free-method'})
   assert.equal(options.confirmedFresh,true);assert.equal(options.courseTemplate.sessionId,intent.courseSessionId)
   assert.equal(options.recoveryProtocolId,'allocated-protocol');calls.push('entered');return true
  },
 }
 runInNewContext(functions+'\nObject.assign(globalThis,{offerFreshSession,confirmFreshSession})',context)
 assert.equal(context.offerFreshSession('introductory'),false)
 assert.deepEqual(calls,['loading'])
 assert.deepEqual(trainingResets,[null])
 assert.deepEqual(dismissals,[null])
 assert.deepEqual(context.resumeList.items,[prior])
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(calls,['loading','ready'])
 assert.equal(context.freshRecovery.preview.value,'Earlier topic')
 assert.equal(context.freshRecovery.freshOrdinary,true)
 context.resumeList.items.push({...prior,id:'newly-listed-old-protocol'})
 await context.confirmFreshSession()
 assert.deepEqual(calls,['loading','ready','confirming','confirmed','entered','closed'])
})

test('Business S00 binds the exact purchased lesson during preparation and for each transport',async()=>{
 const source=readFileSync(new URL('../app/api/app/[...path]/route.js',import.meta.url),'utf8')
 const start=source.indexOf('    const directRecoveryContext=')
 const end=source.indexOf("    if(joined==='my-coach/session')",start)
 const lessonId='business_daybook_2',protocolId='00000000-0000-4000-8000-000000000497'
 const calls=[]
 const context={config:{encryptionKey:'synthetic'},actor:{id:'owner'},businessDaybookCoachSession:id=>id===lessonId,
  requireUUID:id=>assert.ok(typeof id==='string'&&id.length===36),transaction:(_config,_actor,fn)=>fn('db'),
  assertBusinessProtocolBinding:async(db,actor,p,lesson)=>{
   assert.equal(db,'db');assert.equal(actor.id,'owner');assert.equal(lesson,lessonId)
   if(p.id!==protocolId||p.courseScenarioVersion!=='course-v2')throw Error('BUSINESS_COURSE_PURCHASE_UNAVAILABLE')
   calls.push(p.id)
  },
  readDirectCoachDraftDecision:async()=>({decision:'bound-draft'}),
 }
 const gate=runInNewContext(source.slice(start,end)+'\ndirectRecoveryContext',context)
 const scope={courseSessionId:lessonId,courseScenarioVersion:'course-v2',protocolId}
 assert.equal((await gate(scope)).decision,null)
 assert.equal((await gate({...scope,mode:'continue',draftId:protocolId,protocolId:undefined},{includeMethodHistory:true})).decision,'bound-draft')
 await assert.rejects(gate({...scope,protocolId:'00000000-0000-4000-8000-000000000499'}),/BUSINESS_COURSE_PURCHASE_UNAVAILABLE/)
 await assert.rejects(gate({...scope,courseScenarioVersion:'stale-version'}),/BUSINESS_COURSE_PURCHASE_UNAVAILABLE/)
 assert.deepEqual(calls,[protocolId,protocolId])
})
test('fresh paid Business S00 uses the server lesson identity and refuses a stale or mismatched purchase',async()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const functions=source.slice(source.indexOf('  function offerFreshSession('),source.indexOf('  function enterCoachingFromGreeting('))
 const owner='active-owner',id='business_daybook_3',protocolId='123e4567-e89b-42d3-a456-426614174333',scopes=[],trainingResets=[]
 const businessBinding={runId:'paid-repeat',courseSessionId:id,protocolId,courseScenarioVersion:'sold-version'}
 const context={canAutoEnterStandardScenario,clarityCourseId:()=>null,clarityDay:null,goalTopic:null,courseRunId:null,businessRunId:businessBinding.runId,initialBusinessCourseId:id,entryKindFor:()=>'course',
  protocolOwnerRef:{current:owner},personaId:'mira',clarityCourseDay:()=>false,
  resumeBusy:false,resumeError:false,resumeList:{owner,items:[],businessCompleted:false,businessBinding},
  isMyCoachProtocolId:value=>value===protocolId,freshRecoveryAttempt:{current:null},resumeInFlight:{current:false},
  draftRecovery:null,COACH_ACQUAINTANCE_ID:'acquaintance',draftMountedRef:{current:true},setFreshRecovery(){},setTrainingPreview:value=>trainingResets.push(value),
  directRecovery:{current:{prepare:async scope=>{scopes.push(scope);return {kind:'none'}}}}}
 runInNewContext(functions+'\nObject.assign(globalThis,{offerFreshSession})',context)
 context.offerFreshSession('another-lesson')
 context.resumeList.businessCompleted=true;context.offerFreshSession(id)
 context.resumeList.businessCompleted=false;context.resumeList.owner='another-account';context.offerFreshSession(id)
 assert.equal(scopes.length,0)
 assert.deepEqual(trainingResets,[])
 context.resumeList.owner=owner;context.offerFreshSession(id)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(scopes.length,1)
 assert.deepEqual(trainingResets,[null])
 assert.deepEqual({...scopes[0]},{personaId:'mira',courseSessionId:id,courseScenarioVersion:'sold-version',protocolId})
})

test('the method start endpoint requires S00 before allocating a fresh or resumed method session',async()=>{
 const source=readFileSync(new URL('../app/api/app/[...path]/route.js',import.meta.url),'utf8')
 const bodyStart=source.indexOf('      requireMethodOwner(body)\n      const {courseSessionId')
 const bodyEnd=source.indexOf('    // Signed-in dialogue;',bodyStart)
 assert.ok(bodyStart>=0&&bodyEnd>bodyStart)
 const run=runInNewContext('(async body=>{'+source.slice(bodyStart,bodyEnd).trimEnd().slice(0,-1)+'})',{
  requireMethodOwner:()=>{},request:{headers:{get:()=>mode}},AppError:Error,
  requireDirectRecovery:async (body,{methodHistory}={})=>{
   assert.equal(body.courseSessionId,'introductory')
   assert.equal(Boolean(methodHistory),['continue','restart'].includes(mode))
   if(!authorized)throw Error('COACH_RECOVERY_REQUIRED')
   return methodHistory?restored:true
  },
  startCoachMethodSession:(selection,{recoveredDraft})=>{
   assert.equal(selection.courseSessionId,undefined)
   assert.equal(recoveredDraft,['continue','restart'].includes(mode)?restored:null)
   starts++
   return {methodId:'grow'}
  },
  coachMethodContext:()=>({}),methodError:error=>error,consumeRate:async()=>{},config:{},actor:{id:'owner'},
  json:data=>data,withCoachMethodCookie:response=>response,
  withSessionEmotion:async(_config,_actor,result,{session,input,includeMedia})=>{
   assert.equal(starts,projections+1);assert.equal(session.methodId,'grow');assert.equal(input.courseSessionId,'introductory');assert.equal(includeMedia,true);projections++;return result
  },
 })
 let mode=null,authorized=false,starts=0,projections=0
 const restored={decision:'saved-choice'}
 const method={personaId:'mira',methodId:'grow'}
 const scoped={...method,courseSessionId:'introductory',courseScenarioVersion:'course-v5'}
 await assert.rejects(run(method),/COACH_RECOVERY_REQUIRED/)
 await assert.rejects(run(scoped),/COACH_RECOVERY_REQUIRED/)
 assert.equal(starts,0)
 authorized=true
 assert.equal((await run(scoped)).started,true)
 mode='restart'
 assert.equal((await run(scoped)).started,true)
 mode='continue'
 assert.equal((await run(scoped)).started,true)
 assert.equal(starts,3);assert.equal(projections,3)
})

test('the browser method handshake reuses the selected S00 scope on a fresh start',async()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const fn=source.slice(source.indexOf('  async function ensureCoachMethodSession('),source.indexOf('  async function rateCoachAnswer('))
 const scope={personaId:'mira',courseSessionId:'introductory',courseScenarioVersion:'course-v5',protocolId:'selected-protocol'}
 const seen=[]
 const run=runInNewContext(fn+'\nensureCoachMethodSession',{
  methodSession:{methodSessionId:'method-session',methodId:'grow',accountId:'owner'},
  methodHandshake:{current:null},directRecoveryOrigin:{current:{protocolId:'selected-protocol'}},
  protocolOwnerRef:{current:'owner'},applyEmotionResponse:(result,options)=>{
   assert.equal(result.started,true);assert.equal(options.initial,true);assert.equal(options.sessionId,'method-session');seen.push('visual')
  },
  personaId:scope.personaId,selectedCourseId:scope.courseSessionId,conversationalScenarioVersion:scope.courseScenarioVersion,
  directRecovery:{current:{headers:async value=>{
   assert.deepEqual({...value},scope);seen.push('recovery')
   return {'X-HH-Coach-Recovery':'verified'}
  }}},
  AbortController,setTimeout,clearTimeout,fetch:async (_url,{body,headers})=>{
   seen.push('start')
   assert.equal(headers['X-HH-Coach-Recovery'],'verified')
   assert.equal(JSON.parse(body).courseSessionId,scope.courseSessionId)
   return {ok:true,json:async()=>({started:true,methodId:'grow',methodSessionId:'method-session'})}
  },
 })
 assert.equal(await run(),true)
 assert.deepEqual(seen,['recovery','start','visual'])
})

test('Personal Coaching S00 binds a choice to the saved protocol and current browser login',()=>{
 const key=randomBytes(32),now=1000000
 const actor={id:'owner',claims:{session_id:'browser-a'}}
 const current={id:'course-a',schemeKey:'grow_overload_20_v1',status:'active',
  answers:{a:'private answer',b:null},pendingFollowup:{questionId:'a',key:'review'}}
 const record={current,revision:12}
 const choices=direct.preparePersonalCoachRecovery(record,{key,actor,now})
 assert.deepEqual(choices.modes,['continue','restart'])
 assert.deepEqual(choices.preview,{schemeKey:current.schemeKey,status:'active',answeredIds:['a'],pendingQuestionId:'a'})
 assert.equal(JSON.stringify(choices).includes('private answer'),false)
 assert.equal(direct.confirmPersonalCoachRecovery(record,'continue',choices.challenge,{key,actor,now}),true)
 assert.equal(direct.confirmPersonalCoachRecovery(record,'restart',choices.challenge,{key,actor,now}),true)
 for(const [snapshot,mode,requestActor] of [[record,'start',actor],[{...record,revision:13},'restart',actor],
  [record,'continue',{...actor,claims:{session_id:'browser-b'}}],
  [{...record,current:{...current,status:'safety_hold'}},'restart',actor]]){
  assert.throws(()=>direct.confirmPersonalCoachRecovery(snapshot,mode,choices.challenge,{key,actor:requestActor,now}),/COACH_RECOVERY_REQUIRED/)
 }
 const fresh={current:null,revision:0}
 assert.deepEqual(direct.preparePersonalCoachRecovery(fresh,{key,actor,now}).modes,['start'])
 const proof=direct.issuePersonalCoachRecovery(current,{key,actor,now})
 assert.equal(direct.requirePersonalCoachRecovery(current,proof,{key,actor,now:now+60_000}),true)
 assert.throws(()=>direct.requirePersonalCoachRecovery({...current,id:'course-b'},proof,{key,actor,now}),/COACH_RECOVERY_REQUIRED/)
 assert.throws(()=>direct.requirePersonalCoachRecovery(current,proof,{key,actor,now:now+2*60*60_000}),/COACH_RECOVERY_REQUIRED/)
})

test('a fresh structured S00 grant is usable only for the exact allocated protocol',()=>{
 const key=randomBytes(32),now=1000000
 const actor={id:'owner',claims:{session_id:'browser'}}
 const scope={personaId:'mira',courseSessionId:'goal_result',sessionId:'f0000000-0000-4000-8000-000000000001',
  protocolId:'f0000000-0000-4000-8000-000000000002'}
 const context={key,actor,now,confirmed:true}
 const {challenge}=direct.prepareDirectCoachRecovery(scope,context)
 const proof=direct.confirmDirectCoachRecovery(scope,challenge,context)
 assert.equal(direct.requireDirectCoachRecovery(scope,proof,context),true)
 for(const protocolId of [undefined,'f0000000-0000-4000-8000-000000000003']){
  assert.throws(()=>direct.requireDirectCoachRecovery({...scope,protocolId},proof,context),/COACH_RECOVERY_REQUIRED/)
 }
})

test('My Page introduction intent refuses a preview for a finished or replaced meeting',async()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const functions=source.slice(source.indexOf('  function offerFreshSession('),source.indexOf('  function enterCoachingFromGreeting('))
 const owner='active-owner',states=[],trainingResets=[]
 const context={courseRunId:null,protocolOwnerRef:{current:owner},clarityCourseDay:()=>false,clarityCourseId:()=>null,initialBusinessCourseId:null,goalTopic:null,businessRunId:null,clarityDay:null,draftMountedRef:{current:true},
  freshRecoveryAttempt:{current:null},resumeInFlight:{current:false},draftRecovery:null,resumeList:{owner,items:[]},
  personaId:'mira',conversationLang:'es',COACH_ACQUAINTANCE_ID:'acquaintance',ACQUAINTANCE_PRIVATE_POLICY_VERSION:'policy',
  setFreshRecovery:value=>{context.freshRecovery=value;states.push(value.status)},
  setTrainingPreview:value=>trainingResets.push(value),
  prepareTrainingPilot:()=>assert.fail('Private continuation must never enter synthetic training'),
  appFetch:async(path,body)=>{assert.equal(path,'my-coach/session');assert.equal(body.action,'prepare');return {recovery:{proof:'expired-encounter-proof',modes:['continue','restart'],remainingSeconds:0}}},
  enterCoachingFromGreeting:()=>assert.fail('Navigation may prepare S00 but cannot start any encounter'),
 }
 const prepare=source.slice(source.indexOf('  async function prepareAcquaintanceRecovery('),source.indexOf('  async function startAcquaintanceText('))
 assert.ok(prepare.includes('async function prepareAcquaintanceRecovery'))
 runInNewContext(prepare+'\n'+functions+'\nObject.assign(globalThis,{offerFreshSession})',context)
 context.offerFreshSession('acquaintance',{requireContinue:true})
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(states,['loading','error'])
 assert.deepEqual(trainingResets,[null])
})

test('native introduction S00 waits for current owner context and keeps rejected proof only in the current panel',async()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const begin=source.indexOf('  function nativeRecoveryReady('),end=source.indexOf('  async function acceptRelaxIntent(',begin)
 assert.ok(begin>=0&&end>begin)
 const functions=source.slice(begin,end)
 const owner='active-owner',intent={kind:'acquaintance',courseSessionId:'acquaintance',accountId:owner,personaId:'mira',courseRunId:null}
 const prepared={owner,status:'ready',native:true,intent,preview:{proof:'isolated-first-visit',modes:['start'],text:true}}
 const updates=[],entries=[]
 let accept=false,onEnter=()=>{}
 const context={protocolOwnerRef:{current:owner},freshRecoveryAttempt:{current:null},freshRecovery:prepared,
  protocolOwnerReady:true,greetingIdentity:{status:'ready'},entryMemoryGrant:null,draftMountedRef:{current:true},
  setFreshRecovery:value=>{
   const next=typeof value==='function'?value(context.freshRecovery):value
   if(next!==context.freshRecovery)updates.push(next)
   context.freshRecovery=next
  },
  enterCoachingFromGreeting:(selection,options)=>{
   assert.equal(selection,intent);assert.equal(options.nativeRecovery.proof,prepared.preview.proof)
   assert.equal(options.nativeRecovery.mode,'start');entries.push(selection);onEnter();return accept
  },
  flushSync:apply=>apply(),speechRef:{current:{startSession:()=>assert.fail('Text selection must not open the microphone')}},
 }
 runInNewContext(functions+'\nObject.assign(globalThis,{nativeRecoveryReady,confirmFreshSession})',context)
 for(const patch of [{protocolOwnerReady:false},{greetingIdentity:{status:'loading'}},{entryMemoryGrant:{status:'loading'}}]){
  const old=Object.fromEntries(Object.keys(patch).map(key=>[key,context[key]]))
  Object.assign(context,patch)
  assert.equal(context.nativeRecoveryReady(),false)
  await context.confirmFreshSession('start',true)
  assert.equal(entries.length,0);assert.equal(updates.length,0)
  Object.assign(context,old)
 }
 assert.equal(context.nativeRecoveryReady(),true)
 await context.confirmFreshSession('restart',true)
 context.protocolOwnerRef.current='different-owner'
 await context.confirmFreshSession('start',true)
 context.protocolOwnerRef.current=owner
 assert.equal(entries.length,0);assert.equal(updates.length,0)
 await context.confirmFreshSession('start',true)
 assert.equal(entries.length,1);assert.equal(updates.length,1)
 assert.equal(updates[0].status,'error');assert.equal(updates[0].voiceError,null)
 assert.equal(updates[0].preview,prepared.preview);assert.equal(prepared.status,'ready')
 for(const superseded of [null,{owner,status:'ready',preview:{proof:'new-proof'}}]){
  context.freshRecovery=prepared;onEnter=()=>{context.freshRecovery=superseded}
  await context.confirmFreshSession('start',true)
  assert.equal(context.freshRecovery,superseded)
  assert.equal(updates.length,1,'A rejected stale callback must not revive a cleared or newer S00')
 }
 context.freshRecovery=prepared;onEnter=()=>{};context.draftMountedRef.current=false
 await context.confirmFreshSession('start',true)
 assert.equal(updates.length,1)
 context.draftMountedRef.current=true;accept=true
 await context.confirmFreshSession('start',true)
 assert.equal(context.freshRecovery,null);assert.equal(updates.length,2)
 assert.equal(updates[1],null)
 assert.match(source,/disabled=\{!nativeRecoveryReady\(\)\} onClick=\{event=>void confirmFreshSession\(id,event\.nativeEvent\?\.isTrusted===true\)\}/)
})

test('native session keeps historical Daybook records without announcing a separate protocol in the live controls',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const start=source.indexOf('r.draftRecorder=writer;draftRecorderRef.current=writer')
 const end=source.indexOf('r.attemptClock=createNativeAttemptClock',start)
 assert.ok(start>=0&&end>start)
 const binding=source.slice(start,end)
 assert.doesNotMatch(binding,/if\s*\(\s*recovery\?\.kind\s*===\s*['"]history['"]\s*\)\s*publish\s*\(r,\s*\{\s*notice:/)
 assert.ok(binding.includes('publish(r,{draftSaveStatus:writer.state()})'))
 assert.ok(binding.includes('if(restored)publish(r,{notice:'))
})
