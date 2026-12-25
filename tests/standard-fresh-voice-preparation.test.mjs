import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
const begin=source.indexOf('  // An explicitly requested voice restore may fail'),end=source.indexOf('  async function acceptRelaxIntent',begin)
assert.ok(begin>=0&&end>begin)
const effect=source.slice(begin,end)
const owner='owner-fixture',id='module_tarot_session_v1'
function fixture(overrides={}){
 const calls=[],context={freshRecovery:{standardVoiceDraftUnavailable:true,owner,id},protocolOwnerRef:{current:owner},standardVoiceOffer:true,protocolOwnerReady:true,resumeBusy:false,resumeInFlight:{current:false},freshRecoveryAttempt:{current:null},draftRecovery:null,greetingEntered:{current:false},channelEntry:null,courseRunId:null,businessRunId:null,personaId:'mira',standardScenarioTopic:i=>i===id,useEffect:cb=>cb(),offerFreshSession:(...args)=>calls.push(args),...overrides}
 runInNewContext(effect,context)
 return calls
}
test('explicit voice failure preloads only the fresh proposal with no output, confirmed entry or text fallback',()=>{
 const calls=fixture();assert.equal(calls.length,1)
 const [course,options]=calls[0];assert.equal(course,id);assert.equal(options.freshStandardVoice,true)
 assert.equal(options.intent.startVoice,true);assert.equal(options.intent.autoEnterModule,false)
 assert.equal(options.intent.accountId,owner);assert.equal(options.intent.courseSessionId,id)
 assert.match(effect,/offerFreshSession\(id,\{freshStandardVoice:true,intent:/)
 assert.doesNotMatch(effect,/\.confirm\(|startSession|startStandardSession|prepareStandardOutput|getUserMedia/)
})
test('no fresh preparation when stale, unapproved, busy or another session is active',()=>{
 for(const overrides of [{freshRecovery:{owner,id}},{freshRecovery:{standardVoiceDraftUnavailable:true,owner:'other',id}},{standardVoiceOffer:false},{protocolOwnerReady:false},{resumeBusy:true},{resumeInFlight:{current:true}},{freshRecoveryAttempt:{current:{}}},{draftRecovery:{owner}},{greetingEntered:{current:true}},{channelEntry:{}},{courseRunId:'different'},{businessRunId:'different'},{standardScenarioTopic:()=>null}])
  assert.equal(fixture(overrides).length,0,JSON.stringify(overrides))
})
test('final voice action remains explicitly disclosed and ordinary fallback says preparation',()=>{
 assert.match(source,/freshRecovery.options\?\.freshStandardVoice===true&&<p role="status">/)
 assert.match(source,/data-coach-standard-voice-start aria-describedby="hh-standard-voice-disclosure"/)
 assert.match(source,/event.nativeEvent.isTrusted\)void confirmFreshSession\('standard-voice',true\)/)
 assert.match(source,/conversationLang==='ru'\?'Начать новую голосовую сессию':'Start a new voice session'/)
 assert.match(source,/Перейти к подготовке новой голосовой сессии/)
})
