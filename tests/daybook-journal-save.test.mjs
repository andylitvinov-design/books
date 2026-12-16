import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createJournalSaver} from '../lib/app/daybook-journal-save.mjs'
import {renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
const id='550e8400-e29b-41d4-a716-446655440000'
const input={id,revision:0,text:'Synthetic thought',tags:[],kind:'note',locale:'en',timezone:'America/Toronto',localDay:'2026-11-22',goalId:null}
test('saved requires independent readback with matching fields and revision',async()=>{
 const calls=[]
 const saver=createJournalSaver(async(path,body,method,options)=>{
  calls.push({path,body,method,options})
  return body?{saved:true,entry:{...body,revision:1}}:{entry:{...input,revision:1}}
 },id,()=>id)
 assert.equal((await saver.save(input)).revision,1)
 assert.equal(calls.length,2)
 assert.equal(calls[1].method,'GET')
 assert.equal(calls[1].options.accountId,id)
})
test('unknown save outcome retries same operation and cannot overwrite a different draft',async()=>{
 const bodies=[];let fail=true
 const saver=createJournalSaver(async(path,body)=>{
  if(body){bodies.push(body);if(fail){fail=false;throw new Error('network')}return {saved:true,entry:{...body,revision:1}}}
  return {entry:{...input,revision:1}}
 },id,()=>id)
 await assert.rejects(saver.save(input))
 await assert.rejects(saver.save({...input,text:'edited'}),{code:'JOURNAL_RETRY_PENDING'})
 assert.equal((await saver.save(input)).revision,1)
 assert.equal(bodies.length,2)
 assert.deepEqual(bodies[0],bodies[1])
})
test('false acknowledgements and mismatched readback never become saved',async()=>{
 for(const bad of [{...input,revision:2},{...input,revision:1,text:'other device edit'},{...input,revision:1,id:'other'}]){
  const saver=createJournalSaver(async(path,body)=>body?{saved:true,entry:{...input,revision:1}}:{entry:bad},id,()=>id)
  await assert.rejects(saver.save(input),{code:'JOURNAL_READBACK_CONFLICT'})
 }
 const saver=createJournalSaver(async()=>({saved:false}),id,()=>id)
 await assert.rejects(saver.save(input),{code:'JOURNAL_SAVE_UNCONFIRMED'})
})
test('discard invalidates in-flight result and prevents all further saves',async()=>{
 let release
 const pending=new Promise(resolve=>{release=resolve})
 const saver=createJournalSaver(async()=>pending,id,()=>id)
 const write=saver.save(input)
 saver.discard()
 release({saved:true,entry:{...input,revision:1}})
 await assert.rejects(write,{code:'ACCOUNT_CHANGED'})
 await assert.rejects(saver.save(input),{code:'ACCOUNT_CHANGED'})
})
test('raw draft save requires exact metadata readback as well as visible transcript text',async()=>{
 const nativeDraft={schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:'clarity',courseSessionId:'clarity_day_1',coachId:'mira',
  locale:'en',version:'hh-fixture-v1',releaseId:null,chunkIndex:0,events:[{sequence:1,atMs:0,client:'A literal answer'}]}
 const value={...input,nativeDraft,text:renderNativeDraft(nativeDraft),tags:['native-draft-v1',id]}
 for(const metadata of [undefined,{...nativeDraft,chunkIndex:1},{...nativeDraft,events:[{...nativeDraft.events[0],client:'Changed'}]}]){
  const saver=createJournalSaver(async(path,body)=>body?{saved:true,entry:{...value,revision:1}}:
   {entry:{...value,nativeDraft:metadata,revision:1}},id,()=>id)
  await assert.rejects(saver.save(value),{code:'JOURNAL_READBACK_CONFLICT'})
 }
 const saver=createJournalSaver(async(path,body)=>body?{saved:true,entry:{...value,revision:1}}:{entry:{...value,revision:1}},id,()=>id)
 assert.deepEqual((await saver.save(value)).nativeDraft,nativeDraft)
})

test('a local journal mistake can be corrected without discarding the note or issuing a write',async()=>{
 const calls=[]
 const saver=createJournalSaver(async(path,body)=>{
  calls.push(path)
  return body?{saved:true,entry:{...body,revision:1}}:{entry:{...input,revision:1}}
 },id,()=>id)
 for(const edit of [{tags:Array(13).fill('tag')},{tags:['x'.repeat(41)]},{localDay:''},{localDay:'2026-02-30'}]){
  await assert.rejects(saver.save({...input,...edit}))
  assert.equal(saver.hasPending(),false)
  assert.equal(calls.length,0)
 }
 assert.equal((await saver.save(input)).text,input.text)
 assert.equal(saver.hasPending(),false)
 assert.equal(calls.length,2)
})

test('an interrupted journal readback keeps the same operation pending until verified',async()=>{
 let interrupt=true
 const writes=[]
 const saver=createJournalSaver(async(path,body)=>{
  if(body){writes.push(body);return {saved:true,entry:{...body,revision:1}}}
  if(interrupt){interrupt=false;throw Error('interrupted')}
  return {entry:{...input,revision:1}}
 },id,()=>id)
 await assert.rejects(saver.save(input))
 assert.equal(saver.hasPending(),true)
 await assert.rejects(saver.save({...input,text:'another edit'}),{code:'JOURNAL_RETRY_PENDING'})
 assert.equal(saver.hasPending(),true)
 assert.equal((await saver.save(input)).revision,1)
 assert.deepEqual(writes,[writes[0],writes[0]])
 assert.equal(saver.hasPending(),false)
})

test('Daybook separates account setup, paging errors and unresolved saves',()=>{
 const view=readFileSync(new URL('../components/app/daybook-journal.jsx',import.meta.url),'utf8')
 const load=view.slice(view.indexOf('const load=useCallback'),view.indexOf('const gate=useGooglePageAction'))
 assert.match(load,/onboardingState!=='active'[\s\S]*?programOnboardingPath\(locale,'anti-stress'\)[\s\S]*?coachOnboardingPath[\s\S]*?window.location.replace\(setup\);return[\s\S]*?appFetch\('daybook-journal'/)
 assert.match(view,/!saver\.current\.hasPending\(\)[^\n]*?INVALID_JOURNAL_DAY/)
 const more=view.slice(view.indexOf('async function more()'),view.indexOf('async function collect('))
 assert.doesNotMatch(more,/setStatus\(/)
 assert.match(more,/sessionUnavailable\(error\)\)sessionLost\(\)[\s\S]*?setListStatus\('error'\)/)
})
