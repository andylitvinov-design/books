import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {canResumeNativePractice} from '../lib/coaching/native-practice-resume.mjs'
const fixture={canResume:true,started:true,token:{token:'fixture'},resumeHandle:'fixture-handle',expiresAtMs:20000,reconnects:0}
test('bounded recovery requires original valid handle and lease',()=>{
 assert.equal(canResumeNativePractice(fixture,1000),true)
 for(const changes of [{canResume:false},{started:false},{token:null},{resumeHandle:null},{resumeHandle:'x'.repeat(8193)},{reconnects:4}])assert.equal(canResumeNativePractice({...fixture,...changes},1000),false)
 assert.equal(canResumeNativePractice(fixture,15001),false)
})
test('native reconnect preserves parked window and defers media until trusted resume',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(source,/if\(r\.parked\)return \/\/ reconnect only after a new trusted owner resume gesture/)
 assert.match(source,/if\(nativeWindow!==r\|\|r\.closed\|\|r\.parked\|\|!r\.view\)return/)
 assert.match(source,/r\.socketAttempted=true/)
 assert.match(source,/e\.code!==1008/)
 assert.match(source,/if\(r\.started\|\|!r\.ready\|\|r\.parked/)
 assert.doesNotMatch(source,/localStorage|sessionStorage/)
})
test('occupied window precedes attempt charge and pre-mint rejection retires only unused lease',()=>{
 const source=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const prepare=source.slice(source.indexOf('export async function prepareOwnerNativeDirectToken'))
 assert.ok(prepare.indexOf('await reserve(')<prepare.indexOf('await consumeRate('))
 assert.ok(prepare.indexOf('await consumeRateBatch(config,quota.attempts)')<prepare.indexOf('await issueOwnerNativeDirectToken('))
 assert.match(prepare,/catch\(error\)\{\s*await retireRejected\(config,actor,grant\)\.catch\(\(\)=>\{\}\)\s*throw error/)
})
