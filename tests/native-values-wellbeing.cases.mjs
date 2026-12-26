// Imported by the existing assessment-methodology CI suite; no feature-flag skip.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {NATIVE_VQ_TEN_DEFINITIONS} from '../data/assessments/native-vq-ten-v1.mjs'
import {NATIVE_SWLS_FIVE_DEFINITIONS} from '../data/assessments/native-swls-five-v1.mjs'
import {NATIVE_FLOURISHING_EIGHT_DEFINITIONS} from '../data/assessments/native-flourishing-eight-v1.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getAssessmentDefinition,getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {verifiedHistoryResult} from '../lib/assessments/verified-history.js'
import {getTestScaleGuide} from '../lib/assessments/scale-guides.js'

const definitions=[...NATIVE_VQ_TEN_DEFINITIONS,...NATIVE_SWLS_FIVE_DEFINITIONS,...NATIVE_FLOURISHING_EIGHT_DEFINITIONS]
const fixed={
 'vq-10':{id:'d5ccbb29-c508-5154-afa4-defa1dc06845',hash:'sha256:d7d6c994a670b51b894cc9d3cc9abef28750888b7bca8398d13c76e7197fa1ec',count:10,min:0,max:6},
 swls:{id:'de176f8a-b310-5be6-a685-b4513bbefe4f',hash:'sha256:fdfac7649198e5171790e72637e277bdcda48d12ec67b052ed8669d0d2ae463d',count:5,min:1,max:7},
 'flourishing-scale':{id:'cf0bc9f5-4c7b-587f-a111-4f822d38a23f',hash:'sha256:38ccfdcca86690ca8218f07657097d0e3b2f3ff54375ae1168ab71f655f70656',count:8,min:1,max:7},
}
const form=(key,locale)=>getAssessmentDefinition(key,'v1',locale)
const numbers=(start,end)=>Array.from({length:end-start+1},(_,i)=>i+start)
const answersFor=(ids,values)=>Object.fromEntries(ids.map((id,i)=>[id,values[i]]))
const vqIds=numbers(1,10).map(n=>'vq'+n)
const swlsIds=numbers(1,5).map(n=>'swls.'+String(n).padStart(2,'0'))
const fsIds=numbers(1,8).map(n=>'fs.'+String(n).padStart(2,'0'))
const vqProgress=[3,4,5,7,9],vqObstruction=[1,2,6,8,10] // Original paper Table 1, independently fixed.

function checkDescriptive(result){
 assert.equal(verifiedHistoryResult(result),true)
 for(const lang of ['en','ru']){
  const report=buildAssessmentResultReport(result,lang)
  assert.equal(report.sections.length,result.dimensions.length)
  for(const dim of result.dimensions){
   const model=interpretationBandModel(result,dim,lang)
   assert.equal(model.verified,true)
   assert.equal(model.basis,'descriptive')
   assert.deepEqual(model.bands,[])
   assert.equal(model.currentBand,null)
   if(result.instrumentLocale==='ru'&&result.definitionKey!=='swls')assert.ok(model.limitations.some(t=>/психометрическ|psychometric validation/.test(t)))
   if(result.instrumentLocale==='ru'&&result.definitionKey==='swls')assert.doesNotMatch(model.meaning,/самостоятельный перевод Holistic House|Holistic House translation/)
  }
 }
}
function checkVq(d,values){
 const result=scoreAssessment(d,answersFor(vqIds,values))
 const expectedProgress=values[2]+values[3]+values[4]+values[6]+values[8]
 const expectedObstruction=values[0]+values[1]+values[5]+values[7]+values[9]
 assert.deepEqual(result.dimensions.map(x=>[x.key,x.value,x.min,x.max]),[
  ['resources.vq.progress',expectedProgress,0,30],['resources.vq.obstruction',expectedObstruction,0,30],
 ])
 return result
}
function checkSingle(d,ids,values,key,min,max){
 const result=scoreAssessment(d,answersFor(ids,values))
 const expected=values.reduce((sum,value)=>sum+value,0)
 assert.deepEqual(result.dimensions.map(x=>[x.key,x.value,x.min,x.max]),[[key,expected,min,max]])
 return result
}

test('VQ, SWLS and Flourishing preserve exact English editions, separate Russian provenance and required integer responses',()=>{
 assert.equal(definitions.length,6)
 for(const [key,expected] of Object.entries(fixed)){
  const en=form(key,'en'),ru=form(key,'ru')
  assert.equal(en.id,expected.id)
  assert.equal(en.contentHash,expected.hash)
  assert.equal(ru.source.translationSourceDefinitionId,en.id)
  assert.equal(ru.source.translationSourceContentHash,en.contentHash)
  assert.equal(ru.source.translationStatus,key==='swls'?'author-hosted-translation-validation-not-established':'editorial-forward-translation-not-psychometrically-validated')
  assert.deepEqual(ru.scoring,en.scoring)
  assert.deepEqual(ru.answerScale,en.answerScale)
  assert.equal(ru.timeframe,en.timeframe)
  assert.deepEqual(ru.questions.map(q=>[q.id,q.required]),en.questions.map(q=>[q.id,q.required]))
  for(const d of [en,ru]){
   assert.equal(getDefinitionById(d.id),d)
   const {contentHash,...body}=d
   assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'))
   assert.equal(d.questions.length,expected.count)
   assert.deepEqual(d.answerScale,{min:expected.min,max:expected.max})
   assert.equal(d.responseAnchors.length,7)
   assert.ok(d.scoring.dimensions.every(x=>x.reverseItems.length===0))
   const answers=Object.fromEntries(d.questions.map(q=>[q.id,expected.min]))
   for(const q of d.questions){
    assert.equal(q.required,true)
    for(const missing of [undefined,null])assert.throws(()=>scoreAssessment(d,{...answers,[q.id]:missing}),{code:'REQUIRED_ANSWER'})
    for(const bad of [expected.min-1,expected.max+1,expected.min+0.5,NaN,String(expected.min)])
     assert.throws(()=>scoreAssessment(d,{...answers,[q.id]:bad}),{code:'INVALID_ANSWER'})
   }
   assert.throws(()=>scoreAssessment({...d,instructions:'Changed administration'},answers),{code:'INVALID_PROVENANCE'})
  }
 }
 const officialRu=form('swls','ru')
 assert.equal(officialRu.contentHash,'sha256:5addf5859aa87035e32432c3b488b675cfc36b1645266796b87d5d4c30fde94e')
 assert.equal(officialRu.translationVersion,'author-ru-martemyanova-university-form-v1')
 assert.equal(officialRu.source.translationAuthor,'Galina Martemyanova')
 assert.equal(officialRu.source.sourceDocumentHash,'sha256:70ea015854230ae995faa51f9ac3e88c5c7b5729387de151556eda2abf459723')
 assert.deepEqual(officialRu.responseAnchors,['совершенно несогласен','несогласен','немного не согласен','неопределенно /и согласен и не согласен/','немного согласен','согласен','совершенно согласен'])
 assert.deepEqual(officialRu.questions.map(q=>q.text),[
  'Почти во всем моя жизнь соответствует моему идеалу.',
  'Условия моей жизни превосходные.',
  'Я удовлетворен своей жизнью.',
  'Пока я достигал в главном всего, чего хотел в жизни.',
  'Если бы я смог прожить свою жизнь еще раз, я бы почти ничего в ней не изменил.',
 ])
 assert.equal(officialRu.source.validationEvidenceStatus,'not-established-for-this-specific-author-hosted-russian-translation')
 for(const key of ['swls','flourishing-scale']){
  const d=form(key,'en')
  assert.equal(d.source.rightsBasis,'author-university-professional-use-and-translation-grant')
  assert.equal(d.source.conflictingPermissionUrl,'https://eddiener.com/scales/')
  assert.match(d.source.rightsSourceConflict,/noncommercial-only/)
  assert.match(d.source.instrumentUrl,/labs\.psychology\.illinois\.edu/)
 }
})

test('VQ source keys remain independent across all 961 score pairs, every item choice and mixed vectors in EN/RU',()=>{
 assert.deepEqual([...vqProgress,...vqObstruction].sort((a,b)=>a-b),numbers(1,10))
 for(const locale of ['en','ru']){
  const d=form('vq-10',locale)
  assert.equal(d.timeframe,'past-seven-days-including-today')
  assert.deepEqual(d.responseAnchors.slice(1,6),['1','2','3','4','5'])
  for(let progress=0;progress<=30;progress++)for(let obstruction=0;obstruction<=30;obstruction++){
   const values=Array(10).fill(0)
   for(const [group,total] of [[vqProgress,progress],[vqObstruction,obstruction]]){
    let left=total
    for(const n of group){values[n-1]=Math.min(6,left);left-=values[n-1]}
    assert.equal(left,0)
   }
   const result=checkVq(d,values)
   assert.equal(result.dimensions[0].value,progress)
   assert.equal(result.dimensions[1].value,obstruction)
  }
  for(let position=0;position<10;position++)for(let value=0;value<=6;value++){
   const values=Array(10).fill(0);values[position]=value;checkVq(d,values)
  }
  let state=0x7a219e31
  for(let vector=0;vector<2048;vector++){
   const values=numbers(1,10).map(()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%7})
   checkVq(d,values)
  }
  for(const values of [Array(10).fill(0),Array(10).fill(3),Array(10).fill(6),[6,6,0,0,0,6,0,6,0,6],[0,0,6,6,6,0,6,0,6,0]])
   checkDescriptive(checkVq(d,values))
 }
})

test('SWLS all 16,807 response vectors per language use the original seven-point five-item sum',()=>{
 for(const locale of ['en','ru']){
  const d=form('swls',locale),reached=new Set()
  assert.equal(d.timeframe,'general-life-evaluation-unspecified-period')
  assert.deepEqual(d.questions.map(q=>q.id),swlsIds)
  for(let vector=0;vector<16807;vector++){
   let digits=vector
   const values=swlsIds.map(()=>{const value=digits%7+1;digits=Math.floor(digits/7);return value})
   const result=checkSingle(d,swlsIds,values,'resources.swls.total',5,35)
   reached.add(result.dimensions[0].value)
  }
  assert.deepEqual([...reached].sort((a,b)=>a-b),numbers(5,35))
  for(const values of [Array(5).fill(1),Array(5).fill(4),Array(5).fill(7),[1,7,2,6,3]])
   checkDescriptive(checkSingle(d,swlsIds,values,'resources.swls.total',5,35))
 }
})

test('Flourishing uses one eight-item sum, covering every total, every item choice and 2,048 mixed vectors per language',()=>{
 for(const locale of ['en','ru']){
  const d=form('flourishing-scale',locale)
  assert.equal(d.timeframe,'general-self-evaluation-unspecified-period')
  assert.deepEqual(d.questions.map(q=>q.id),fsIds)
  for(let total=8;total<=56;total++){
   let left=total-8
   const values=fsIds.map(()=>{const extra=Math.min(6,left);left-=extra;return 1+extra})
   assert.equal(left,0)
   const result=checkSingle(d,fsIds,values,'resources.flourishing.total',8,56)
   assert.equal(result.dimensions[0].value,total)
  }
  for(let position=0;position<8;position++)for(let value=1;value<=7;value++){
   const values=Array(8).fill(1);values[position]=value
   checkSingle(d,fsIds,values,'resources.flourishing.total',8,56)
  }
  let state=0xb82c1d79
  for(let vector=0;vector<2048;vector++){
   const values=fsIds.map(()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%7+1})
   checkSingle(d,fsIds,values,'resources.flourishing.total',8,56)
  }
  for(const values of [Array(8).fill(1),Array(8).fill(4),Array(8).fill(7),[1,7,2,6,3,5,4,1]])
   checkDescriptive(checkSingle(d,fsIds,values,'resources.flourishing.total',8,56))
 }
})

test('values and wellbeing have bilingual method guides matching each actual scored dimension',()=>{
 for(const key of Object.keys(fixed)){
  const markdown=readFileSync(new URL('../docs/assessments/guides/'+key+'.md',import.meta.url),'utf8')
  assert.ok(markdown.includes('**Instrument ID:** `'+key+'`'))
  assert.match(markdown,/What this test explores/)
  assert.match(markdown,/Что можно попробовать/)
  for(const locale of ['en','ru']){
   const guide=getTestScaleGuide(key,locale),d=form(key,locale)
   assert.ok(guide)
   assert.deepEqual(guide.scales.map(s=>s.key),d.scoring.dimensions.map(s=>s.key))
   assert.ok(guide.scales.every(s=>s.bands.basis==='descriptive'&&s.bands.rows.length===0))
   for(const dimension of d.scoring.dimensions)assert.ok(markdown.includes('`'+dimension.key+'`'))
  }
 }
})
