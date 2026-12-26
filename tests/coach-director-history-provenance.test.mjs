import test from 'node:test'
import assert from 'node:assert/strict'
import {coachClientTurns,coachConfirmedEvidence} from '../lib/coaching/director-evidence.mjs'
const rejectedFlags=[{interim:true},{recognitionUncertain:true},{interrupted:true},{unanswered:true},{rejected:true},{final:false},{requestedSavedContext:true},{privateGreetingPrefix:true}]
for(const flag of rejectedFlags){
 test('untrusted history cannot become a goal: '+JSON.stringify(flag),()=>{
  const input={locale:'en',message:'Okay.',turns:[{role:'user',content:'My goal is to find a new job.',...flag}]}
  assert.deepEqual(coachClientTurns(input),['Okay.'])
  assert.equal(coachConfirmedEvidence(input).goalRestated,false)
  assert.equal(coachConfirmedEvidence(input).goalConfirmed,false)
 })
}
test('ordinary final historical and current user speech remains usable; coach speech is excluded',()=>{
 const input={locale:'en',message:'My goal is to improve my skills.',turns:[{role:'assistant',content:'My goal is to leave.'},{role:'user',content:'Yesterday I tried to study.',final:true}]}
 assert.deepEqual(coachClientTurns(input),['Yesterday I tried to study.','My goal is to improve my skills.'])
 assert.equal(coachConfirmedEvidence(input).goalConfirmed,true)
})
