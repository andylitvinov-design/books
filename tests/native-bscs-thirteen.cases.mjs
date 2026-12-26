// Imported by the existing methodology suite after source registration.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {NATIVE_BSCS_THIRTEEN_DEFINITIONS as definitions} from '../data/assessments/native-bscs-thirteen-v1.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getAssessmentDefinition,getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {verifiedHistoryResult} from '../lib/assessments/verified-history.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {getTestScaleGuide} from '../lib/assessments/scale-guides.js'
import {MONITORING_CATALOG} from '../data/assessments/catalog.js'
import {resolveCatalogDefinition} from '../lib/assessments/catalog-locale.mjs'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {V14_COURSE_SLOTS,V14_EXTERNAL_SOURCE_SLOTS} from '../lib/app/personality-v14-course.mjs'

const item=n=>'bscs13.'+String(n).padStart(2,'0')
const numbers=Array.from({length:13},(_,i)=>i+1)
// Literal source key; independent of the configured scorer's metadata.
const negative=new Set([2,3,4,5,7,9,10,12,13])
const independentScore=answers=>numbers.reduce((sum,n)=>sum+(negative.has(n)?6-answers[item(n)]:answers[item(n)]),0)
const uniform=value=>Object.fromEntries(numbers.map(n=>[item(n),value]))
const row=d=>({id:d.id,definition:d,content_hash:d.contentHash,status:'published'})
const expected={
 en:{id:'a47f4268-6e28-5fd7-abf6-4e94d1c3b10a',hash:'sha256:6a3b3bea5f0949666da3afc0af2862c8333b324b90d9059150fc32f194b0d2d9'},
 ru:{id:'fb3aae9f-b143-52bb-ad11-cd0c67d83178',hash:'sha256:1e8718431633d2031ef621f30faaedd58bdfa2093a13e34bc2ee1cf2ef115627'},
}
const sourceEnglish=[
 'I am good at resisting temptation.',
 'I have a hard time breaking bad habits.',
 'I am lazy.',
 'I say inappropriate things.',
 'I do certain things that are bad for me, if they are fun.',
 'I refuse things that are bad for me.',
 'I wish I had more self-discipline.',
 'People would say that I have iron self-discipline.',
 'Pleasure and fun sometimes keep me from getting work done.',
 'I have trouble concentrating.',
 'I am able to work effectively toward long-term goals.',
 'Sometimes I can’t stop myself from doing something, even if I know it is wrong.',
 'I often act without thinking through all the alternatives.',
]

test('BSCS-13 preserves the licensed item table, explicit order mapping and separate exact Russian source identity',()=>{
 assert.equal(definitions.length,2)
 const [en,ru]=definitions
 assert.deepEqual(en.questions.map(q=>q.text),sourceEnglish)
 assert.deepEqual(en.source.sourceTableRowsInQuestionOrder,[7,1,2,3,4,5,6,8,9,10,11,12,13])
 assert.match(en.source.sourceFileHash,/^sha256:1cae7908d00ea5bca01c408547423abf227493d95422adf601f8ded3624d5987$/)
 assert.match(en.source.licenseUrl,/creativecommons\.org\/licenses\/by\/4\.0/)
 assert.match(en.source.validationLimitations,/poor fit.*13-item.*seven-item/)
 assert.deepEqual(ru.scoring,en.scoring)
 assert.equal(ru.source.translationSourceDefinitionId,en.id)
 assert.equal(ru.source.translationSourceContentHash,en.contentHash)
 assert.equal(ru.source.translationStatus,'editorial-forward-translation-not-psychometrically-validated')
 for(const d of definitions){
  assert.equal(d,getAssessmentDefinition('bscs-13','v1',d.instrumentLocale))
  assert.equal(d,getDefinitionById(expected[d.instrumentLocale].id))
  assert.equal(d.contentHash,expected[d.instrumentLocale].hash)
  const {contentHash,...body}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'))
  assert.equal(d.timeframe,'general-self-description')
  assert.deepEqual(d.questions.map(q=>q.id),numbers.map(item))
  assert.equal(d.questions.length,13)
  assert.ok(d.questions.every(q=>q.required===true&&q.anchors.length===2))
  assert.equal(d.responseAnchors,undefined,'Only the two published endpoints have verbal labels')
  assert.deepEqual(d.scoring.dimensions[0].reverseItems,[...negative].map(item))
  assert.equal(d.scoring.dimensions.length,1,'Do not silently substitute the seven-item factors')
 }
})

test('actual BSCS scorer applies all nine reversals, covers all 53 totals, and preserves bilingual descriptive reports',()=>{
 const uniformTotals=[49,44,39,34,29]
 for(const d of definitions){
  for(let raw=1;raw<=5;raw++)assert.equal(scoreAssessment(d,uniform(raw)).dimensions[0].value,uniformTotals[raw-1])
  for(const n of numbers)for(let raw=1;raw<=5;raw++){
   const answers={...uniform(3),[item(n)]:raw}
   const actual=scoreAssessment(d,answers).dimensions[0]
   assert.equal(actual.value,independentScore(answers),'Exact item polarity: '+n+'/'+raw)
   assert.equal(actual.value,39+(negative.has(n)?3-raw:raw-3))
  }
  const reached=[]
  for(let target=13;target<=65;target++){
   let extra=target-13
   const answers={}
   for(const n of numbers){const increment=Math.min(extra,4);extra-=increment;const oriented=1+increment;answers[item(n)]=negative.has(n)?6-oriented:oriented}
   assert.equal(extra,0)
   const result=scoreAssessment(d,answers),dimension=result.dimensions[0]
   assert.equal(dimension.value,target)
   assert.equal(dimension.value,independentScore(answers))
   assert.deepEqual([dimension.min,dimension.max,dimension.dimensionClass,dimension.direction],[13,65,'trait','non-normative'])
   assert.equal(verifiedHistoryResult(result),true)
   assert.deepEqual(result.dimensions,scoreAssessment(definitions[0],answers).dimensions)
   for(const locale of ['en','ru']){
    const band=interpretationBandModel(result,dimension,locale)
    assert.equal(band.verified,true)
    assert.equal(band.basis,'descriptive')
    assert.deepEqual(band.bands,[])
    assert.equal(band.currentBand,null)
    if(d.instrumentLocale==='ru')assert.ok(band.limitations.some(t=>/психометрическ|psychometric validation/.test(t)))
    const report=buildAssessmentResultReport(result,locale)
    assert.equal(report.sections.length,1)
    assert.equal(report.sections[0].value,target)
    assert.equal(report.sections[0].bandBasis,'descriptive')
   }
   reached.push(target)
  }
  assert.equal(reached.length,53)
 }
})

test('BSCS rejects missing, fractional and out-of-range responses and altered source provenance',()=>{
 for(const d of definitions){
  for(const n of numbers){
   const answers=uniform(3);delete answers[item(n)]
   assert.throws(()=>scoreAssessment(d,answers),{code:'REQUIRED_ANSWER'})
   for(const bad of [0,6,2.5,NaN,Infinity,'3'])
    assert.throws(()=>scoreAssessment(d,{...uniform(3),[item(n)]:bad}),{code:'INVALID_ANSWER'})
  }
  assert.throws(()=>scoreAssessment({...d,instructions:'Answer for the past week.'},uniform(3)),{code:'INVALID_PROVENANCE'})
  assert.throws(()=>scoreAssessment(d,{...uniform(3),unknown:3}),{code:'UNKNOWN_FIELD'})
 }
})

test('BSCS course and catalog require the exact registered language pair and keep trait scores outside correction goals',()=>{
 const rows=definitions.map(row),ids=registeredAccountLocalizedIds(rows)
 assert.deepEqual(ids,definitions.map(d=>d.id))
 const catalog=MONITORING_CATALOG.find(c=>c.key==='bscs-13')
 assert.ok(catalog)
 const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey==='bscs-13')
 assert.equal(slot.lesson,13)
 assert.equal(slot.tier,'B')
 assert.equal(slot.registryStatus,'registered-reference')
 assert.deepEqual(slot.pins.map(p=>p.id).sort(),definitions.map(d=>d.id).sort())
 assert.equal(V14_EXTERNAL_SOURCE_SLOTS.find(s=>s.definitionKey==='bscs-13').pins.length,0)
 for(const d of definitions){
  assert.equal(resolveCatalogDefinition(catalog,d.instrumentLocale,{audience:'account',localizedAssessmentIds:ids}),d)
  assert.equal(resolveCatalogDefinition(catalog,d.instrumentLocale,{audience:'guest',localizedAssessmentIds:ids}),null)
  assert.equal(resolveCatalogDefinition(catalog,d.instrumentLocale,{audience:'account',localizedAssessmentIds:[]}),null)
  const guide=getTestScaleGuide('bscs-13',d.instrumentLocale)
  assert.equal(guide.scales.length,1)
  assert.equal(guide.scales[0].type,'trait')
  assert.equal(guide.scales[0].axis,'personality')
  assert.equal(guide.scales[0].canChooseSkill,false)
  assert.equal(guide.scales[0].bands.basis,'descriptive')
 }
 for(const state of ['absent','retired','changed']){
  const source=row(definitions[0])
  if(state==='retired')source.status='retired'
  if(state==='changed')source.content_hash='sha256:'+'0'.repeat(64)
  const admitted=registeredAccountLocalizedIds([...(state==='absent'?[]:[source]),row(definitions[1])])
  assert.ok(!admitted.includes(definitions[1].id),state+' English source must deny Russian admission')
 }
})
