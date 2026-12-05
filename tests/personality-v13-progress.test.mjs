import test from 'node:test'
import assert from 'node:assert/strict'
import {PERSONALITY_ASSESSMENT_V13_SLOTS as slots} from '../lib/app/personality-assessment-v13.mjs'
import {getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {readV13Receipt,v13ReceiptDraft,v13ReceiptMatchesRun,v13Progress,launchV13Measurement} from '../lib/app/personality-v13-progress.mjs'
const owner='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000002',runId='20000000-0000-4000-8000-000000000001'
const slot=slots.find(s=>s.definitionKey==='gad-7'),pin=slot.pins.find(p=>p.locale==='en'),definition=getDefinitionById(pin.id)
const run={id:runId,accountId:owner,...provenance(definition),status:'in_progress',timezone:'UTC',startedAt:'2026-12-05T12:00:00.000Z'}
const entry={...v13ReceiptDraft(slot,pin,run,owner),revision:1}
const result={...run,id:'30000000-0000-4000-8000-000000000001',runId}
test('receipt stores only a pinned canonical run reference, not answers or scores',()=>{
 assert.equal(entry.id,runId);assert.equal(readV13Receipt(entry).definitionId,pin.id)
 assert.doesNotMatch(entry.text,/answers|scores|dimensions|accountId/)
 assert.equal(readV13Receipt({...entry,revision:2}),null)
 assert.equal(readV13Receipt({...entry,locale:'ru'}),null)
 assert.equal(readV13Receipt({...entry,id:owner}),null)
 assert.equal(readV13Receipt({...entry,text:entry.text.replace('gad-7','phq-9')}),null)
 assert.equal(v13ReceiptMatchesRun(readV13Receipt(entry),{id:runId,account_id:owner,assessment_version_id:pin.id,status:'completed'},owner),true)
 assert.equal(v13ReceiptMatchesRun(readV13Receipt(entry),{id:runId,account_id:other,assessment_version_id:pin.id,status:'completed'},owner),false)
 assert.throws(()=>v13ReceiptDraft(slot,pin,{...run,accountId:other},owner),/V13_RUN_UNVERIFIED/)
})
test('lesson progress requires a receipt AND a same-owner, exact, verified saved result',()=>{
 const count=(receipts,results,runs=[],verify=()=>true)=>v13Progress(receipts,results,runs,owner,verify).get(slot.slotId)
 assert.equal(count([],[result]).measured.length,0)
 assert.equal(count([entry],[],[run]).started.length,1)
 assert.equal(count([entry,entry],[result]).measured.length,1)
 for(const bad of [{...result,accountId:other},{...result,definitionId:other},{...result,contentHash:'old'},{...result,runId:other}])assert.equal(count([entry],[bad]).measured.length,0)
 assert.equal(count([entry],[result],[],()=>false).measured.length,0)
 assert.equal(count([entry],[],[]).unverified,1)
})
test('start is account-scoped, retry-safe and navigates only after receipt readback',async()=>{
 const pending={current:null},calls=[],entries=[{key:slot.definitionKey,selectable:true,free:true,rightsStatus:'cleared',definition}]
 let stored=null,fail=true
 const fetcher=async(path,body,method,options)=>{
  assert.equal(options.accountId,owner);calls.push(path)
  if(path==='runs')return run
  if(!stored){const e=Error('missing');e.status=404;throw e}
  return {entry:stored}
 }
 const saverFactory=()=>({discard(){},async save(draft){if(fail)throw Error('NETWORK');stored={...draft,revision:1};return stored}})
 const args={slot,pin,locale:'ru',entries,owner,fetcher,pending,isCurrent:()=>true,newId:()=>runId,saverFactory}
 await assert.rejects(launchV13Measurement(args),/NETWORK/)
 assert.equal(pending.current.run.id,runId)
 fail=false
 const href=await launchV13Measurement(args)
 assert.match(href,new RegExp('/en/app/runs/'+runId))
 assert.equal(calls.filter(x=>x==='runs').length,1)
 assert.equal(pending.current,null)
 assert.ok(readV13Receipt(stored))
 await assert.rejects(launchV13Measurement({...args,isCurrent:()=>false}),/ACCOUNT_CHANGED/)
})
