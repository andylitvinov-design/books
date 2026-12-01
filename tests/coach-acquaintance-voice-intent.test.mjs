import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const source=await readFile(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
const body=source.split('const request=native?(async()=>{')[1]?.split('})():directRecovery.current.prepare(scope)')[0]
assert.ok(body,'native recovery branch must exist')
const recover=new Function('prepareAcquaintanceRecovery','owner','options','canResume','return (async()=>{'+body+'})()')
const canResume=p=>p.modes.includes('continue')&&Number.isInteger(p.remainingSeconds)&&p.remainingSeconds>0
const voice={proof:'proof',modes:['start'],remainingSeconds:0,text:false}

test('acquaintance defaults to voice and preserves voice preparation proof',async()=>{
 const calls=[]
 const result=await recover(async(owner,text)=>{calls.push([owner,text]);return voice},'actor',{},canResume)
 assert.equal(result,voice)
 assert.deepEqual(calls,[['actor',false]])
})
for(const code of ['MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE','MY_COACH_ACQUAINTANCE_VOICE_REGION_UNAVAILABLE','MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED']){
 test('voice rejection never silently opens text: '+code,async()=>{
  const calls=[]
  await assert.rejects(recover(async(owner,text)=>{calls.push(text);throw Object.assign(new Error(code),{code})},'actor',{},canResume),{code})
  assert.deepEqual(calls,[false])
 })
}
test('missing resumable voice session never silently opens text',async()=>{
 const calls=[]
 await assert.rejects(recover(async(owner,text)=>{calls.push(text);return voice},'actor',{requireContinue:true},canResume),/RECOVERY_UNAVAILABLE/)
 assert.deepEqual(calls,[false])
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
 assert.match(region,/confirmFreshSession\(id\)/)
})
