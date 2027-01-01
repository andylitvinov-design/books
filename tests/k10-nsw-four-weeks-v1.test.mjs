import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash,randomUUID} from 'node:crypto'
import {K10_NSW_DEFINITIONS,K10_NSW_CATALOG,K10_NSW_PINS} from '../data/assessments/k10-nsw-four-weeks-v1.mjs'
import {getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {resolveCatalogDefinition} from '../lib/assessments/catalog-locale.mjs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {compatibilityKey,compareResults} from '../lib/profile/history.js'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {createAppRepository} from '../lib/app/repository.js'
import {createGuestRepository} from '../lib/app/guest-repository.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'

const [en,ru]=K10_NSW_DEFINITIONS
const [card]=K10_NSW_CATALOG
const legacy=getAssessmentDefinition('k10','v1','en')
const mixed=[1,2,3,4,5,1,2,3,4,5]
const answers=(d,values)=>Object.fromEntries(d.questions.map((q,i)=>[q.id,Array.isArray(values)?values[i]:values]))
const registryRow=d=>({id:d.id,status:'published',content_hash:d.contentHash,definition:d})
const makeResult=(d,accountId)=>({...scoreAssessment(d,answers(d,mixed.map(n=>n+d.answerScale.min-1))),id:randomUUID(),accountId,measurementAt:'2026-12-15T15:00:00Z'})

test('official NSW identities and 4-week locale-specific items retain exact hash',()=>{
 assert.equal(legacy.id,'0fe8f9b7-a114-5808-96b8-922f36ac69d3')
 assert.equal(legacy.contentHash,'sha256:ef3c5d328e0b3abca3d0a78cd23b4d5a5bfe02605fa99b3a75bcd721108121d5')
 assert.equal(legacy.timeframe,'past-30-days')
 assert.deepEqual(legacy.answerScale,{min:0,max:4})
 assert.deepEqual(en.responseAnchors,['None of the time','A little of the time','Some of the time','Most of the time','All of the time'])
 assert.deepEqual(ru.responseAnchors,['Никогда','Редко','Иногда','Часто','Всегда'])
 assert.match(ru.questions[1].text,/как часто Вы нервничали/)
 assert.match(ru.questions[8].text,/не могло Вас развеселить/)
 assert.equal(ru.source.sourceEdition,'SMR060.983')
 assert.match(ru.source.languageNote,/Официальный русский бланк NSW Health/)
 for(const d of [en,ru]){
  const {contentHash,...body}=d
  assert.equal('sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'),contentHash)
  assert.equal(getAssessmentDefinition(d.key,'v1',d.instrumentLocale),d)
  assert.equal(d.timeframe,'past-4-weeks')
  assert.equal(d.questions.length,10)
  assert.equal(d.scoring.dimensions[0].items.length,10)
  assert.ok(!d.scoring.dimensions[0].reverseItems?.length)
  assert.ok(d.questions.every(q=>q.required))
 }
})
test('official direct sum: all-min 10, all-max 50, mixed 30; invalid or incomplete never scored',()=>{
 for(const d of [en,ru]){
  for(const [input,expected] of [[1,10],[5,50],[mixed,30]]){
   const score=scoreAssessment(d,answers(d,input))
   assert.deepEqual(score.dimensions.map(s=>[s.value,s.min,s.max]),[[expected,10,50]])
  }
  for(const q of d.questions){
   const incomplete=answers(d,3);delete incomplete[q.id]
   assert.throws(()=>scoreAssessment(d,incomplete),/REQUIRED_ANSWER/)
   for(const v of [null,0,6,2.5,'3'])assert.throws(()=>scoreAssessment(d,{...incomplete,[q.id]:v}),/REQUIRED_ANSWER|INVALID_ANSWER/)
  }
  assert.throws(()=>scoreAssessment(d,{...answers(d,3),'k10nsw.11':3}))
 }
})
test('descriptive bilingual result uses source edition and rejects tampered or cross-edition trend',()=>{
 const owner=randomUUID(),a=makeResult(en,owner),b=makeResult(ru,owner),previous=makeResult(legacy,owner)
 assert.notEqual(compatibilityKey(a),compatibilityKey(previous))
 assert.notEqual(compatibilityKey(a),compatibilityKey(b))
 assert.throws(()=>compareResults(a,previous),/INCOMPATIBLE_RESULTS/)
 assert.throws(()=>compareResults(a,b),/INCOMPATIBLE_RESULTS/)
 assert.equal(compareResults(a,{...a,id:randomUUID()})[0].delta,0)
 for(const [d,result] of [[en,a],[ru,b]])for(const locale of ['en','ru']){
  const band=interpretationBandModel(result,result.dimensions[0],locale)
  assert.equal(band.basis,'descriptive')
  assert.equal(band.verified,true)
  assert.deepEqual(band.bands,[])
  assert.equal(band.source,d.source.scoringUrl)
  const report=buildAssessmentResultReport(result,locale)
  assert.equal(report.sections.length,1)
  assert.equal(report.sections[0].value,30)
  assert.match(report.sections[0].meaning,/NSW Health/)
  assert.match(report.sections[0].meaning,locale==='ru'?/не диагноз/i:/not a diagnosis/i)
  assert.equal(interpretationBandModel({...result,contentHash:'tampered'},result.dimensions[0],locale).verified,false)
 }
})
test('discovery admits only current authenticated exact locale, with no English substitution',()=>{
 const exact=[registryRow(en),registryRow(ru)]
 assert.deepEqual(registeredAccountLocalizedIds(exact),[en.id,ru.id])
 for(const mismatch of [{status:'retired'},{content_hash:'wrong'},{definition:{}}])
  assert.deepEqual(registeredAccountLocalizedIds([{...registryRow(ru),...mismatch}]),[])
 for(const d of [en,ru]){
  const locale=d.instrumentLocale
  const ids=[d.id]
  assert.equal(resolveCatalogDefinition(card,locale,{audience:'account',localizedAssessmentIds:ids}),d)
  const badCard={...card,publishedDefinitionByLocale:{...K10_NSW_PINS,[locale]:{...K10_NSW_PINS[locale],contentHash:'wrong'}}}
  assert.equal(resolveCatalogDefinition(badCard,locale,{audience:'account',localizedAssessmentIds:ids}),null)
  const explorer=buildExplorerEntries({locale,audience:'account',localizedAssessmentIds:ids})
  assert.equal(explorer.find(c=>c.key===d.key)?.definition?.id,d.id)
  assert.equal(explorer.find(c=>c.key===d.key)?.selectable,true)
  assert.equal(resolveCatalogDefinition(card,locale,{audience:'guest',localizedAssessmentIds:ids}),null)
  assert.equal(resolveCatalogDefinition(card,locale,{audience:'account',localizedAssessmentIds:[locale==='ru'?en.id:ru.id]}),null)
 }
 assert.equal(resolveCatalogDefinition(card,'es',{audience:'account',localizedAssessmentIds:[en.id,ru.id]}),null)
})
test('direct account run requires published matching definition and cannot accept a guest',async()=>{
 for(const d of [en,ru]){
  const actor={id:randomUUID()}
  const input={definitionKey:d.key,definitionVersion:d.version,instrumentLocale:d.instrumentLocale,operationId:randomUUID()}
  await assert.rejects(createGuestRepository({}).startRun(null,input),/GUEST_TEST_UNAVAILABLE/)
  for(const badRow of [null,{...registryRow(d),status:'retired'},{...registryRow(d),content_hash:'wrong'},{...registryRow(d),definition:{}}]){
   const queries=[]
   const db={query:async sql=>{
    queries.push(sql)
    if(sql.includes('from app.accounts'))return {rows:[{status:'active',onboarding_state:'active'}]}
    if(sql.includes('from app.assessment_versions'))return {rows:badRow?[badRow]:[]}
    assert.fail('No run read/write allowed without exact published row')
   }}
   const repo=createAppRepository({}, {transaction:async (_config,_actor,callback)=>callback(db)})
   await assert.rejects(repo.startRun(actor,input),/INSTRUMENT_UNAVAILABLE/)
   assert.equal(queries.length,2)
  }
  const acceptedQueries=[]
  const db={query:async (sql,args)=>{
   acceptedQueries.push(sql)
   if(sql.includes('from app.accounts'))return {rows:[{status:'active',onboarding_state:'active',timezone:'America/Toronto'}]}
   if(sql.includes('from app.assessment_versions'))return {rows:[registryRow(d)]}
   if(sql.startsWith('select * from app.assessment_runs'))return {rows:[]}
   if(sql.startsWith('insert into app.assessment_runs')){
    assert.equal(args[1],d.id)
    return {rows:[{id:randomUUID(),assessment_version_id:d.id,account_id:actor.id,timezone:args[3],
     status:'draft',revision:0,progress:0,answers:{},started_at:'2026-12-15T15:00:00Z'}]}
   }
   assert.fail('Unexpected query: '+sql)
  }}
  const repo=createAppRepository({}, {transaction:async (_config,_actor,callback)=>callback(db)})
  const run=await repo.startRun(actor,input)
  assert.equal(run.definitionId,d.id)
  assert.equal(run.instrumentLocale,d.instrumentLocale)
  assert.ok(acceptedQueries.at(-1).startsWith('insert into app.assessment_runs'))
 }
})
