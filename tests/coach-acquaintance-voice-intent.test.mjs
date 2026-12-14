import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const source=await readFile(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
const body=source.split('const request=native?(async()=>{')[1]?.split('})():directRecovery.current.prepare(scope)')[0]
assert.ok(body,'native recovery branch must exist')
const recoverWithTraining=new Function('prepareAcquaintanceRecovery','owner','options','canResume','prepareTrainingPilot','return (async()=>{'+body+'})()')
const recover=(prepare,owner,options,canResume,training=async()=>false)=>recoverWithTraining(prepare,owner,options,canResume,training)
const canResume=p=>p.modes.includes('continue')&&Number.isInteger(p.remainingSeconds)&&p.remainingSeconds>0
const voice={proof:'proof',modes:['start'],remainingSeconds:0,text:false}

test('voice intent requires an eligible pilot and never prepares an unauthorized private encounter',async()=>{
 const calls=[]
 const privatePrepare=async(owner,text)=>{calls.push([owner,text]);return voice}
 await assert.rejects(recover(privatePrepare,'actor',{},canResume,async owner=>{calls.push(['pilot',owner]);return false}),
   {code:'MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE'})
 assert.deepEqual(calls,[['pilot','actor']])
})
for(const code of ['MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE','MY_COACH_ACQUAINTANCE_VOICE_REGION_UNAVAILABLE','MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED']){
 test('voice rejection never silently opens text: '+code,async()=>{
  const calls=[]
  await assert.rejects(recover(async(owner,text)=>{calls.push(text);return voice},'actor',{},canResume,
    async()=>{throw Object.assign(new Error(code),{code})}),{code})
  assert.deepEqual(calls,[])
 })
}
test('missing resumable voice session never silently opens text',async()=>{
 const calls=[]
 const prepare=async(owner,text)=>{calls.push(text);return {...voice,text}}
 await assert.rejects(recover(prepare,'actor',{requireContinue:true},canResume),/ACQUAINTANCE_VOICE_UNAVAILABLE/)
 assert.deepEqual(calls,[])
 await assert.rejects(recover(prepare,'actor',{textOnly:true,requireContinue:true},canResume),/RECOVERY_UNAVAILABLE/)
 assert.deepEqual(calls,[true])
})
test('explicit text choice stays available without activating voice',async()=>{
 const calls=[]
 const typed={...voice,text:true}
 assert.equal(await recover(async(owner,text)=>{calls.push(text);return typed},'actor',{textOnly:true},canResume),typed)
 assert.deepEqual(calls,[true])
})
test('native recovery choices do not expose questionnaire coverage or device voice controls',()=>{
 const region=source.split("freshRecovery.status==='ready'&&freshRecovery.native")[1].split("freshRecovery.status==='ready'&&!freshRecovery.native")[0]
 assert.doesNotMatch(region,/CoachRecoveryActions|topicCoverage|device voice/)
 assert.match(region,/acquaintanceRecoveryChoices/)
 assert.match(region,/confirmFreshSession\(id,event.nativeEvent\?\.isTrusted===true\)/)
})

test('eligible training bypasses private acquaintance preparation',async()=>{
 let privateCalls=0
 const result=await recover(async()=>{privateCalls++;return voice},'actor',{},canResume,async()=>true)
 assert.deepEqual(result,{training:true})
 assert.equal(privateCalls,0)
})
test('explicit private text and continuation never switch to training',async()=>{
 let trainingCalls=0
 const training=async()=>{trainingCalls++;return true}
 await recover(async()=>({...voice,text:true}),'actor',{textOnly:true},canResume,training)
 const prior={text:true,modes:['continue'],remainingSeconds:60}
 assert.equal(await recover(async()=>prior,'actor',{requireContinue:true,textOnly:true},canResume,training),prior)
 await assert.rejects(recover(async()=>voice,'actor',{requireContinue:true},canResume,training),/ACQUAINTANCE_VOICE_UNAVAILABLE/)
 assert.equal(trainingCalls,0)
})
test('training uses isolated fixture playback and progress rather than private session start',()=>{
 const section=source.split("freshRecovery.status==='training'&&freshRecovery.native")[1].split("freshRecovery.status==='ready'&&freshRecovery.native")[0]
 assert.match(section,/AcquaintanceFreePilot/)
 assert.match(section,/onPreview=\{setTrainingPreview\}/)
 assert.match(section,/MyCoachSessionStateCard/)
 assert.doesNotMatch(section,/prepareAcquaintanceSession|startSession|getUserMedia|setTurns|setAcquaintanceSnapshot/)
})
