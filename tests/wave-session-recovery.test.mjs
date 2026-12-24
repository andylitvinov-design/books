import {randomBytes,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
import ts from 'typescript'
import {threeJourneyOpening,threeJourneyTurn,waveGoalFollowupSlot} from '../lib/holistic-support/three-journeys.mjs'
import {buildWaveGoalMenu,waveGoalCheckpointForReply,waveDialoguePreferences,rememberWaveGoalQuestion} from '../lib/holistic-support/wave-goal-dialogue.mjs'
import {friendConversationReply} from '../lib/holistic-support/friend-mind.mjs'
import {waveNativeTurn} from '../lib/holistic-support/wave-native-router.mjs'
import {ruleConversationReply} from '../lib/holistic-support/rule-conversation.mjs'
import * as recovery from '../lib/holistic-support/wave-session-recovery.mjs'

const context={key:randomBytes(32),actor:{id:'owner',claims:{session_id:'browser'}},now:10000}
const scope={lane:'therapy',sessionId:randomUUID()}
const unrelated={user:'Another task',assistant:'An unrelated response.'}
const pair={user:'I chose support',assistant:threeJourneyOpening('therapy','en')}
const items=[unrelated,pair]
const consentRevision='archive-granted'

test('the native fallback cannot deliver an inferred scoped reply without S00',async()=>{
 const route=readFileSync(new URL('../app/api/holistic-agent/turn/route.js',import.meta.url),'utf8')
 const start=route.indexOf('    const waveReply=')
 const end=route.indexOf('    // Explicit opt-in',start)
 assert.ok(start>0&&end>start)
 const history=[{role:'assistant',text:'Prior state'}]
 const rules={message:'I have worked on this.',mode:'rules',locale:'en',history}
 const native={reply:'Unverified candidate.',journey:{path:'goal',stage:4}}
 const calls=[]
 const inferred=waveNativeTurn({message:'It was a hard morning.',locale:'en',history:[
  {role:'assistant',text:threeJourneyOpening('therapy','en')},
 ]})
 assert.equal(inferred.journey.path,'therapy')
 const sandbox={safety:{status:'clear'},recentUnsafe:false,judgmentPriority:false,nativeFrame:null,
  verifiedWave:null,wavePreferences:null,AppError:Error,entryInput:{message:rules.message,locale:'en',history},
  WAVE_NATIVE_ROUTER_VERSION:'native',waveNativeTurn:()=>native,
  assertWaveRecovery:async lane=>{calls.push(lane);throw Error('WAVE_RECOVERY_REQUIRED')},
  waveDialogueEntryTurn:input=>{
   assert.equal(input.path,'goal')
   assert.equal(input.continueJourney,true)
   assert.equal(input.verifiedPreferences.noQuestions,true)
   return {path:'goal',stage:4,reply:'Verified continuation.'}
  },
  finish:async reply=>reply,
  finishWaveJourney:async reply=>reply,
 }
 const run=runInNewContext('(async body=>{'+route.slice(start,end)+'})',sandbox)
 await assert.rejects(run(rules),/WAVE_RECOVERY_REQUIRED/)
 assert.deepEqual(calls,['goal'])
 sandbox.assertWaveRecovery=async lane=>{
  sandbox.verifiedWave={lane,goalCheckpoint:{stage:4,topic:'goals'}}
  sandbox.wavePreferences={noAdvice:false,noQuestions:true}
 }
 assert.equal((await run(rules)).reply,'Verified continuation.')
 sandbox.waveNativeTurn=()=>({reply:'Public help.'})
 assert.equal((await run(rules)).reply,'Public help.')
})

test('generic browser recovery cannot use a Wave journey as its fallback answer',()=>{
 const start={message:'Talk and ease tension',locale:'en'}
 assert.match(ruleConversationReply(start).id,/^journey_/)
 assert.doesNotMatch(ruleConversationReply({...start,allowJourney:false}).id,/^journey_/)
 const source=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8')
 assert.match(source,/const reviewed=ruleConversationReply\(\{message:text,locale:language,history:prior,allowJourney:false\}\)/)
 assert.match(source,/const lane=waveRecoveryHint;\s*if\(lane\)openWaveRecovery\(\s*/)
})

test('goal follow-ups stay spent after the text window, language change and stage revisit',()=>{
 const checkpoint={stage:4,topic:'money'}
 const next=(goalCheckpoint,locale='en')=>threeJourneyTurn({path:'goal',message:'My situation is manageable.',
  locale,history:[],goalCheckpoint})
 const first=next(checkpoint)
 assert.notEqual(next({...checkpoint,asked:'0001000'}).reply,first.reply)
 const seen=rememberWaveGoalQuestion(checkpoint,waveGoalFollowupSlot(checkpoint,first.reply,'en'))
 assert.equal(seen.asked,'0001000')
 assert.notEqual(next(seen).reply,first.reply)
 assert.notEqual(next(seen,'es').reply,next(checkpoint,'es').reply)
 const lapse=waveGoalCheckpointForReply({reply:'Changing stage.',stage:6},seen,[])
 const returnToStage=waveGoalCheckpointForReply({reply:'Resuming the plan.',stage:4},lapse,[])
 assert.notEqual(next(returnToStage).reply,first.reply)
 const exhausted={...checkpoint,asked:'000f000'}
 assert.equal(next(exhausted).reaction,'stage_review')
 assert.doesNotMatch(next(exhausted).reply,/[?？]/u)
 assert.equal(rememberWaveGoalQuestion(seen,waveGoalFollowupSlot(seen,'I hear you.','en')),seen)
})

test('explicit conversational boundaries survive the archive window and can be reversed',()=>{
 const lane='friend',protocolId=randomUUID(),turnId=randomUUID()
 const history=[{role:'user',text:'I have been thinking about work.'}]
 const prefs=waveDialoguePreferences([{role:'user',text:'Sin consejos y sin preguntas'}])
 assert.deepEqual(prefs,{noAdvice:true,noQuestions:true})
 assert.deepEqual(waveDialoguePreferences(history,prefs),prefs)
 assert.doesNotMatch(friendConversationReply({message:'I feel lonely',locale:'en',history,preferenceNoQuestions:true}).reply,/[?？]/u)
 const resumedPrefs=waveDialoguePreferences([{role:'user',text:'Можешь задать вопрос'}],prefs)
 assert.deepEqual(resumedPrefs,{noAdvice:true,noQuestions:false})
 assert.equal(waveDialoguePreferences([{role:'user',text:"Don't ask me a question"}],resumedPrefs).noQuestions,true)
 const older=[{role:'user',text:'No questions please.'}]
 assert.match(friendConversationReply({message:'I feel lonely',locale:'en',history:older,preferenceNoQuestions:false}).reply,/[?？]/u)
 for(const selected of ['therapy','consultation','goal']){
  const result=threeJourneyTurn({path:selected,message:'What next',locale:'en',history,verifiedPreferences:prefs})
  assert.doesNotMatch(result.reply,/[?？]/u)
 }
 const contextWithConsent={...context,consentRevision}
 const pair={user:'I still want to talk.',assistant:'I am listening.'}
 const receipt=recovery.issueWaveArchiveReceipt({lane,protocolId,mode:'start',preferences:prefs},turnId,pair,contextWithConsent)
 const wave=recovery.readWaveArchiveReceipt(receipt,turnId,pair,contextWithConsent)
 assert.deepEqual(wave.preferences,prefs)
 const archive={consent:true,consentRevision,items:[{...pair,wave}]}
 const request={lane,sessionId:randomUUID()}
 const prepared=recovery.prepareWaveRecovery(request,archive,context)
 assert.deepEqual(prepared.preferences,prefs)
 const resumed=recovery.confirmWaveRecovery(request,archive,'continue',prepared.challenge,context)
 const grant=recovery.requireWaveRecovery(lane,resumed.proof,context)
 assert.deepEqual(grant.preferences,prefs)
 assert.deepEqual(resumed.preferences,prefs)
 const changed=recovery.advanceWaveRecovery(grant,{preferences:resumedPrefs},context)
 assert.deepEqual(recovery.requireWaveRecovery(lane,changed,context).preferences,resumedPrefs)
 assert.throws(()=>recovery.requireWaveRecovery(lane,changed.replace(':p1',':p0'),context),/WAVE_RECOVERY_REQUIRED/)
 assert.equal(recovery.requireWaveRecovery(lane,recovery.confirmWaveRecovery(request,archive,'restart',prepared.challenge,context).proof,context).preferences,null)
})

test('the selected goal stage survives a reply window with no authored stage marker',()=>{
 const checkpoint={stage:4,topic:'money'}
 const history=[{role:'user',text:'Saving monthly is possible.'},{role:'assistant',text:'I hear you.'}]
 const answer=threeJourneyTurn({path:'goal',message:'I have several resources to consider.',locale:'en',history,goalCheckpoint:checkpoint})
 assert.equal(answer.stage,4)
 const switched=threeJourneyTurn({path:'goal',message:'Step 6',locale:'en',history,goalCheckpoint:checkpoint})
 assert.equal(switched.stage,6)
 assert.deepEqual(waveGoalCheckpointForReply({reply:switched.reply,stage:switched.stage},checkpoint,history),
  {stage:6,topic:'money'})
 assert.deepEqual(waveGoalCheckpointForReply({reply:'I hear you.',stage:null},checkpoint,history),checkpoint)
 assert.equal(waveGoalCheckpointForReply({reply:buildWaveGoalMenu('business','en').reply,stage:null},checkpoint,history),null)
})

test('encrypted goal checkpoint is signed through archive and S00 without refreshing the grant expiry',()=>{
 const lane='goal',protocolId=randomUUID(),turnId=randomUUID(),goalCheckpoint={stage:4,topic:'money',asked:'0001000'}
 const pair={user:'This would help',assistant:'How could you make that simpler?'}
 const auth={...context,consentRevision}
 const grant={lane,protocolId,mode:'start',choiceAt:context.now,goalCheckpoint}
 const receipt=recovery.issueWaveArchiveReceipt(grant,turnId,pair,auth)
 const wave=recovery.readWaveArchiveReceipt(receipt,turnId,pair,auth)
 assert.deepEqual(wave.goalCheckpoint,goalCheckpoint)
 const legacyHex={...goalCheckpoint,asked:'e000000'}
 const legacyReceipt=recovery.issueWaveArchiveReceipt({...grant,goalCheckpoint:legacyHex},turnId,pair,auth)
 assert.deepEqual(recovery.readWaveArchiveReceipt(legacyReceipt,turnId,pair,auth).goalCheckpoint,legacyHex)
 const archive={consent:true,consentRevision,items:Array.from({length:8},(_,index)=>({...pair,user:'Response '+index,wave}))}
 const scope={lane,sessionId:randomUUID()}
 const prepared=recovery.prepareWaveRecovery(scope,archive,context)
 assert.deepEqual(prepared.goalCheckpoint,goalCheckpoint)
 const resumed=recovery.confirmWaveRecovery(scope,archive,'continue',prepared.challenge,context)
 assert.equal(resumed.history.length,12)
 assert.equal(resumed.history[0].text,'Response 2')
 const picked=recovery.requireWaveRecovery(lane,resumed.proof,context)
 assert.deepEqual(picked.goalCheckpoint,goalCheckpoint)
 assert.throws(()=>recovery.requireWaveRecovery(lane,resumed.proof.replace('0001000','0000000'),context),/WAVE_RECOVERY_REQUIRED/)
 const advanced=recovery.advanceWaveRecovery(picked,{goalCheckpoint:{stage:6,topic:'money'}},{...context,now:context.now+2500})
 assert.equal(recovery.requireWaveRecovery(lane,advanced,{...context,now:context.now+2500}).choiceAt,context.now)
 assert.equal(recovery.requireWaveRecovery(lane,advanced,{...context,now:context.now+2500}).goalCheckpoint.stage,6)
 assert.throws(()=>recovery.requireWaveRecovery(lane,advanced.replace('6~money','7~money'),{...context,now:context.now+2500}),/WAVE_RECOVERY_REQUIRED/)
 assert.throws(()=>recovery.requireWaveRecovery(lane,advanced,{...context,now:context.now+2*60*60_000}),/WAVE_RECOVERY_REQUIRED/)
 const restarted=recovery.confirmWaveRecovery(scope,archive,'restart',prepared.challenge,context)
 assert.equal(recovery.requireWaveRecovery(lane,restarted.proof,context).goalCheckpoint,null)
})

test('one Wave reply covers several goal fields and resumes at an unanswered question',()=>{
 const previous={stage:4,topic:'work'}
 const message='My first step is to update my portfolio. My main obstacle is limited time. My support is my mentor.'
 const reply=threeJourneyTurn({path:'goal',message,goalCheckpoint:previous}).reply
 assert.match(reply,/smallest version/i)
 const goalCheckpoint=waveGoalCheckpointForReply({reply,stage:4,message},previous,[])
 assert.ok(goalCheckpoint.evidence)
 assert.equal(goalCheckpoint.asked,undefined)
 const turnId=randomUUID(),protocolId=randomUUID(),lane='goal'
 const pair={user:message,assistant:reply},auth={...context,consentRevision}
 const receipt=recovery.issueWaveArchiveReceipt({lane,protocolId,mode:'start',goalCheckpoint},turnId,pair,auth)
 const wave=recovery.readWaveArchiveReceipt(receipt,turnId,pair,auth)
 assert.deepEqual(wave.goalCheckpoint,goalCheckpoint)
 const archive={consent:true,consentRevision,items:[{...pair,wave}]}
 const scope={lane,sessionId:randomUUID()}
 const prepared=recovery.prepareWaveRecovery(scope,archive,context)
 const continued=recovery.confirmWaveRecovery(scope,archive,'continue',prepared.challenge,context)
 const recovered=recovery.requireWaveRecovery(lane,continued.proof,context).goalCheckpoint
 assert.deepEqual(recovered,goalCheckpoint)
 const atStage=stage=>threeJourneyTurn({path:'goal',message:'I can tell you more.',goalCheckpoint:{...recovered,stage}}).reply
 assert.match(atStage(3),/past experience/i)
 assert.match(atStage(5),/when does this obstacle/i)
 assert.equal(recovery.requireWaveRecovery(lane,recovery.confirmWaveRecovery(scope,archive,'restart',prepared.challenge,context).proof,context).goalCheckpoint,null)
 assert.equal(waveGoalCheckpointForReply({reply,stage:4,topic:'money',message:'Step 4'},goalCheckpoint,[]).evidence,undefined)
})

test('Wave goal coverage accepts explicit self-report in RU and ES and withholds ambiguous fields',()=>{
 const previous={stage:4,topic:'goals'}
 const update=message=>waveGoalCheckpointForReply({reply:'I hear you.',stage:4,message},previous,[])
 const russian=update('Мой первый шаг — обновить портфолио. Главное препятствие — нехватка времени.')
 const spanish=update('Mi primer paso es actualizar mi portafolio. Mi principal obstáculo es la falta de tiempo.')
 assert.ok(russian.evidence)
 assert.equal(russian.evidence,spanish.evidence)
 for(const message of [
  'My first step is to update my portfolio. My first step is to call my mentor.',
  'Is my first step to update my portfolio?',
  'She said my first step is to update my portfolio.',
  'My first step is not clear yet.',
  '«Мой первый шаг — обновить портфолио».',
 ])assert.equal(update(message).evidence,undefined,message)
 assert.equal(waveGoalCheckpointForReply({reply:'I hear you.',stage:4,message:'My first step is undecided.'},
  russian,[]).evidence,update('My main obstacle is limited time.').evidence)
})

test('actual route signs its goal response and persists the same checkpoint in the archive receipt',async()=>{
 const route=readFileSync(new URL('../app/api/holistic-agent/turn/route.js',import.meta.url),'utf8')
 const start=route.indexOf('      let archiveWave=')
 const end=route.indexOf('      return auth.apply',start)
 assert.ok(end>start&&start>0)
 const turnId=randomUUID(),protocolId=randomUUID(),prior={stage:4,topic:'money'}
 const verifiedWave={lane:'goal',protocolId,mode:'start',choiceAt:context.now,goalCheckpoint:prior}
 const body={message:'Step 6',history:[],waveTurnId:turnId,locale:'en'}
 const run=runInNewContext('(async(data,archiveLane,archiveTopic)=>{'+route.slice(start,end)+'return data})',{
  verifiedWave,body,waveGoalCheckpointForReply,waveGoalFollowupSlot,rememberWaveGoalQuestion,
  advanceWaveRecovery:recovery.advanceWaveRecovery,recoveryContext:context,wavePreferences:{noAdvice:true,noQuestions:false},
  issueWaveArchiveReceipt:recovery.issueWaveArchiveReceipt,readOwnChatHistoryConsentRevision:async()=>consentRevision,
  validateChatPair:(user,assistant)=>({user,assistant}),process:{env:{HH_AGENT_CHAT_HISTORY_ENABLED:'true'}},
  config:{},actor:context.actor,Date:{now:()=>context.now},
 })
 const reply=threeJourneyTurn({path:'goal',message:body.message,locale:'en',history:[],goalCheckpoint:prior}).reply
 const output=await run({reply,journey:{stage:6}},'goal',null)
 const expected={stage:6,topic:'money',asked:'0000010'}
 assert.deepEqual(recovery.requireWaveRecovery('goal',output.waveRecoveryProof,context).goalCheckpoint,expected)
 const pair={user:body.message,assistant:output.reply}
 assert.deepEqual(recovery.readWaveArchiveReceipt(output.waveReceipt,turnId,pair,{...context,consentRevision}).goalCheckpoint,expected)
 body.message='My first step is to compare my actual expenses. My main obstacle is irregular income.'
 const typed=await run({reply:'What would the smallest version of that step be?',journey:{stage:4}},'goal',null)
 const checkpoint=recovery.requireWaveRecovery('goal',typed.waveRecoveryProof,context).goalCheckpoint
 assert.ok(checkpoint.evidence)
 assert.equal(checkpoint.asked,'0004000')
 assert.deepEqual(recovery.readWaveArchiveReceipt(typed.waveReceipt,turnId,
  {user:body.message,assistant:typed.reply},{...context,consentRevision}).goalCheckpoint,checkpoint)
 assert.throws(()=>recovery.requireWaveRecovery('goal',typed.waveRecoveryProof.replace('~v'+checkpoint.evidence,'~v31'),context),
  /WAVE_RECOVERY_REQUIRED/)
 assert.equal((await run({reply:'Some other reply.'},'therapy',null)).waveReceipt,undefined)
})

test('verified Friend turns restore the same protocol across reloads and exclude other sessions',()=>{
 const lane='friend',protocolId=randomUUID(),olderProtocolId=randomUUID(),turnId=randomUUID()
 const recoveryContext={...context,consentRevision}
 const friend={user:'I moved yesterday.',assistant:'What feels different today?'}
 const attr={lane,protocolId,mode:'start'}
 const issue=options=>recovery.issueWaveArchiveReceipt(attr,turnId,friend,options)
 const receipt=issue(recoveryContext)
 const metadata=recovery.readWaveArchiveReceipt(receipt,turnId,friend,recoveryContext)
 assert.deepEqual(metadata,{...attr,choiceAt:context.now})
 for(const attempt of [
  [randomUUID(),friend,recoveryContext],
  [turnId,{...friend,user:'Changed the message.'},recoveryContext],
  [turnId,friend,{...recoveryContext,consentRevision:'renewed'}],
  [turnId,friend,{...recoveryContext,actor:{...context.actor,id:'other'}}],
 ])assert.throws(()=>recovery.readWaveArchiveReceipt(receipt,...attempt),/WAVE_RECOVERY_REQUIRED/)
 const previous={user:'First reply',assistant:'I hear you.',wave:metadata}
 const archive={consent:true,consentRevision,items:[
  {...unrelated,wave:{...metadata,protocolId:olderProtocolId}},previous,{...friend,wave:metadata},pair,
 ]}
 const request={lane,sessionId:randomUUID()}
 const prepared=recovery.prepareWaveRecovery(request,archive,context)
 assert.deepEqual(prepared.modes,['continue','restart'])
 assert.equal(prepared.pendingQuestion,friend.assistant)
 const continued=recovery.confirmWaveRecovery(request,archive,'continue',prepared.challenge,context)
 assert.equal(recovery.requireWaveRecovery(lane,continued.proof,context).protocolId,protocolId)
 assert.deepEqual(continued.history.map(row=>row.text),[previous.user,previous.assistant,friend.user,friend.assistant])
 const restarted=recovery.confirmWaveRecovery(request,archive,'restart',prepared.challenge,context)
 assert.equal(recovery.requireWaveRecovery(lane,restarted.proof,context).protocolId,request.sessionId)
 assert.deepEqual(restarted.history,[])
})

test('Wave S00 can continue only the matching consented journey and does not expose other history',()=>{
 const archive={consent:true,consentRevision,items}
 const prepared=recovery.prepareWaveRecovery(scope,archive,context)
 assert.deepEqual(prepared.modes,['continue','restart'])
 assert.match(prepared.pendingQuestion,/\?$/)
 assert.equal(JSON.stringify(prepared).includes(unrelated.user),false)
 const continued=recovery.confirmWaveRecovery(scope,archive,'continue',prepared.challenge,context)
 assert.deepEqual(continued.history,items.slice(1).flatMap(({user,assistant})=>[{role:'user',text:user},{role:'assistant',text:assistant}]))
 const restarted=recovery.confirmWaveRecovery(scope,archive,'restart',prepared.challenge,context)
 assert.deepEqual(restarted.history,[])
 assert.equal(recovery.requireWaveRecovery(scope.lane,continued.proof,context).mode,'continue')
 assert.equal(recovery.requireWaveRecovery(scope.lane,restarted.proof,context).mode,'restart')
 assert.throws(()=>recovery.requireWaveRecovery('friend',continued.proof,context),/WAVE_RECOVERY_REQUIRED/)
 assert.throws(()=>recovery.confirmWaveRecovery(scope,{...archive,items:[...items,unrelated]},'continue',prepared.challenge,context),/WAVE_RECOVERY_REQUIRED/)
 assert.throws(()=>recovery.requireWaveRecovery('therapy',continued.proof,{...context,actor:{id:'owner',claims:{session_id:'another'}}}),/WAVE_RECOVERY_REQUIRED/)
})

test('missing provenance or denied retention allows an explicit memoryless Start only',()=>{
 for(const [lane,archive] of [['friend',{consent:true,consentRevision,items}],['therapy',{consent:false,items}]]){
  const input={lane,sessionId:scope.sessionId}
  const prepared=recovery.prepareWaveRecovery(input,archive,context)
  assert.deepEqual(prepared.modes,['start'])
  assert.equal(prepared.pendingQuestion,null)
  assert.throws(()=>recovery.confirmWaveRecovery(input,archive,'continue',prepared.challenge,context),/WAVE_RECOVERY_REQUIRED/)
  assert.throws(()=>recovery.requireWaveRecovery(lane,prepared.challenge,context),/WAVE_RECOVERY_REQUIRED/)
  assert.deepEqual(recovery.confirmWaveRecovery(input,archive,'start',prepared.challenge,context).history,[])
 }
})

test('the Wave route enforces the grant after safety and checks revoked history permission',async()=>{
 const route=readFileSync(new URL('../app/api/holistic-agent/turn/route.js',import.meta.url),'utf8')
 const safety=route.indexOf('if (recentUnsafe && safety.status')
 const verified=route.indexOf('if(safety.status==="clear"&&recoveryLane')
 assert.ok(verified>safety&&verified<route.indexOf('const scopedJourney='))
 assert.ok(verified<route.indexOf('const friendTurn='))
 assert.match(route,/if\(entryNavigation\?\.path&&entryNavigation\.path!==recoveryLane\)\{\s*await assertWaveRecovery/)
 const block=route.slice(route.indexOf('const recoveryLane='),route.indexOf('// Read-only plan after authentication'))
 let token=null,revision=null
 const run=runInNewContext('(async(body,safety)=>{'+block+'return wavePreferences})',{
  requireWaveRecovery:recovery.requireWaveRecovery,recoveryContext:context,AppError:Error,
  waveHistoryConsentStamp:recovery.waveHistoryConsentStamp,readOwnChatHistoryConsentRevision:async()=>revision,
  config:{},actor:context.actor,process:{env:{HH_AGENT_CHAT_HISTORY_ENABLED:'true'}},waveDialoguePreferences,waveRecoveryLane:null,
  request:{headers:{get:()=>token}},
 })
 const turn={journeyPath:'therapy',mode:'rules',message:'Keep going.',history:[]}
 await assert.rejects(run(turn,{status:'clear'}),/WAVE_RECOVERY_REQUIRED/)
 await run(turn,{status:'urgent'})
 const archive={consent:true,consentRevision,items}
 const challenge=recovery.prepareWaveRecovery(scope,archive,context).challenge
 token=recovery.confirmWaveRecovery(scope,archive,'continue',challenge,context).proof
 await assert.rejects(run(turn,{status:'clear'}),/WAVE_RECOVERY_REQUIRED/)
 revision='revoked-then-reenabled'
 await assert.rejects(run(turn,{status:'clear'}),/WAVE_RECOVERY_REQUIRED/)
 revision=consentRevision
 assert.equal((await run(turn,{status:'clear'})).noQuestions,false)
 const current=recovery.requireWaveRecovery(scope.lane,token,context)
 token=recovery.advanceWaveRecovery(current,{preferences:{noAdvice:true,noQuestions:true}},context)
 const attemptedOverride={...turn,journeyNoAdvice:false,journeyNoQuestions:false,
  history:[{role:'user',text:'You can ask me a question.'}]}
 assert.equal((await run(attemptedOverride,{status:'clear'})).noQuestions,true)
 assert.equal((await run({...attemptedOverride,message:'You can ask me a question.'},{status:'clear'})).noQuestions,false)
 await assert.rejects(run({...turn,mode:'owned'},{status:'clear'}),/WAVE_RECOVERY_REQUIRED/)
})

test('the actual Wave client keeps first substantive output behind an explicit recovery choice',async()=>{
 const source=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8')
 const guestBranch=source.indexOf('if((compact||waveLane)&&!authenticated&&mode==="rules")')
 assert.ok(guestBranch>0&&guestBranch<source.indexOf('const sendAgentTurn='))
 const implementation=source.slice(source.indexOf('  function openWaveRecovery('),source.indexOf('  // Restore consented account context'))
 const code=ts.transpileModule(implementation,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
 const events=[]
 const mocks={authenticated:true,crypto:{randomUUID},waveRecovery:null,
  waveRecoveryAttempt:{current:null},waveActive:{current:null},journeyPrefsRef:{current:{}},
  followTail:{current:false},setNewBelow(){},
  setWaveRecovery(value){mocks.waveRecovery=value},
  setMessages(value){events.push(['history',value.length])},
  waveRecoveryRequest:async body=>{
   events.push([body.action])
   return body.action==='prepare-recovery'?{challenge:'prepared',modes:['start']}:{proof:'verified',history:[]}
  },
 }
 for(const setter of ['setMode','setProSelected','setAxisRef','setUseSavedTests','setUseSavedHistory','setUseAgentMemory','setFormat'])mocks[setter]=()=>{}
 const client=runInNewContext(code+'\n;({openWaveRecovery,chooseWaveRecovery})',mocks)
 client.openWaveRecovery('friend',()=>events.push(['first reply']))
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(events,[['prepare-recovery']])
 await client.chooseWaveRecovery('continue')
 assert.deepEqual(events,[['prepare-recovery']])
 await client.chooseWaveRecovery('start')
 assert.deepEqual(events,[['prepare-recovery'],['confirm-recovery'],['history',0],['first reply']])
 assert.equal(mocks.waveActive.current.proof,'verified')
 mocks.authenticated=false
 client.openWaveRecovery('therapy',()=>events.push(['guest reply']))
 assert.equal(events.length,4)
 await client.chooseWaveRecovery('start')
 assert.deepEqual(events.slice(4),[['history',0],['guest reply']])
})

test('a continued Friend session keeps the same scoped transport and saves only verified pairs',()=>{
 const source=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8')
 assert.match(source,/const inFriend=supportSelection\?\.mode==="talk"\|\|waveActive\.current\?\.lane==="friend"/)
 assert.match(source,/const goalNavigation=judgmentChoice===null&&waveActive\.current\?\.lane!=="friend"/)
 assert.match(source,/companionMode:waveLane==="friend"&&mode==="rules"\?"friend":null/)
 assert.match(source,/privateTranscript\.savePair\(text,reply,\{turnId:waveTurnId,receipt:data\.waveReceipt\}\)/)
})

test('the optional browser interview requires S00 and separate interview consent without reading account history',async()=>{
 const source=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8')
 const recovery=source.slice(source.indexOf('  function openWaveRecovery('),source.indexOf('  // Restore consented account context'))
 const interview=source.slice(source.indexOf('  function offerPsychologistInterview('),source.indexOf('  function leavePsychologistInterview('))
 const code=ts.transpileModule(recovery+'\n'+interview,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
 const former={role:'assistant',text:'Earlier private interview',localOnly:true}
 const regular={role:'assistant',text:'Ordinary chat'}
 const mocks={authenticated:true,busy:false,locale:'en',waveRecovery:null,psychInterview:'off',messages:[former,regular],
  waveRecoveryAttempt:{current:null},waveActive:{current:null},lastAnswerRef:{current:null},alternativeAbortRef:{current:null},
  followTail:{current:false},voice:{stopDialogue(){}},
  waveRecoveryRequest(){assert.fail('Local interview requested account history')},
  crypto:{randomUUID(){assert.fail('Local interview issued an account session ID')}},
  clearWaveRecovery(){mocks.waveActive.current=null;mocks.waveRecoveryAttempt.current=null;mocks.waveRecovery=null},
  setWaveRecovery(value){mocks.waveRecovery=value},
  setPsychInterview(value){mocks.psychInterview=value},
  setMessages(update){mocks.messages=typeof update==='function'?update(mocks.messages):update},
  wavePsychologistQuestion(){return 'Opening authored topic question'},
 }
 for(const match of interview.matchAll(/\b(set[A-Z]\w*)\(/g))mocks[match[1]]??=()=>{}
 const client=runInNewContext(code+'\n;({offerPsychologistInterview,consentPsychologistInterview,chooseWaveRecovery,cancelWaveRecovery})',mocks)
 const existing={lane:'friend',proof:'previous choice'}
 mocks.waveActive.current=existing
 client.offerPsychologistInterview()
 assert.equal(mocks.psychInterview,'off')
 assert.equal(mocks.waveActive.current,existing)
 assert.equal(mocks.waveRecovery.modes.join(','),'start')
 client.cancelWaveRecovery()
 assert.equal(mocks.waveRecovery,null)
 assert.equal(mocks.waveActive.current,existing)
 client.offerPsychologistInterview()
 client.consentPsychologistInterview()
 assert.equal(mocks.psychInterview,'off')
 await client.chooseWaveRecovery('continue')
 assert.equal(mocks.psychInterview,'off')
 await client.chooseWaveRecovery('start')
 assert.equal(mocks.psychInterview,'pending')
 assert.equal(mocks.waveRecovery,null)
 assert.equal(mocks.waveActive.current,null)
 assert.equal(mocks.messages.some(row=>row===former),false)
 assert.equal(mocks.messages.some(row=>row===regular),true)
 assert.equal(mocks.messages.some(row=>row.text==='Opening authored topic question'),false)
 client.consentPsychologistInterview()
 assert.equal(mocks.psychInterview,'active')
 assert.equal(mocks.messages.at(-1).text,'Opening authored topic question')
 assert.equal(mocks.messages.at(-1).localOnly,true)
 assert.match(source,/if\(\(psychInterview==="pending"\|\|waveRecoveryAttempt\.current\?\.lane===null\)&&judgmentChoice===null\)/)
})

test('returning to the entry menu clears the browser goal grant',()=>{
 const source=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8')
 assert.ok(source.includes('if(!goalNavigation.path)clearWaveRecovery()'))
 assert.ok(source.includes('if(!data.journey.path)clearWaveRecovery()'))
})
