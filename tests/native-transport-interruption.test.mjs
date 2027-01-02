import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createNativeRecoveryFence,nativeInterruptedAttemptId,nativePendingChoiceAction,nativeParkedEntryEligible,nativeParkedCheckpointMatches} from '../lib/coaching/native-practice-resume.mjs'
import {chooseResume,sameResume,nativeEditionChoiceRequired,resumeChoiceText,resumeContinueQuestion} from '../lib/coaching/native-resume-voice-choice.mjs'
const scope={accountId:'owner',personaId:'sofia',locale:'ru',program:'anti-stress',courseSessionId:'anti_stress_mini',captureSpec:{version:4,releaseId:'original'}}
test('interruption cannot silently bind a new or different attempt',()=>{
 const fence=createNativeRecoveryFence()
 fence.setAccount('owner')
 assert.equal(fence.matches(scope,{kind:'new'}),true)
 fence.remember(scope,'attempt-A')
 for(const recovery of [{kind:'new'},{kind:'history'},{kind:'resume',entry:{id:'attempt-B'}},null])assert.equal(fence.matches(scope,recovery),false)
 assert.equal(fence.matches(scope,{kind:'resume',entry:{id:'attempt-A'}}),true)
 for(const changed of [{personaId:'mira'},{locale:'en'},{program:'clarity'},{courseSessionId:'other'},{captureSpec:{version:5}},{captureSpec:{version:4,releaseId:'other'}}])assert.equal(fence.matches({...scope,...changed},{kind:'new'}),true)
 assert.equal(fence.matches({...scope,accountId:'other'},{kind:'new'}),false)
 fence.clear(scope)
 assert.equal(fence.matches(scope,{kind:'new'}),true)
 fence.remember(scope,'attempt-A');fence.setAccount('other');fence.setAccount('owner')
 assert.equal(fence.matches(scope,{kind:'new'}),true)
})
test('only an unfinished established attempt or pending choice gets fenced',()=>{
 const active={started:true,reviewedSave:{status:()=>({cursor:'f2'})},protocolCapture:{snapshot:()=>({id:'attempt-A'})}}
 assert.equal(nativeInterruptedAttemptId(active),'attempt-A')
 assert.equal(nativeInterruptedAttemptId({...active,started:false}),null)
 assert.equal(nativeInterruptedAttemptId({...active,reviewedSave:{status:()=>({cursor:'complete'})}}),null)
 assert.equal(nativeInterruptedAttemptId({pendingRecovery:{kind:'resume',entry:{id:'attempt-B'}}}),'attempt-B')
})
test('pending voice choice resumes without replaying a completed question or re-asking an accepted choice',()=>{
 const r={started:true,pendingRecovery:{kind:'resume'},ready:true,socket:{readyState:1},inputGate:{waitingForAnswer:()=>false}}
 assert.equal(nativePendingChoiceAction(r),'clarify')
 for(const changed of [{started:false},{parked:true},{ready:false},{resolvingRecovery:true},{socket:{readyState:3}},{pendingRecovery:null}])assert.equal(nativePendingChoiceAction({...r,...changed}),'wait')
 for(const changed of [{coachPending:true},{playing:true},{userSpeech:true},{waitingForAnswer:()=>true}])assert.equal(nativePendingChoiceAction({...r,inputGate:{...r.inputGate,...changed}}),'wait')
 assert.equal(nativePendingChoiceAction({...r,recoveryAction:'continue'}),'resolve')
 assert.equal(nativePendingChoiceAction({...r,recoveryAction:'restart'}),'resolve')
})
test('expired transport checkpoint requires the explicit restart command; yes is never restart',()=>{
 for(const [locale,yes,command] of [['ru','Да','Новая сессия'],['en','Yes','New session']]){
  const invitation=resumeChoiceText(locale,'sofia',false)
  assert.match(invitation,locale==='ru'?/новая сессия/:/new session/i)
  assert.equal(resumeContinueQuestion(invitation,locale),false)
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:false}),null)
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:false,continueOffered:true}),null)
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:true}),null)
  assert.equal(chooseResume(yes,locale,{allowContinue:false}),null)
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:false,rejected:true}),null)
  assert.equal(chooseResume(command,locale,{humanSpeech:true,allowContinue:false}),'restart')
  assert.equal(chooseResume(command,locale,{allowContinue:false}),null)
  assert.equal(chooseResume(command,locale,{humanSpeech:true,allowContinue:false,rejected:true}),null)
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:true,continueOffered:true}),'continue')
 }
})
test('real native component routes transport failure and expiry through recovery without cold mint',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 for(const anchor of ['if(!canResumeNativePractice(r)){interruptTransport(r);return}','r.timer=setTimeout(()=>finishProviderWindow(r)','if(!matchesRecoveryFence(recovery))','if(!sameConnection())return','nativePendingChoiceAction(r)','recoveryChoice:setRecoveryChoice','continueConnection(r)','r.recoveryAction=action','interruptedAttempts.remember(r,id)'])assert.ok(source.includes(anchor),anchor)
})

test('cross-edition return is resolved before mint and stale editions never match',()=>{
 const preferred={releaseId:'new'},previous={releaseId:'old'}
 const r={kind:'resume',entry:{id:'A',revision:2},cursor:'f2',remaining:70,releaseId:'old'}
 assert.equal(nativeEditionChoiceRequired(r,preferred,previous),true)
 assert.equal(nativeEditionChoiceRequired({...r,releaseId:'new'},preferred,previous),false)
 assert.equal(nativeEditionChoiceRequired(r,preferred,null),false)
 assert.equal(nativeEditionChoiceRequired({kind:'new'},preferred,previous),false)
 assert.equal(sameResume(r,{...r}),true)
 assert.equal(sameResume(r,{...r,releaseId:'new'}),false)
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 for(const anchor of ['if(requiresEditionChoice){stop(r,\'idle\');return}','captureSpec=previousFor(recovery);r.captureSpec=captureSpec','token.dialogueEdition!==','spec:preferredSpec,previousSpec,olderSpecs,fetcher:appFetch','decision.releaseId!==recovery.releaseId'])assert.ok(source.includes(anchor),anchor)
})

test('explicit parked entry can ask on the original admitted socket, not on a technical reconnect',()=>{
 const snapshot={id:'attempt-A',rows:[{fieldId:'f',status:'confirmed',value:'neutral'}]}
 const status={state:'saved',revision:2,cursor:'f2',savedCursor:'f2',elapsed:25,savedElapsed:25,entryCheck:null,savedEntryCheck:null,pendingOperations:0,reviewed:snapshot.rows}
 const r={parked:true,started:true,entryReady:true,entrySaved:true,ready:true,socket:{readyState:1},token:{},expiresAtMs:20000,reviewedSave:{status:()=>status},protocolCapture:{snapshot:()=>snapshot}}
 const options={explicit:true,pinnedEdition:true,now:1000}
 assert.equal(nativeParkedEntryEligible(r,options),true)
 for(const change of [{explicit:false},{pinnedEdition:false},{now:6000}])assert.equal(nativeParkedEntryEligible(r,{...options,...change}),false)
 for(const change of [{parked:false},{closed:true},{entrySaved:false},{entryReady:false},{pendingRecovery:{}},{resolvingRecovery:true},{ready:false},{socket:{readyState:3}},{token:null},{reviewedSave:{status:()=>({...status,reviewed:[]})}}])assert.equal(nativeParkedEntryEligible({...r,...change},options),false)
 const recovery={kind:'resume',entry:{id:snapshot.id,revision:2},cursor:'f2',elapsed:25,remaining:90}
 assert.equal(nativeParkedCheckpointMatches(snapshot,status,recovery),true)
 for(const changed of [{kind:'new'},{entry:{id:'other',revision:2}},{entry:{id:snapshot.id,revision:3}},{cursor:'f3'},{elapsed:26},{remaining:0}])assert.equal(nativeParkedCheckpointMatches(snapshot,status,{...recovery,...changed}),false)
 for(const changed of [{state:'error'},{pendingOperations:1},{savedCursor:'f1'},{savedElapsed:24},{savedEntryCheck:{}}])assert.equal(nativeParkedCheckpointMatches(snapshot,{...status,...changed},recovery),false)
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('start(trusted,topic,null,true)'))
 assert.ok(source.includes('if(explicitEntry&&r.prepareReentry)'))
 assert.ok(source.includes('r.pendingRecovery=recovery;r.started=false;r.entryReady=false;r.entrySaved=false'))
 assert.ok(source.includes("if(action==='restart'){sessionId=crypto.randomUUID();r.resumeCursor=null"))
 const prepare=source.slice(source.indexOf('r.prepareReentry=async'),source.indexOf("step='protocol-recovery'",source.indexOf('r.prepareReentry=async')))
 assert.ok(prepare.indexOf('await r.reviewedSave.flush()')<prepare.indexOf('await findNativeSessionCheckpoint'))
 assert.ok(prepare.indexOf('nativeParkedCheckpointMatches')<prepare.indexOf('r.pendingRecovery=recovery'))
 assert.doesNotMatch(prepare,/native-live-token|expiresAtMs\s*=|attemptClock\.start/)
})
