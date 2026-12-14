import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {localCapture} from '../lib/coaching/caesar-capture-local.mjs'
import {archiveStatus} from '../lib/coaching/caesar-capture-autosave.mjs'
import {captureBrowserProblem,captureUiMime} from '../lib/coaching/caesar-capture-ui.mjs'
import {captureStartGuard} from '../lib/coaching/caesar-capture-start.mjs'
const ready={allowed:true,checked:true,archiveReady:true,hydrationFailed:false,archived:false,attempted:false,running:false,visible:true,unsupported:false}
const fakeDb=()=>{
 const request={},events=[],op={result:'saved candidate'}
 const tx={objectStore:()=>({get:()=>op,put:()=>op,delete:()=>op}),abort:()=>events.push('abort')}
 const db={transaction:()=>{events.push('transaction');return tx},close:()=>events.push('close')}
 request.result=db
 return {request,events,tx,factory:{open:()=>request}}
}
test('recover candidate and close the local database after transaction completion',async()=>{
 const f=fakeDb(),result=localCapture('get',null,{factory:f.factory,timeoutMs:100})
 f.request.onsuccess();f.tx.oncomplete();assert.equal(await result,'saved candidate');assert.deepEqual(f.events,['transaction','close'])
})
test('blocked database fails closed, late success closes without starting a transaction',async()=>{
 const f=fakeDb(),result=localCapture('get',null,{factory:f.factory,timeoutMs:100})
 f.request.onblocked();await assert.rejects(result,{message:'LOCAL_ARCHIVE_BLOCKED'});f.request.onsuccess();assert.deepEqual(f.events,['close'])
})
test('silent database times out and late open never reads or writes a candidate',async()=>{
 const f=fakeDb();await assert.rejects(localCapture('get',null,{factory:f.factory,timeoutMs:5}),{message:'LOCAL_ARCHIVE_TIMEOUT'});f.request.onsuccess();assert.deepEqual(f.events,['close'])
})
test('stalled write aborts the transaction and closes database',async()=>{
 const f=fakeDb(),result=localCapture('put',new Blob(['candidate']),{factory:f.factory,timeoutMs:5});f.request.onsuccess();await assert.rejects(result,{message:'LOCAL_ARCHIVE_TIMEOUT'});assert.deepEqual(f.events,['transaction','abort','close']);f.tx.oncomplete()
})
test('Safari security error fails with a useful local archive code',async()=>{
 await assert.rejects(localCapture('get',null,{factory:{open(){throw Error('SecurityError')}},timeoutMs:100}),{message:'LOCAL_ARCHIVE_UNAVAILABLE'})
})
test('server preflight distinguishes expired login and invalid readiness response',async()=>{
 await assert.rejects(archiveStatus(async()=>new Response('',{status:403})),{message:'ARCHIVE_AUTH_REQUIRED'})
 await assert.rejects(archiveStatus(async()=>Response.json({ready:true})),{message:'ARCHIVE_UNAVAILABLE'})
 assert.deepEqual(await archiveStatus(async()=>Response.json({ready:true,present:false})),{ready:true,present:false})
})
test('broken MediaRecorder probe does not prevent hydration',()=>{
 const w={isSecureContext:true,AudioContext:function(){},MediaStream:function(){},MediaRecorder:{isTypeSupported(){throw Error('NotSupportedError')}}}
 assert.equal(captureUiMime(w),null);assert.equal(captureBrowserProblem(w),'RECORDER_UNSUPPORTED')
})
test('archive hydration, hidden page and attempted provider call block start',()=>{
 assert.equal(captureStartGuard({...ready,archiveReady:false}),'CHECKING');assert.equal(captureStartGuard({...ready,hydrationFailed:true}),'ARCHIVE_UNAVAILABLE');assert.equal(captureStartGuard({...ready,attempted:true}),'ATTEMPT_LOCKED');assert.equal(captureStartGuard({...ready,visible:false}),'PAGE_HIDDEN');assert.equal(captureStartGuard(ready),null)
})
test('button and handler use actual readiness and retry only reruns local preflight',()=>{
 const source=readFileSync(new URL('../components/caesar-webrtc-capture-lab.jsx',import.meta.url),'utf8')
 assert.equal(source.split('captureStartGuard({allowed,checked,archiveReady,hydrationFailed').length-1,2)
 assert.match(source,/if\(status\.present\)\{attempt\.current=true;setArchived\(true\);setArchiveReady\(true\);return/)
 const retry=source.slice(source.indexOf(' function retryPreflight()'),source.indexOf(' async function start()'))
 assert.match(retry,/attempt\.current\|\|run\.current/);assert.match(retry,/setArchiveReady\(false\)/);assert.doesNotMatch(retry,/fetch\(|start\(\)|connectSimliAvatar/)
 assert.equal(source.split("fetch('/api/admin/caesar-webrtc-capture'").length-1,1)
 assert.match(source,/\[archiveFile,preflightRevision\]/)
})
