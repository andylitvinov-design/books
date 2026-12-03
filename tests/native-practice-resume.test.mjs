import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NativePracticeResumeSlot,canResumeNativePractice} from '../lib/coaching/native-practice-resume.mjs'
const scope={accountId:'owner',personaId:'merlin',locale:'ru',program:'anti-stress'}
const sample={started:true,token:{token:'fixture'},resumeHandle:'fixture-handle',expiresAtMs:20000,reconnects:0,courseSessionId:'anti_stress_mini',turns:[{role:'user',text:'fictional'}]}
test('same-document navigation resumes the same credential, scope, transcript and original deadline once',()=>{
 let now=1000;const slot=new NativePracticeResumeSlot(()=>now)
 assert.equal(slot.put(scope,sample),true)
 assert.equal(slot.peek({...scope,locale:'en'},['anti_stress_mini']),null)
 assert.equal(slot.peek(scope,['anti_stress_ground']),null)
 assert.equal(slot.take(scope,['anti_stress_mini']),sample)
 assert.equal(slot.take(scope,['anti_stress_mini']),null)
})
test('expired, exhausted, missing handles and account switches cannot resume',()=>{
 let now=1000;const slot=new NativePracticeResumeSlot(()=>now)
 for(const invalid of [{...sample,resumeHandle:null},{...sample,reconnects:4},{...sample,started:false}])assert.equal(canResumeNativePractice(invalid,now),false)
 slot.put(scope,sample);assert.equal(slot.peek({...scope,accountId:'other'},['anti_stress_mini']),null)
 assert.equal(slot.peek(scope,['anti_stress_mini']),null)
 slot.put(scope,sample);now=16000;assert.equal(slot.peek(scope,['anti_stress_mini']),null)
})
test('explicit hangup drops the checkpoint, while remount and interruption use the original lease',()=>{
 const slot=new NativePracticeResumeSlot(()=>1000)
 slot.put(scope,sample);slot.clear(scope);assert.equal(slot.peek(scope,['anti_stress_mini']),null)
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(panel,/if\(!saved\)\{\s*step='NATIVE_TOKEN_NETWORK'/)
 assert.match(panel,/connect\(r,Boolean\(saved\)\)/)
 assert.match(panel,/remember\(r\);clean\(r\)/)
 assert.match(panel,/visibilityState==='hidden'\)stop\(r,'paused'\)/)
 assert.match(panel,/e\.code!==1008/)
 assert.doesNotMatch(panel,/localStorage|sessionStorage/)
})
