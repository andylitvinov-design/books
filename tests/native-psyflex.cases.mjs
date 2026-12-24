// Included by the existing methodology suite; exercises the actual registered scorer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {NATIVE_PSYFLEX_SIX_DEFINITIONS as definitions} from '../data/assessments/native-psyflex-six-v1.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getAssessmentDefinition,getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {verifiedHistoryResult} from '../lib/assessments/verified-history.js'
import {getTestScaleGuide} from '../lib/assessments/scale-guides.js'

const ids=['psyflex.01','psyflex.02','psyflex.03','psyflex.04','psyflex.05','psyflex.06']
const answers=values=>Object.fromEntries(ids.map((id,i)=>[id,values[i]]))
const form=locale=>getAssessmentDefinition('psy-flex-6','v1',locale)

test('Psy-Flex pins the six CC BY English items, original author key and separate Russian translation',()=>{
 assert.equal(definitions.length,2)
 const en=form('en'),ru=form('ru')
 assert.equal(en.id,'d4263abd-a70e-5a0f-b77d-b99411025174')
 assert.equal(en.contentHash,'sha256:d20e8d89f3d8c4eb89605713e31a586bc5013fdca5a033d1b6b29348def9c011')
 assert.equal(ru.id,'d19e443a-3196-5869-b214-744e8edee25f')
 assert.equal(ru.contentHash,'sha256:939bc69e3b09ab5dfb2c19ea955a6e3f30a973202ab8dff3ab511f3286d28a4f')
 assert.equal(ru.questions[1].text,'Если нужно, я могу допустить неприятные мысли и переживания, не испытывая необходимости сразу от них избавляться.')
 assert.equal(ru.source.translationSourceDefinitionId,en.id)
 assert.equal(ru.source.translationSourceContentHash,en.contentHash)
 assert.equal(ru.source.translationStatus,'editorial-forward-translation-not-psychometrically-validated')
 assert.deepEqual(ru.scoring,en.scoring)
 assert.deepEqual(en.responseAnchors,['Very seldom','Seldom','From time to time','Often','Very often'])
 assert.deepEqual(ru.responseAnchors,['Очень редко','Редко','Время от времени','Часто','Очень часто'])
 for(const d of definitions){
  assert.equal(getDefinitionById(d.id),d)
  const {contentHash,...body}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'))
  assert.equal(d.timeframe,'past-7-days')
  assert.deepEqual(d.questions.map(q=>q.id),ids)
  assert.deepEqual(d.answerScale,{min:1,max:5})
  assert.equal(d.scoring.dimensions.length,1)
  assert.deepEqual(d.scoring.dimensions[0].reverseItems,[])
  assert.equal(d.source.licenseUrl,'https://creativecommons.org/licenses/by/4.0/')
  assert.match(d.source.permissionUrl,/10\.1007\/s12144-024-06241-9$/)
  assert.match(d.source.licensedMaterialCitation,/Neto/)
  assert.match(d.source.licensedMaterialCitation,/Gloster/)
  assert.ok(d.questions.every(q=>q.required===true))
  const base=answers([1,1,1,1,1,1])
  for(const id of ids){
   for(const missing of [undefined,null])assert.throws(()=>scoreAssessment(d,{...base,[id]:missing}),{code:'REQUIRED_ANSWER'})
   for(const invalid of [0,6,1.5,'1',NaN])assert.throws(()=>scoreAssessment(d,{...base,[id]:invalid}),{code:'INVALID_ANSWER'})
  }
  assert.throws(()=>scoreAssessment({...d,instructions:'Changed recall period'},base),{code:'INVALID_PROVENANCE'})
 }
})

test('all 15,625 Psy-Flex answer vectors per language match an independent six-answer sum',()=>{
 for(const locale of ['en','ru']){
  const d=form(locale),reached=new Set()
  for(let vector=0;vector<15625;vector++){
   let digits=vector
   const values=ids.map(()=>{const value=digits%5+1;digits=Math.floor(digits/5);return value})
   const result=scoreAssessment(d,answers(values))
   const expected=values[0]+values[1]+values[2]+values[3]+values[4]+values[5]
   assert.deepEqual(result.dimensions.map(x=>[x.key,x.value,x.min,x.max]),[['resources.psyflex.total',expected,6,30]])
   reached.add(expected)
  }
  assert.deepEqual([...reached].sort((a,b)=>a-b),Array.from({length:25},(_,i)=>i+6))
 }
})

test('Psy-Flex reports and bilingual guide remain one descriptive total without transferred norms',()=>{
 const markdown=readFileSync(new URL('../docs/assessments/guides/psy-flex-6.md',import.meta.url),'utf8')
 assert.ok(markdown.includes('**Instrument ID:** `psy-flex-6`'))
 assert.ok(markdown.includes('`resources.psyflex.total`'))
 assert.match(markdown,/CC BY 4\.0/)
 assert.match(markdown,/Что можно попробовать/)
 for(const locale of ['en','ru']){
  const d=form(locale)
  for(const values of [[1,1,1,1,1,1],[5,5,5,5,5,5],[1,5,2,4,3,1]]){
   const result=scoreAssessment(d,answers(values))
   assert.equal(verifiedHistoryResult(result),true)
   for(const language of ['en','ru']){
    const report=buildAssessmentResultReport(result,language)
    assert.equal(report.sections.length,1)
    const model=interpretationBandModel(result,result.dimensions[0],language)
    assert.equal(model.verified,true)
    assert.equal(model.basis,'descriptive')
    assert.deepEqual(model.bands,[])
    assert.equal(model.currentBand,null)
    assert.match(model.summary,/6[–-]30/)
    assert.match(model.summary,language==='ru'?/насколько часто.*семь дней/:/how often.*last seven days/)
    assert.match(model.summary,language==='ru'?/один общий показатель.*не шесть отдельных подшкал/:/one composite, not six separate subscales/)
    assert.match(model.construct,language==='ru'?/Психологическая гибкость/:/Psychological flexibility/)
    assert.doesNotMatch(model.summary,/agreement|stronger agreement|согласия|согласие с|общий ресурс|general resource/i)
    if(locale==='ru')assert.ok(model.limitations.some(t=>/психометрическ|psychometric validation/.test(t)))
   }
  }
  const guide=getTestScaleGuide('psy-flex-6',locale)
  assert.equal(guide.scales.length,1)
  assert.equal(guide.scales[0].key,'resources.psyflex.total')
  assert.equal(guide.scales[0].axis,'emotional_regulation')
  assert.equal(guide.scales[0].bands.basis,'descriptive')
 }
})
