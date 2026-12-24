import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {canAutoEnterStandardScenario,DREAMS_PROGRAM,standardSessionVoiceFirst} from '../lib/coaching/standard-scenario-public.mjs'
import {NEW_YEAR_DREAM_LIVE_ID} from '../lib/coaching/new-year-dream-live-id.mjs'
import {TAROT_SESSION_ID} from '../lib/coaching/coach-tarot-session-id.mjs'
const dialogue = readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
const action=dialogue.slice(dialogue.indexOf('  async function confirmFreshSession('),dialogue.indexOf('  async function acceptRelaxIntent('))
const ids=[NEW_YEAR_DREAM_LIVE_ID,TAROT_SESSION_ID,...DREAMS_PROGRAM.sessions.map(s=>s.id)]
for(const id of ids) for(const locale of ['ru','en']){
 test(id+' '+locale+' must not auto-enter without prepared voice',()=>{
  const intent={kind:'course',courseSessionId:id,autoEnterModule:true,startVoice:true}
  const fresh={kind:'none',hasPreviousProtocol:false}
  assert.equal(canAutoEnterStandardScenario(id,intent,fresh,{locale,voiceOutputReady:false}),false)
  assert.equal(canAutoEnterStandardScenario(id,intent,fresh,{locale,voiceOutputReady:true}),true)
  assert.equal(canAutoEnterStandardScenario(id,intent,{...fresh,hasPreviousProtocol:true},{locale,voiceOutputReady:true}),false)
  assert.equal(canAutoEnterStandardScenario(id,intent,fresh,{locale:'es',voiceOutputReady:false}),true)
 })
}
test('clipped consent, blocked audio and recovery checks do not create an implicit text session',async()=>{
 for(const [mode,trusted,output,want] of [[undefined,false,null,[]],['standard-voice',false,{},[]],['standard-voice',true,null,['prepare','error']],['standard-text',true,null,['confirming','confirm','entered','closed']],['standard-voice',true,{},['prepare','confirming','confirm','entered','closed']],['standard-voice',true,{expired:true},['prepare','confirming','confirm','ready']]]) {
   const effects=[]
   const id=NEW_YEAR_DREAM_LIVE_ID,owner='synthetic-owner'
   const scope={protocolId:'synthetic-protocol',courseSessionId:id}
   const prepared={owner,id,status:'ready',preview:{kind:'none'},native:false,scope,intent:{kind:'course'},options:{}}
   const f=runInNewContext(action+'\nconfirmFreshSession',{
    freshRecovery:prepared,protocolOwnerRef:{current:owner},freshRecoveryAttempt:{current:null},resumeList:null,
    draftMountedRef:{current:true},conversationLang:'ru',standardSessionVoiceFirst,
    prepareStandardOutput:(...args)=>{effects.push('prepare');return output?{isAvailable:()=>!output.expired,cancel(){}}:null},
    setFreshRecovery:value=>{
      if(value?.status==='ready'){
       assert.equal(value.voiceOutputExpired,true)
       assert.equal(value.scope,scope)
      }
      effects.push(value?.status??'closed')
    },
    directRecovery:{current:{async confirm(s){assert.equal(s,scope);effects.push('confirm')},template:s=>({sessionId:s.courseSessionId})}},
    enterCoachingFromGreeting:(intent,inputs)=>{assert.equal(inputs.output!==null,Boolean(output&&mode==='standard-voice'));effects.push('entered');return true}
   })
   await f(mode,trusted)
   assert.deepEqual(effects,want)
 }
})
