import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {v13JournalEditionAllowed} from '../lib/app/personality-v13-journal-admission.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
import {V14_COURSE_SLOTS as currentSlots} from '../lib/app/personality-v14-course.mjs'
import {PERSONALITY_ASSESSMENT_V13_SLOTS as slots} from '../lib/app/personality-assessment-v13.mjs'
import {getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {readV13Receipt,v13ReceiptDraft,v13ReceiptMatchesRun,v13Progress,launchV13Measurement,v13ReceiptSlot} from '../lib/app/personality-v13-progress.mjs'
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

test('V14.1 receipt guard and client resolve the same exact current slots, including Zest',()=>{
 const guard=readFileSync(new URL('../lib/app/personality-v13-journal-guard.js',import.meta.url),'utf8')
 assert.match(guard,/const slot=v13ReceiptSlot\(data.slotId\)/)
 assert.doesNotMatch(guard,/getV13Slot/)
 assert.equal(currentSlots.length,56)
 for(const s of currentSlots){
  if(s.registryStatus!=='registered-reference'){assert.equal(v13ReceiptSlot(s.slotId),undefined);continue}
  assert.equal(v13ReceiptSlot(s.slotId),s)
  for(const p of s.pins){
   const d=getDefinitionById(p.id)
   const attempt={...run,...provenance(d)}
   const draft=v13ReceiptDraft(s,p,attempt,owner)
   const parsed=readV13Receipt(draft,{draft:true})
   assert.equal(parsed?.definitionId,p.id,s.slotId)
   assert.equal(v13ReceiptMatchesRun(parsed,{id:runId,account_id:owner,assessment_version_id:p.id,status:'draft'},owner),true)
   assert.equal(v13ReceiptMatchesRun(parsed,{id:runId,account_id:other,assessment_version_id:p.id,status:'draft'},owner),false)
  }
 }
 const zest=currentSlots.find(s=>s.definitionKey==='ipip-via-r-zest-4')
 assert.ok(zest&&!slots.some(s=>s.slotId===zest.slotId))
 assert.equal(v13ReceiptSlot(zest.slotId),zest)
 assert.equal(v13ReceiptSlot('not-a-course-slot'),undefined)
})
test('mobile introduction leads with the localized construct, uses scoped art and retains actual language',()=>{
 const player=readFileSync(new URL('../components/app/personality-v13-lesson-player.jsx',import.meta.url),'utf8')
 assert.match(player,/data-v14-test-intro/)
 assert.match(player,/<h1>\{next.slot.scales\[locale\]\|\|next.slot.scales.en\}<\/h1>/)
 assert.match(player,/instrumentLanguage\[pin.locale\]/)
 assert.match(player,/next.slot.definitionKey==='ipip-via-r-zest-4'\?intro.zest/)
 assert.match(player,/next.slot.definitionKey==='phq-9'/)
})

test('Zest receipt admission matches the published exact RU and ES editions, not the English fallback',async()=>{
 const zest=currentSlots.find(s=>s.definitionKey==='ipip-via-r-zest-4')
 for(const locale of ['ru','es']){
  const p=zest.pins.find(p=>p.locale===locale),d=getDefinitionById(p.id)
  const published={id:p.id,status:'published',content_hash:d.contentHash,definition:d}
  assert.equal(v13LibraryHref(zest,p,locale,buildExplorerEntries({locale,audience:'account'})),null)
  const db={query:async(sql,params)=>{
   assert.match(sql,/from app\.assessment_versions where id=\$1/)
   assert.deepEqual(params,[p.id])
   return {rows:[published]}
  }}
  assert.equal(await v13JournalEditionAllowed(db,zest,p),true,locale)
  for(const rows of [[],[{...published,status:'draft'}],[{...published,content_hash:'wrong'}],[{...published,definition:{...d,title:'wrong'}}]]){
   assert.equal(await v13JournalEditionAllowed({query:async()=>({rows})},zest,p),false,locale)
  }
 }
 const en=zest.pins.find(p=>p.locale==='en')
 assert.equal(await v13JournalEditionAllowed({query:async()=>{throw Error('unexpected query')}},zest,en),true)
 assert.equal(await v13JournalEditionAllowed({},zest,undefined),false)
 const guard=readFileSync(new URL('../lib/app/personality-v13-journal-guard.js',import.meta.url),'utf8')
 assert.match(guard,/await v13JournalEditionAllowed\(db,slot,pin\)/)
 assert.match(guard,/v13ReceiptMatchesRun\(data,row,actor.id\)/)
})

test('switching an interrupted EN Zest launch creates a distinct RU run and retains the old receipt',async()=>{
 const s=currentSlots.find(s=>s.definitionKey==='ipip-via-r-zest-4')
 const en=s.pins.find(p=>p.locale==='en'),ru=s.pins.find(p=>p.locale==='ru')
 const enDef=getDefinitionById(en.id),ruDef=getDefinitionById(ru.id)
 const oldRun={...run,...provenance(enDef)},ruRun={...run,id:'20000000-0000-4000-8000-000000000002',...provenance(ruDef)}
 const oldReceipt={...v13ReceiptDraft(s,en,oldRun,owner),revision:1},stored=new Map([[oldRun.id,oldReceipt]])
 let discarded=0
 const pending={current:{slotId:s.slotId,definitionId:en.id,instrumentLocale:'en',operationId:'30000000-0000-4000-8000-000000000001',run:oldRun,saver:{discard(){discarded++}}}}
 const operationId='30000000-0000-4000-8000-000000000002',calls=[]
 const args={slot:s,pin:ru,locale:'ru',entries:[{key:s.definitionKey,selectable:true,free:true,rightsStatus:'cleared',definition:ruDef,explicitOptIn:true,guestEligible:false,starterEligible:false}],owner,pending,isCurrent:()=>true,newId:()=>operationId,lessonFlow:true,inline:true,
  fetcher:async(path,body,method,opts)=>{
   assert.equal(opts.accountId,owner);calls.push({path,method})
   if(path==='runs'){assert.equal(body.instrumentLocale,'ru');assert.equal(body.operationId,operationId);return ruRun}
   const id=decodeURIComponent(path.split('=')[1])
   if(!stored.has(id)){const e=Error('missing');e.status=404;throw e}
   return {entry:stored.get(id)}
  },
  saverFactory:()=>({discard(){},async save(draft){const saved={...draft,revision:1};stored.set(draft.id,saved);return saved}})
 }
 await assert.rejects(launchV13Measurement({...args,entries:[]}),/V13_TEST_UNAVAILABLE/)
 assert.equal(discarded,0)
 const target=await launchV13Measurement(args)
 assert.equal(target.definitionId,ru.id);assert.equal(target.runId,ruRun.id)
 assert.equal(discarded,1);assert.equal(pending.current,null)
 assert.deepEqual(stored.get(oldRun.id),oldReceipt)
 assert.equal(readV13Receipt(stored.get(ruRun.id)).definitionId,ru.id)
 assert.equal(calls.filter(c=>c.path==='runs').length,1)
 assert.ok(calls.every(c=>c.method!=='DELETE'))
})
