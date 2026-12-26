import test from 'node:test'
import assert from 'node:assert/strict'
import {createCoachDirectRecoveryClient} from '../lib/coaching/coach-direct-recovery-client.mjs'
const scope={personaId:'mira',courseSessionId:'introductory'}
function setup(t){
 let account='owner-a'
 const calls=[]
 t.mock.method(globalThis,'fetch',async(_url,{body,headers})=>{
  const input=JSON.parse(body);calls.push({input,account:headers['X-HH-Account-ID']})
  return {ok:true,json:async()=>input.action==='prepare-recovery'?{challenge:'synthetic-challenge',mode:'start',preview:{kind:'none'}}:
    {sessionId:input.sessionId,recoveryProof:'synthetic-proof',template:{sessionId:input.courseSessionId}}}
 })
 return {client:createCoachDirectRecoveryClient(()=>account),calls,switchAccount(){account='owner-b'}}
}
for(const method of ['headers','confirm','authorizedHeaders']){
 test('cached '+method+' is rejected if account changes before resolution',async t=>{
  const {client,calls,switchAccount}=setup(t)
  await client.prepare(scope);await client.confirm(scope)
  const pending=client[method](scope);switchAccount()
  await assert.rejects(pending,/COACH_RECOVERY_REQUIRED/)
  assert.equal(calls.length,2)
 })
}
test('a new logical session invalidates cached headers before they resolve',async t=>{
 const {client,calls}=setup(t)
 await client.headers(scope)
 const pending=client.headers(scope);client.reset()
 await assert.rejects(pending,/COACH_RECOVERY_REQUIRED/)
 assert.equal(calls.length,2)
})
test('cached template is visible only for its active account and exact scope',async t=>{
 const {client,switchAccount}=setup(t)
 await client.headers(scope)
 assert.deepEqual(client.template(scope),{sessionId:scope.courseSessionId})
 assert.equal(client.template({...scope,personaId:'harry'}),null)
 switchAccount()
 assert.equal(client.template(scope),null)
})
test('confirmation retains the original prepared scope if the caller mutates its input',async t=>{
 const {client,calls}=setup(t),mutable={...scope}
 await client.prepare(mutable)
 mutable.courseSessionId='different'
 await client.confirm(scope)
 assert.equal(calls[0].input.courseSessionId,scope.courseSessionId)
 assert.equal(calls[1].input.courseSessionId,scope.courseSessionId)
})
test('same account concurrent calls share one context handshake',async t=>{
 const {client,calls}=setup(t)
 const [a,b]=await Promise.all([client.headers(scope),client.headers(scope)])
 assert.deepEqual(a,b);assert.equal(calls.length,2)
 assert.deepEqual(await client.authorizedHeaders(scope),a)
})
