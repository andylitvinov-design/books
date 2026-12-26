import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {BRS_NATIVE_CANDIDATES,BRS_NATIVE_DEFINITIONS,BRS_NATIVE_PINS,BRS_NATIVE_CATALOG} from '../data/assessments/brs-native-v1.mjs'
import {V14_COURSE_SLOTS} from '../lib/app/personality-v14-course.mjs'
import {PERSONALITY_STAR_AXES,buildPersonalityStar} from '../lib/app/personality-star.mjs'
import {getAssessmentDefinition,getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {assessmentExplanation} from '../lib/assessments/assessment-methodology.js'
import {hasExternalForm,externalDraft,readExternal,displayedExternalValues} from '../lib/app/v13-external-results.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {v14LocalizedEntries} from '../lib/app/personality-v14-localized-entry.mjs'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {v13JournalEditionAllowed} from '../lib/app/personality-v13-journal-admission.mjs'
import {v13LibraryHref,v13OwnedHistory} from '../lib/app/personality-v13-journey.mjs'
import {verifiedHistoryResult} from '../lib/assessments/verified-history.js'
import {BRS_REGISTRATION_FILES,buildBrsRegistrationSql} from '../scripts/export-brs-native-registration.mjs'

const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey==='brs')
const ray=PERSONALITY_STAR_AXES.find(a=>a.key==='brs')
const owner='10000000-0000-4000-8000-000000000001'
const items=['brs1','brs2','brs3','brs4','brs5','brs6']
const answers=values=>Object.fromEntries(items.map((id,index)=>[id,values[index]]))
const row=d=>({id:d.id,content_hash:d.contentHash,definition:d,status:'published'})
const rows=BRS_NATIVE_DEFINITIONS.map(row)
const db=values=>({query:async(sql,params)=>{
 assert.match(sql,/select id,content_hash,definition,status from app\.assessment_versions/)
 assert.ok(params[0].includes(BRS_NATIVE_PINS.en.id))
 return {rows:values.filter(r=>params[0].includes(r.id))}
}})
const entriesFor=(locale,registered)=>{
 const en=buildExplorerEntries({locale:'en',audience:'account',localizedAssessmentIds:registered})
 if(locale==='en')return en
 const localized=buildExplorerEntries({locale,audience:'account',localizedAssessmentIds:registered})
 return v14LocalizedEntries(en,localized,locale,registered,{selfDiscovery:true})
}

test('BRS has three exact six-item editions with affirmative protocol attribution and honest translation status',()=>{
 assert.equal(BRS_NATIVE_DEFINITIONS.length,3)
 assert.equal(BRS_NATIVE_CANDIDATES,BRS_NATIVE_DEFINITIONS)
 assert.deepEqual(BRS_NATIVE_DEFINITIONS.map(d=>d.instrumentLocale),['en','ru','es'])
 for(const d of BRS_NATIVE_DEFINITIONS){
  const {contentHash,...body}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'))
  assert.equal(getAssessmentDefinition('brs','v1',d.instrumentLocale),d)
  assert.deepEqual(d.questions.map(q=>q.id),items)
  assert.equal(d.responseAnchors.length,5)
  assert.ok(d.questions.every(q=>q.required===true))
  assert.deepEqual(d.scoring.dimensions[0].reverseItems,['brs2','brs4','brs6'])
  assert.equal(d.scoring.dimensions[0].method,'mean')
  assert.equal(d.source.permissionUrl,'https://www.phenxtoolkit.org/protocols/view/251401')
  assert.equal(d.source.rightsBasis,'phenx-protocol-free-use-with-attribution')
  assert.match(d.source.permission,/does not assert a separate personal author licence/)
  assert.match(d.source.translationGuideUrl,/agingcenter\.duke\.edu/)
  if(d.instrumentLocale!=='en'){
   assert.equal(d.source.translationStatus,'hh-forward-translation-unvalidated')
   assert.equal(d.translationVersion,'hh-'+d.instrumentLocale+'-v1-unvalidated')
   assert.equal(d.source.translationSourceDefinitionId,BRS_NATIVE_PINS.en.id)
   assert.equal(d.source.translationSourceContentHash,BRS_NATIVE_PINS.en.contentHash)
   assert.deepEqual(d.scoring,BRS_NATIVE_DEFINITIONS[0].scoring)
   assert.ok(d.source.languageNote)
  }
 }
})

// Independent oracle uses the original published key, never the definition's reverseItems.
// Every vector reaches the production scorer; no release flag can silently skip this test.
test('actual scoreAssessment agrees with the independent BRS key for all 46875 EN/RU/ES vectors',()=>{
 let calls=0
 for(let index=0;index<5**6;index++){
  let code=index
  const values=Array.from({length:6},()=>{const value=1+code%5;code=Math.floor(code/5);return value})
  const expected=Math.round(((values[0]+(6-values[1])+values[2]+(6-values[3])+values[4]+(6-values[5]))/6)*100)/100
  const dimensions=BRS_NATIVE_DEFINITIONS.map(d=>{
   const result=scoreAssessment(d,answers(values));calls++
   assert.equal(result.definitionId,d.id)
   assert.equal(result.contentHash,d.contentHash)
   assert.equal(result.dimensions.length,1)
   assert.deepEqual(result.dimensions[0],{
    key:'resources.brs.resilience',value:expected,min:1,max:5,unit:'points',
    timeframe:'general-self-description',direction:'higher-reported-resource',
    dimensionClass:'resources',sourceConstruct:'Recovery from stress',
   })
   return result.dimensions
  })
  assert.deepEqual(dimensions[1],dimensions[0])
  assert.deepEqual(dimensions[2],dimensions[0])
 }
 assert.equal(calls,46875)
})

test('BRS extrema, all-equal answers, missing/invalid responses and spoofed definition are handled by the real engine',()=>{
 for(const d of BRS_NATIVE_DEFINITIONS){
  for(const [values,expected] of [[[1,5,1,5,1,5],1],[[5,1,5,1,5,1],5],[[3,3,3,3,3,3],3],[[1,1,1,1,1,1],3],[[5,5,5,5,5,5],3],[[2,3,4,5,1,2],2.5]]){
   assert.equal(scoreAssessment(d,answers(values)).dimensions[0].value,expected)
  }
  const valid=answers([3,3,3,3,3,3])
  for(const invalid of [0,6,1.5,'3',NaN,Infinity])assert.throws(()=>scoreAssessment(d,{...valid,brs1:invalid}),{code:'INVALID_ANSWER'})
  for(const missing of [null,undefined])assert.throws(()=>scoreAssessment(d,{...valid,brs6:missing}),{code:'REQUIRED_ANSWER'})
  assert.throws(()=>scoreAssessment({...d,questions:d.questions.map((q,i)=>i? q:{...q,text:'changed'})},valid),{code:'INVALID_PROVENANCE'})
  assert.throws(()=>scoreAssessment({...d,contentHash:'forged'},valid),{code:'INVALID_PROVENANCE'})
 }
})

test('BRS catalog, course, ray and every language require exact published rows and preserve normal runner routing',async()=>{
 assert.equal(BRS_NATIVE_CATALOG.length,1)
 assert.equal(slot.lesson,2);assert.equal(slot.tier,'A')
 assert.equal(slot.registryStatus,'registered-reference')
 assert.equal(ray.status,'registered')
 assert.equal(ray.dimension,'resources.brs.resilience')
 assert.equal(hasExternalForm(slot),false)
 assert.deepEqual(slot.pins.map(p=>p.locale),['en','ru','es'])
 assert.equal(buildExplorerEntries({locale:'en',audience:'guest'}).find(e=>e.key==='brs')?.selectable,false)
 const registered=registeredAccountLocalizedIds(rows)
 assert.equal(registered.length,3)
 for(const d of BRS_NATIVE_DEFINITIONS){
  const pin=BRS_NATIVE_PINS[d.instrumentLocale]
  assert.ok(slot.pins.some(p=>p.id===d.id&&p.contentHash===d.contentHash))
  assert.ok(ray.pins.some(p=>p.id===d.id&&p.contentHash===d.contentHash))
  const entries=entriesFor(d.instrumentLocale,registered)
  const entry=entries.find(e=>e.key==='brs')
  assert.equal(entry.definition,d)
  // The route lands in the shared account runner, not only the V14 picker adapter.
  assert.equal(buildExplorerEntries({locale:d.instrumentLocale,audience:'account',localizedAssessmentIds:registered}).find(e=>e.key==='brs').definition,d)
  assert.equal(entry.selectable,true)
  assert.equal(entry.free,true)
  assert.equal(entry.guestEligible,false)
  assert.equal(entry.starterEligible,false)
  assert.equal(entry.explicitOptIn,true)
  assert.match(v13LibraryHref(slot,pin,d.instrumentLocale,entries),new RegExp('^/'+d.instrumentLocale+'/app/tests\\?'))
  assert.equal(await v13JournalEditionAllowed(db(rows),slot,pin),true)
  assert.equal(await v13JournalEditionAllowed(db([]),slot,pin),false)
  assert.equal(await v13JournalEditionAllowed(db(rows.filter(r=>r.id!==pin.id)),slot,pin),false)
  assert.equal(await v13JournalEditionAllowed(db(rows.filter(r=>r.id!==BRS_NATIVE_PINS.en.id)),slot,pin),false)
  for(const patch of [{status:'retired'},{status:null},{content_hash:'wrong'},{definition:{...d,title:'spoofed with unchanged hash'}}]){
   const altered=rows.map(r=>r.id===d.id?{...r,...patch}:r)
   assert.equal(registeredAccountLocalizedIds(altered).includes(d.id),false)
   assert.equal(await v13JournalEditionAllowed(db(altered),slot,pin),false)
  }
  const before=entriesFor(d.instrumentLocale,[]).find(e=>e.key==='brs')
  assert.equal(before?.selectable,false)
 }
})

test('BRS reports remain descriptive and verified native history cannot be forged from external scores',()=>{
 const legacy={...externalDraft('brs',{resilience:'30'},null,'ru','11111111-1111-4111-8111-111111111111','2026-12-08T00:00:00.000Z','UTC'),revision:1}
 const external=readExternal(legacy)
 assert.equal(external.key,'brs')
 assert.equal(displayedExternalValues(external)[0].value,5)
 assert.equal(verifiedHistoryResult(external),false)
 assert.deepEqual(v13OwnedHistory([slot],[external],owner,verifiedHistoryResult),[])
 for(const d of BRS_NATIVE_DEFINITIONS){
  const scored=scoreAssessment(d,answers([5,1,5,1,5,1]))
  const result={...scored,...provenance(d),id:'result-'+d.instrumentLocale,runId:'run-'+d.instrumentLocale,accountId:owner,measurementAt:'2026-12-14T00:00:00.000Z'}
  assert.equal(verifiedHistoryResult(result),true)
  assert.equal(v13OwnedHistory([slot],[result],owner,verifiedHistoryResult).length,1)
  const star=buildPersonalityStar([result],{owner,verify:verifiedHistoryResult,instrumentLocale:d.instrumentLocale}).find(a=>a.key==='brs')
  assert.equal(star.value,100)
  assert.equal(star.populationMean,null)
  const model=interpretationBandModel(scored,scored.dimensions[0],d.instrumentLocale)
  assert.equal(model.verified,true)
  assert.equal(model.basis,'descriptive')
  assert.deepEqual(model.bands,[])
  const explanation=assessmentExplanation({key:'brs',catalog:BRS_NATIVE_CATALOG[0],definition:d,locale:d.instrumentLocale})
  assert.equal(explanation.status,'research')
  assert.equal(explanation.sourceUrl,d.source.url)
  assert.doesNotMatch(explanation.originAndEvidence,/пока недоступна|not yet cleared/)
 }
})

test('BRS SQL artifacts contain the canonical three definitions and reject inactive or spoofed existing rows without overwrites',()=>{
 const expected=buildBrsRegistrationSql()
 for(const file of BRS_REGISTRATION_FILES){
  const sql=readFileSync(new URL('../'+file,import.meta.url),'utf8')
  assert.equal(sql,expected)
  assert.deepEqual(JSON.parse(sql.split('$hh_brs_defs$')[1].trim()),BRS_NATIVE_DEFINITIONS)
  assert.match(sql,/ON CONFLICT \(id\) DO NOTHING/)
  assert.match(sql,/row_data\.status IS DISTINCT FROM 'published'/)
  assert.match(sql,/row_data\.content_hash IS DISTINCT FROM d->>'contentHash'/)
  assert.match(sql,/row_data\.definition IS DISTINCT FROM d/)
  assert.match(sql,/row_data\.questions IS DISTINCT FROM d->'questions'/)
  assert.match(sql,/definition=original/)
  assert.doesNotMatch(sql,/\b(?:UPDATE|DELETE|DROP|TRUNCATE|ALTER TABLE)\b/)
 }
 assert.notEqual(getDefinitionById(BRS_NATIVE_PINS.en.id).id,getAssessmentDefinition('brcs','v1','en').id)
})
