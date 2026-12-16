// Imported by the existing assessment methodology suite; no new CI workflow.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS as editions} from '../data/assessments/self-discovery-ru-completion-v1.mjs'
import {V14_LOCALIZED_RU_PINS} from '../data/assessments/v14-localized-pins.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getAssessmentDefinition,getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {resolveCatalogDefinition} from '../lib/assessments/catalog-locale.mjs'
import {monitoringCatalogItem} from '../data/assessments/catalog.js'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {v14LocalizedEntries} from '../lib/app/personality-v14-localized-entry.mjs'
import {V14_COURSE_SLOTS} from '../lib/app/personality-v14-course.mjs'
import {v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
import {v13JournalEditionAllowed} from '../lib/app/personality-v13-journal-admission.mjs'
import {readV13Receipt,v13ReceiptDraft,v13Progress} from '../lib/app/personality-v13-progress.mjs'

const byKey=key=>editions.find(d=>d.key===key)
const itemId=(prefix,n)=>prefix+'.'+String(n).padStart(2,'0')
const integers=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i)
const row=definition=>({id:definition.id,definition,content_hash:definition.contentHash,status:'published'})
const source=definition=>getAssessmentDefinition(definition.key,definition.version,'en')
const answersAt=(definition,value)=>Object.fromEntries(definition.questions.map(q=>[q.id,value]))
const dimension=(result,key)=>result.dimensions.find(d=>d.key===key)
const round=value=>Math.round(value*100)/100
const sourcePins={
 k6:['531f52bf-39df-4149-a0e1-03b89f90aa85','sha256:1cdfc9c4f7b67fa0218062a1393b51aa89154f1ef50e3bd02b44336379445f46',6,2],
 mspss:['dad93d2a-d4b3-570c-baa1-f509e854a542','sha256:8be799e2ccc49824968be3f56cd9200cd881a2c19276754b4bc7c85c025a8fbc',12,5],
 'scs-sf':['c2506513-5f3c-599f-a790-506411bc2c05','sha256:3275b6aaaa19c8f52a2f892ac94384626984d50f561f404fda9cbee3d912503f',12,9],
 'brief-maia-2':['a4b6a1c9-78de-4c57-a98b-52dd2e9f8190','sha256:d71fbd1aa17fb30ec4481dd81b51114255931f1618c9c4a5e7887b9cec0d0e22',24,4],
}
const mspssGroups={significant_other:[1,2,5,10],family:[3,4,8,11],friends:[6,7,9,12],overall:integers(1,12)}
const maiaGroups={noticing:[2,3,4],not_distracting:[6,9,10],not_worrying:[11,12,15],attention_regulation:[17,19,20],emotional_awareness:[25,26,27],self_regulation:[29,30,31],body_listening:[32,33,34],trusting:[35,36,37]}
const scsReverse=new Set([1,4,8,9,11,12])
const maiaReverse=new Set([6,9,10,11,12,15])

// Build attainable item responses from an independently specified item group,
// not from the implementation's scorer configuration.
function responsesForTotal(definition,prefix,items,total,{min,max,reverse=new Set()}={}){
 const answers=answersAt(definition,min)
 let remaining=total-min*items.length
 for(const number of items){
  const increment=Math.min(max-min,remaining)
  const scored=min+increment
  answers[itemId(prefix,number)]=reverse.has(number)?min+max-scored:scored
  remaining-=increment
 }
 assert.equal(remaining,0)
 return answers
}
function assertDescriptive(result,selected){
 for(const locale of ['en','ru']){
  const model=interpretationBandModel(result,selected,locale)
  assert.equal(model.verified,true)
  assert.equal(model.basis,'descriptive')
  assert.equal(model.code,'continuous')
  assert.deepEqual(model.bands,[])
  assert.equal(model.currentBand,null)
  assert.ok(model.limitations.some(note=>/валидаци|psychometric validation/.test(note)))
  assert.equal(interpretationBandModel({...result,contentHash:'sha256:'+'0'.repeat(64)},selected,locale).verified,false)
 }
}

test('four RU editions preserve the exact source items, keys, timeframes and immutable identity',()=>{
 assert.deepEqual(editions.map(d=>d.key).sort(),Object.keys(sourcePins).sort())
 assert.equal(new Set(editions.map(d=>d.id)).size,4)
 assert.equal(editions.reduce((n,d)=>n+d.questions.length,0),54)
 for(const d of editions){
  const en=source(d),[id,hash,count]=sourcePins[d.key]
  const {contentHash,...payload}=d
  assert.equal(en.id,id)
  assert.equal(en.contentHash,hash)
  assert.equal(d.source.translationSourceDefinitionId,id)
  assert.equal(d.source.translationSourceContentHash,hash)
  assert.equal(d.source.translationStatus,'hh-forward-translation-unvalidated')
  assert.equal(d.instrumentLocale,'ru')
  assert.notEqual(d.id,en.id)
  assert.match(d.id,/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/)
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  assert.equal(getDefinitionById(d.id),d)
  assert.equal(getAssessmentDefinition(d.key,d.version,'ru'),d)
  assert.equal(d.questions.length,count)
  assert.ok(d.questions.every(q=>/[А-Яа-яЁё]/.test(q.text)))
  assert.deepEqual(d.questions.map(({text,...q})=>q),en.questions.map(({text,...q})=>q))
  assert.deepEqual(d.answerScale,en.answerScale)
  assert.equal(d.responseAnchors.length,en.responseAnchors.length)
  assert.deepEqual(d.scoring,en.scoring)
  assert.equal(d.timeframe,en.timeframe)
  assert.equal(d.scoringVersion,en.scoringVersion)
  const answers=answersAt(d,d.answerScale.min)
  assert.throws(()=>scoreAssessment({...d,title:d.title+' changed'},answers),{code:'INVALID_PROVENANCE'})
  assert.throws(()=>scoreAssessment(d,{...answers,[d.questions[0].id]:undefined}),{code:'REQUIRED_ANSWER'})
  for(const value of [d.answerScale.min-1,d.answerScale.max+1,1.5,NaN])
   assert.throws(()=>scoreAssessment(d,{...answers,[d.questions[0].id]:value}),{code:'INVALID_ANSWER'})
 }
})

test('canonical K6 engine agrees with an independent sum for all 15,625 complete response vectors',()=>{
 const d=byKey('k6'),en=source(d)
 assert.equal(d.timeframe,'past-30-days')
 const reached=new Set()
 for(let code=0;code<15625;code++){
  let value=code,total=0
  const answers={}
  for(const number of integers(1,6)){
   const response=value%5
   answers[itemId('k6',number)]=response
   total+=response
   value=Math.floor(value/5)
  }
  const result=scoreAssessment(d,answers)
  assert.equal(result.dimensions.length,1)
  assert.equal(dimension(result,'symptoms.k6.total').value,total)
  assert.deepEqual(result.dimensions,scoreAssessment(en,answers).dimensions)
  reached.add(total)
 }
 assert.deepEqual([...reached].sort((a,b)=>a-b),integers(0,24))
 for(const total of integers(0,24)){
  const result=scoreAssessment(d,responsesForTotal(d,'k6',integers(1,6),total,{min:0,max:4}))
  assertDescriptive(result,result.dimensions[0])
 }
})

test('MSPSS retains three four-item means and a distinct overall mean at every reachable score',()=>{
 const d=byKey('mspss'),en=source(d)
 let points=0
 for(const [name,items] of Object.entries(mspssGroups))for(const total of integers(items.length,items.length*7)){
  const answers=responsesForTotal(d,'mspss',items,total,{min:1,max:7})
  const result=scoreAssessment(d,answers),key='resources.mspss.'+name
  assert.deepEqual(result.dimensions,scoreAssessment(en,answers).dimensions)
  assert.equal(result.dimensions.length,4)
  for(const [other,group] of Object.entries(mspssGroups))
   assert.equal(dimension(result,'resources.mspss.'+other).value,round(group.reduce((n,i)=>n+answers[itemId('mspss',i)],0)/group.length))
  assert.equal(dimension(result,key).value,round(total/items.length))
  assertDescriptive(result,dimension(result,key))
  points++
 }
 assert.equal(points,148)
})

test('SCS-SF reverses exactly 1,4,8,9,11,12 and returns the total only across all 49 attainable means',()=>{
 const d=byKey('scs-sf'),en=source(d)
 for(const total of integers(12,60)){
  const answers=responsesForTotal(d,'scs_sf',integers(1,12),total,{min:1,max:5,reverse:scsReverse})
  const result=scoreAssessment(d,answers)
  assert.equal(result.dimensions.length,1)
  assert.equal(result.dimensions[0].key,'resources.scs_sf.total')
  assert.equal(result.dimensions[0].value,round(total/12))
  assert.deepEqual(result.dimensions,scoreAssessment(en,answers).dimensions)
  assertDescriptive(result,result.dimensions[0])
 }
 for(const number of integers(1,12)){
  const answers=answersAt(d,1)
  answers[itemId('scs_sf',number)]=5
  assert.equal(scoreAssessment(d,answers).dimensions[0].value,round(3+(scsReverse.has(number)?-4:4)/12))
 }
})

test('Brief MAIA-2 preserves the selected 24 items and eight independent sums, with no overall score',()=>{
 const d=byKey('brief-maia-2'),en=source(d)
 assert.deepEqual(d.questions.map(q=>q.id),Object.values(maiaGroups).flat().map(n=>itemId('brief-maia2',n)))
 let points=0
 for(const [name,items] of Object.entries(maiaGroups))for(const total of integers(0,15)){
  const answers=responsesForTotal(d,'brief-maia2',items,total,{min:0,max:5,reverse:maiaReverse})
  const result=scoreAssessment(d,answers),key='trait.brief_maia2.'+name
  assert.equal(result.dimensions.length,8)
  assert.deepEqual(result.dimensions.map(s=>s.key),Object.keys(maiaGroups).map(n=>'trait.brief_maia2.'+n))
  assert.deepEqual(result.dimensions,scoreAssessment(en,answers).dimensions)
  for(const [other,group] of Object.entries(maiaGroups)){
   const expected=group.reduce((sum,i)=>sum+(maiaReverse.has(i)?5-answers[itemId('brief-maia2',i)]:answers[itemId('brief-maia2',i)]),0)
   assert.equal(dimension(result,'trait.brief_maia2.'+other).value,expected)
  }
  assert.equal(dimension(result,key).value,total)
  assertDescriptive(result,dimension(result,key))
  points++
 }
 assert.equal(points,128)
})

test('the registered account catalog and original V14 lessons resolve exact RU editions without guest admission',async()=>{
 const rows=editions.map(row),ids=registeredAccountLocalizedIds(rows)
 assert.deepEqual(ids,editions.map(d=>d.id))
 const en=buildExplorerEntries({locale:'en',audience:'account'})
 const ru=buildExplorerEntries({locale:'ru',audience:'account'})
 const available=v14LocalizedEntries(en,ru,'ru',ids,{selfDiscovery:true})
 const unavailable=v14LocalizedEntries(en,ru,'ru',[],{selfDiscovery:true})
 for(const d of editions){
  const pin=V14_LOCALIZED_RU_PINS[d.key],slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===d.key)
  assert.deepEqual(pin,{id:d.id,locale:'ru',version:d.version,translationVersion:d.translationVersion,scoringVersion:d.scoringVersion,contentHash:d.contentHash,questionCount:d.questions.length})
  assert.equal(slot.lesson,sourcePins[d.key][3])
  assert.ok(slot.pins.some(p=>p.id===d.id))
  const entry=available.find(e=>e.key===d.key)
  assert.equal(entry.definition.id,d.id)
  assert.equal(entry.guestEligible,false)
  assert.equal(entry.starterEligible,false)
  assert.equal(entry.explicitOptIn,true)
  const href=new URL(v13LibraryHref(slot,pin,'ru',available),'https://example.invalid')
  assert.equal(href.pathname,'/ru/app/tests')
  assert.equal(href.searchParams.get('test'),d.key)
  assert.equal(href.searchParams.get('from'),'self-discovery')
  assert.equal(href.searchParams.get('discoveryLocale'),'ru')
  assert.equal(v13LibraryHref(slot,pin,'ru',unavailable),null)
  const item=monitoringCatalogItem(d.key)
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'account',localizedAssessmentIds:ids}),d)
  assert.equal(resolveCatalogDefinition(item,'en',{audience:'account',localizedAssessmentIds:ids}),source(d))
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'guest',localizedAssessmentIds:ids}),source(d))
  const db={query:async(sql,params)=>{
   assert.match(sql,/from app\.assessment_versions where id=\$1/)
   assert.deepEqual(params,[d.id])
   return {rows:[row(d)]}
  }}
  assert.equal(await v13JournalEditionAllowed(db,slot,pin),true)
  for(const bad of [[],[{...row(d),status:'draft'}],[{...row(d),content_hash:'bad'}],[{...row(d),definition:{...d,title:'altered'}}]]){
   assert.deepEqual(registeredAccountLocalizedIds(bad),[])
   assert.equal(await v13JournalEditionAllowed({query:async()=>({rows:bad})},slot,pin),false)
  }
 }
})

test('RU course receipts preserve language and owner provenance; reporting covers every actual dimension',()=>{
 const owner='10000000-0000-4000-8000-000000000001',outsider='10000000-0000-4000-8000-000000000002'
 for(const [index,d] of editions.entries()){
  const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===d.key),pin=V14_LOCALIZED_RU_PINS[d.key]
  const runId='20000000-0000-4000-8000-'+String(index+1).padStart(12,'0')
  const run={id:runId,accountId:owner,...provenance(d),status:'completed',timezone:'UTC',startedAt:'2026-12-14T12:00:00.000Z'}
  const scored=scoreAssessment(d,answersAt(d,d.answerScale.min))
  const result={...scored,id:'30000000-0000-4000-8000-'+String(index+1).padStart(12,'0'),runId,accountId:owner}
  const receipt={...v13ReceiptDraft(slot,pin,run,owner),revision:1}
  assert.equal(readV13Receipt(receipt).definitionId,d.id)
  assert.doesNotMatch(receipt.text,/answers|dimensions|score/)
  assert.equal(readV13Receipt({...receipt,locale:'en'}),null)
  const verify=r=>r.definitionId===d.id&&r.contentHash===d.contentHash
  assert.equal(v13Progress([receipt],[result],[],owner,verify).get(slot.slotId).measured.length,1)
  assert.equal(v13Progress([receipt],[{...result,...provenance(source(d))}],[],owner,verify).get(slot.slotId).measured.length,0)
  assert.equal(v13Progress([receipt],[{...result,accountId:outsider}],[],owner,verify).get(slot.slotId).measured.length,0)
  for(const locale of ['en','ru']){
   const report=buildAssessmentResultReport(scored,locale)
   assert.equal(report.sections.length,scored.dimensions.length)
   assert.ok(report.sections.every(section=>section.bandBasis==='descriptive'))
  }
 }
})
