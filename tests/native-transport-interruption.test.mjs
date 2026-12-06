import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createNativeRecoveryFence,nativeInterruptedAttemptId,nativePendingChoiceAction} from '../lib/coaching/native-practice-resume.mjs'
import {chooseResume,sameResume,nativeEditionChoiceRequired} from '../lib/coaching/native-resume-voice-choice.mjs'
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
test('yes is restart only for an expired single-choice checkpoint, never a two-way choice or without mic evidence',()=>{
 for(const [locale,yes] of [['ru','Да'],['en','Yes']]){
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:false}),'restart')
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:true}),null)
  assert.equal(chooseResume(yes,locale,{allowContinue:false}),null)
  assert.equal(chooseResume(yes,locale,{humanSpeech:true,allowContinue:false,rejected:true}),null)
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
 for(const anchor of ['if(requiresEditionChoice){stop(r,\'idle\');return}','captureSpec=previousSpec;r.captureSpec=captureSpec','token.dialogueEdition!==','spec:preferredSpec,previousSpec,fetcher:appFetch','decision.releaseId!==recovery.releaseId'])assert.ok(source.includes(anchor),anchor)
})
