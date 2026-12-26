// Runs in the existing assessment methodology CI suite.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {NATIVE_COURSE_COMPLETION_DEFINITIONS as allDefinitions,NATIVE_COURSE_COMPLETION_PINS as pins} from '../data/assessments/native-course-completion-v1.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getAssessmentDefinition,getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {verifiedHistoryResult} from '../lib/assessments/verified-history.js'
import {getTestScaleGuide} from '../lib/assessments/scale-guides.js'
import {MONITORING_CATALOG} from '../data/assessments/catalog.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {resolveCatalogDefinition} from '../lib/assessments/catalog-locale.mjs'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {v14LocalizedEntries} from '../lib/app/personality-v14-localized-entry.mjs'
import {V14_COURSE_SLOTS} from '../lib/app/personality-v14-course.mjs'
import {PERSONALITY_ASSESSMENT_V13_SLOTS as originalSlots} from '../lib/app/personality-assessment-v13.mjs'
import {v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
import {v13JournalEditionAllowed} from '../lib/app/personality-v13-journal-admission.mjs'
import {v13ReceiptDraft,readV13Receipt,v13Progress} from '../lib/app/personality-v13-progress.mjs'
import {externalDraft,readExternal,externalRecords,externalRecorded,hasExternalForm} from '../lib/app/v13-external-results.mjs'
import {buildNativeCourseRegistrationSql,NATIVE_COURSE_SEED} from '../scripts/export-native-course-registration.mjs'

const form=(key,locale)=>getAssessmentDefinition(key,'v1',locale)
const integers=(min,max)=>Array.from({length:max-min+1},(_,i)=>min+i)
const responses=(d,value)=>Object.fromEntries(d.questions.map(q=>[q.id,value??q.min??d.answerScale.min]))
const row=d=>({id:d.id,definition:d,content_hash:d.contentHash,status:'published'})
const fixedSources={
 'three-item-loneliness':{id:'484ccb83-00f1-5c5e-b6f9-b8da0f77e605',hash:'sha256:b4595cc9a90cd471d02965fff794c88226524d98082ec121ee866c5c1eccc18d',count:3,lesson:5},
 'csi-4':{id:'7eca8230-90bb-5b6b-bbc3-d20d34d6c159',hash:'sha256:d0a8c42f574d1f5e73e2984a35e222194aee0410c732dc28fa970a2b8fb23336',count:4,lesson:6},
 'ders-16':{id:'a56ffad9-707f-5c70-955e-928be7059b1d',hash:'sha256:ffdb7c6d91329d53dc92ffc3980d5d5d404edbac95dc075ed235b9757e829b9f',count:16,lesson:3},
}
const definitions=allDefinitions.filter(d=>Object.hasOwn(fixedSources,d.key))
const dersGroups={total:integers(1,16),clarity:[1,2],goals:[3,7,15],impulse:[4,8,11],nonacceptance:[9,10,13],strategies:[5,6,12,14,16]}
const dersId=n=>'ders16.'+String(n).padStart(2,'0')
function descriptive(result){
 assert.equal(verifiedHistoryResult(result),true)
 for(const locale of ['en','ru']){
  const report=buildAssessmentResultReport(result,locale)
  assert.equal(report.sections.length,result.dimensions.length)
  for(const dim of result.dimensions){
   const model=interpretationBandModel(result,dim,locale)
   assert.equal(model.verified,true)
   assert.equal(model.basis,'descriptive')
   assert.deepEqual(model.bands,[])
   assert.equal(model.currentBand,null)
   if(result.instrumentLocale==='ru')assert.ok(model.limitations.some(t=>/психометрическ|psychometric validation/.test(t)))
  }
 }
}

test('native additions preserve exact source editions, translation pins and deterministic additive registration',()=>{
 assert.deepEqual([...new Set(definitions.map(d=>d.key))].sort(),Object.keys(fixedSources).sort())
 assert.equal(definitions.length,6)
 for(const [key,expected] of Object.entries(fixedSources)){
  const en=form(key,'en'),ru=form(key,'ru')
  assert.equal(en.id,expected.id)
  assert.equal(en.contentHash,expected.hash)
  assert.equal(ru.source.translationSourceDefinitionId,en.id)
  assert.equal(ru.source.translationSourceContentHash,en.contentHash)
  assert.notEqual(en.id,ru.id)
  assert.deepEqual(ru.scoring,en.scoring)
  assert.deepEqual(ru.answerScale,en.answerScale)
  assert.equal(ru.timeframe,en.timeframe)
  assert.deepEqual(ru.questions.map(q=>[q.id,q.required,q.min,q.max,q.responseAnchors?.length]),en.questions.map(q=>[q.id,q.required,q.min,q.max,q.responseAnchors?.length]))
  for(const d of [en,ru]){
   const {contentHash,...payload}=d
   assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
   assert.equal(getDefinitionById(d.id),d)
   assert.equal(d.questions.length,expected.count)
   assert.ok(d.questions.every(q=>typeof q.text==='string'&&q.text.trim()))
   const answers=responses(d)
   assert.throws(()=>scoreAssessment(d,{...answers,[d.questions[0].id]:undefined}),{code:'REQUIRED_ANSWER'})
   for(const bad of [-1,0.5,NaN,(d.questions[0].max??d.answerScale.max)+1])
    assert.throws(()=>scoreAssessment(d,{...answers,[d.questions[0].id]:bad}),{code:'INVALID_ANSWER'})
   assert.throws(()=>scoreAssessment({...d,instructions:'Different administration'},answers),{code:'INVALID_PROVENANCE'})
  }
 }
 const seed=readFileSync(new URL('../'+NATIVE_COURSE_SEED,import.meta.url),'utf8')
 assert.equal(seed,buildNativeCourseRegistrationSql(),'Equivalent to the offline generator --check gate')
 assert.doesNotMatch(seed,/\b(?:UPDATE|DELETE\s+FROM)\s+app\./i)
})

test('all 27 loneliness response vectors have the independent three-item sum and no categorical cutoff',()=>{
 for(const locale of ['en','ru']){
  const d=form('three-item-loneliness',locale),reached=new Set()
  assert.deepEqual(d.responseAnchors,locale==='en'?['Hardly ever or never','Some of the time','Often']:['Почти никогда или никогда','Иногда','Часто'])
  assert.equal(d.timeframe,'general-frequency-unspecified-period')
  for(let a=1;a<=3;a++)for(let b=1;b<=3;b++)for(let c=1;c<=3;c++){
   const answers={'loneliness3.01':a,'loneliness3.02':b,'loneliness3.03':c},result=scoreAssessment(d,answers)
   assert.equal(result.dimensions.length,1)
   assert.equal(result.dimensions[0].key,'state.loneliness.three_item_total')
   assert.equal(result.dimensions[0].value,a+b+c)
   assert.deepEqual(result.dimensions,scoreAssessment(form(d.key,'en'),answers).dimensions)
   reached.add(a+b+c)
   descriptive(result)
  }
  assert.deepEqual([...reached].sort((a,b)=>a-b),integers(3,9))
 }
})

test('all 1512 CSI-4 vectors preserve the 0–6 first item, 0–5 remaining items and a valid zero total',()=>{
 const catalog=MONITORING_CATALOG.find(c=>c.key==='csi-4')
 assert.equal(catalog.responseDisplay,'labels-only')
 assert.match(catalog.applicabilityNotice.ru,/пропустите/)
 for(const locale of ['en','ru']){
  const d=form('csi-4',locale),reached=new Set()
  assert.deepEqual(d.questions.map(q=>[q.min,q.max,q.responseAnchors.length]),[[0,6,7],[0,5,6],[0,5,6],[0,5,6]])
  assert.equal(d.timeframe,'general-current-no-fixed-period')
  for(let a=0;a<=6;a++)for(let b=0;b<=5;b++)for(let c=0;c<=5;c++)for(let e=0;e<=5;e++){
   const answers={'csi4.01':a,'csi4.02':b,'csi4.03':c,'csi4.04':e},result=scoreAssessment(d,answers)
   assert.equal(result.dimensions.length,1)
   assert.equal(result.dimensions[0].value,a+b+c+e)
   assert.deepEqual(result.dimensions,scoreAssessment(form(d.key,'en'),answers).dimensions)
   reached.add(a+b+c+e)
  }
  assert.deepEqual([...reached].sort((a,b)=>a-b),integers(0,21))
  assert.equal(scoreAssessment(d,responses(d,0)).dimensions[0].value,0)
  assert.throws(()=>scoreAssessment(d,{...responses(d,0),'csi4.02':6}),{code:'INVALID_ANSWER'})
  for(const total of integers(0,21)){
   let left=total;const answers={}
   for(const [i,max] of [6,5,5,5].entries()){const value=Math.min(max,left);answers['csi4.0'+(i+1)]=value;left-=value}
   descriptive(scoreAssessment(d,answers))
  }
 }
})

test('DERS-16 has exact five nonoverlapping components, no reversals, and all 134 reachable dimension sums',()=>{
 assert.ok(getTestScaleGuide('ders-16','ru').scales.every(s=>s.axis==='emotional_regulation'))
 for(const locale of ['en','ru']){
  const d=form('ders-16',locale)
  assert.equal(d.timeframe,'usual-frequency-no-fixed-period')
  assert.deepEqual(d.scoring.dimensions.map(s=>s.key),Object.keys(dersGroups).map(k=>'state.ders16.'+k))
  assert.ok(d.scoring.dimensions.every(s=>s.reverseItems.length===0))
  assert.deepEqual(Object.values(dersGroups).slice(1).flat().sort((a,b)=>a-b),integers(1,16))
  let points=0
  for(const [name,items] of Object.entries(dersGroups))for(const target of integers(items.length,5*items.length)){
   const answers=responses(d,1);let left=target-items.length
   for(const n of items){const extra=Math.min(4,left);answers[dersId(n)]+=extra;left-=extra}
   assert.equal(left,0)
   const result=scoreAssessment(d,answers)
   for(const [key,group] of Object.entries(dersGroups))assert.equal(result.dimensions.find(s=>s.key==='state.ders16.'+key).value,group.reduce((sum,n)=>sum+answers[dersId(n)],0))
   assert.equal(result.dimensions[0].value,result.dimensions.slice(1).reduce((sum,dim)=>sum+dim.value,0))
   assert.equal(result.dimensions.find(s=>s.key==='state.ders16.'+name).value,target)
   assert.deepEqual(result.dimensions,scoreAssessment(form(d.key,'en'),answers).dimensions)
   descriptive(result)
   points++
  }
  assert.equal(points,134)
 }
})

test('native course routing admits exact registered EN/RU pairs and denies absent, changed or retired sources',async()=>{
 const rows=definitions.map(row),ids=registeredAccountLocalizedIds(rows)
 assert.deepEqual(ids,definitions.map(d=>d.id))
 const entriesByLocale=Object.fromEntries(['en','ru'].map(locale=>{
  const en=buildExplorerEntries({locale:'en',audience:'account',localizedAssessmentIds:ids})
  return [locale,v14LocalizedEntries(en,buildExplorerEntries({locale,audience:'account'}),locale,ids,{selfDiscovery:true})]
 }))
 for(const d of definitions){
  const catalog=MONITORING_CATALOG.find(c=>c.key===d.key),slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===d.key),pin=pins[d.key][d.instrumentLocale]
  assert.equal(slot.lesson,fixedSources[d.key].lesson)
  assert.equal(slot.registryStatus,'registered-reference')
  assert.equal(slot.pins.length,2)
  assert.equal(originalSlots.find(s=>s.slotId===slot.slotId).pins.length,0,'Original reference plan is immutable')
  const entry=entriesByLocale[d.instrumentLocale].find(e=>e.key===d.key)
  assert.equal(entry.definition,d)
  assert.equal(entry.selectable,true)
  assert.equal(entry.free,true)
  assert.equal(entry.guestEligible,false)
  assert.equal(entry.starterEligible,false)
  assert.equal(entry.explicitOptIn,true)
  assert.equal(resolveCatalogDefinition(catalog,d.instrumentLocale,{audience:'guest',localizedAssessmentIds:ids}),null)
  assert.equal(resolveCatalogDefinition(catalog,d.instrumentLocale,{audience:'account',localizedAssessmentIds:[]}),null)
  const href=new URL(v13LibraryHref(slot,pin,'ru',entriesByLocale[d.instrumentLocale]),'https://example.invalid')
  assert.equal(href.pathname,'/'+d.instrumentLocale+'/app/tests')
  assert.equal(href.searchParams.get('test'),d.key)
  assert.equal(href.searchParams.get('discoveryLocale'),'ru')
  assert.equal(v13LibraryHref(slot,pin,'ru',buildExplorerEntries({locale:d.instrumentLocale,audience:'account'})),null)
  const pair=rows.filter(r=>r.definition.key===d.key)
  assert.equal(await v13JournalEditionAllowed({query:async(sql,args)=>{
   assert.match(sql,/where id=any\(\$1::uuid\[\]\)/)
   assert.ok(args[0].includes(d.id))
   return {rows:pair.filter(r=>args[0].includes(r.id))}
  }},slot,pin),true)
  for(const bad of [[],pair.map(r=>r.id===d.id?{...r,status:'retired'}:r),pair.map(r=>r.id===d.id?{...r,content_hash:'wrong'}:r),pair.map(r=>r.id===d.id?{...r,definition:{...r.definition,title:'different'}}:r)]){
   assert.ok(!registeredAccountLocalizedIds(bad).includes(d.id))
   assert.equal(await v13JournalEditionAllowed({query:async()=>({rows:bad})},slot,pin),false)
  }
  if(d.instrumentLocale==='ru'){
   assert.deepEqual(registeredAccountLocalizedIds([row(d)]),[])
   const missingSource=pair.map(r=>r.definition.instrumentLocale==='en'?{...r,status:'retired'}:r)
   assert.deepEqual(registeredAccountLocalizedIds(missingSource),[])
   assert.equal(await v13JournalEditionAllowed({query:async()=>({rows:missingSource})},slot,pin),false)
   assert.equal(entry.validity.languageVerified,false)
  }
 }
})

test('historical external entries stay readable and never become native results or verified course completion',()=>{
 const owner='10000000-0000-4000-8000-000000000001'
 for(const [index,key] of Object.keys(fixedSources).entries()){
  const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===key),d=form(key,'ru'),pin=pins[key].ru
  const id='20000000-0000-4000-8000-'+String(index+1).padStart(12,'0')
  const min=key==='csi-4'?0:key==='ders-16'?16:3
  const external={...externalDraft(key,{total:String(min)},null,'ru',id,'2026-12-08T12:00:00.000Z','UTC'),revision:1}
  assert.equal(readExternal(external).key,key)
  assert.equal(externalRecords([external],key).length,1)
  assert.equal(hasExternalForm(slot),false)
  assert.equal(externalRecorded([external],slot),false)
  assert.equal(readV13Receipt(external),null)
  assert.equal(v13Progress([external],[],[],owner,verifiedHistoryResult).get(slot.slotId).measured.length,0)
  const run={id,accountId:owner,...provenance(d),status:'completed',timezone:'UTC',startedAt:'2026-12-14T12:00:00.000Z'}
  const receipt={...v13ReceiptDraft(slot,pin,run,owner),revision:1}
  const result={...scoreAssessment(d,responses(d)),id:'30000000-0000-4000-8000-'+String(index+1).padStart(12,'0'),runId:id,accountId:owner}
  assert.equal(v13Progress([external,receipt],[result],[],owner,verifiedHistoryResult).get(slot.slotId).measured.length,1)
  assert.equal(externalRecords([external,receipt],key).length,1)
 }
 const hub=readFileSync(new URL('../components/app/personality-assessment-v13-hub.jsx',import.meta.url),'utf8')
 assert.match(hub,/const external=confirmed\?externalRecords\(journal\.entries,slot\.definitionKey\):\[\]/,'Saved external entries remain visible in the separate results history')
})
