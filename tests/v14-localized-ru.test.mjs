import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {V14_LOCALIZED_RU_DEFINITIONS as defs} from '../data/assessments/v14-localized-ru-v1.js'
import {CBI_WORK_CLIENT_RU_DEFINITIONS as cbi} from '../data/assessments/cbi-work-client-ru-v1.mjs'
import {V14_LOCALIZED_RU_PINS as pins} from '../data/assessments/v14-localized-pins.mjs'
import {V14_REUSED_RU_EDITIONS} from '../data/assessments/v14-reused-russian-editions.mjs'
import {getDefinitionById,getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {V14_COURSE_SLOTS as slots} from '../lib/app/personality-v14-course.mjs'
import {v14LocalizedEntries,v14RussianEntries} from '../lib/app/personality-v14-localized-entry.mjs'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
test('24 separate RU editions preserve the source order, anchors, exact scoring, provenance and safety',()=>{
 assert.equal(defs.length,24)
 assert.equal(new Set(defs.map(d=>d.id)).size,24)
 const entries=v14RussianEntries(buildExplorerEntries({locale:'en',audience:'account'}),buildExplorerEntries({locale:'ru',audience:'account'}),defs.map(d=>d.id))
 for(const d of defs){
  const {contentHash,...payload}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  const original=getDefinitionById(d.source.translationSourceDefinitionId)
  assert.equal(original.contentHash,d.source.translationSourceContentHash)
  assert.equal(getAssessmentDefinition(d.key,'v1','ru'),d)
  assert.deepEqual(d.questions.map(q=>({...q,text:''})),original.questions.map(q=>({...q,text:''})))
  assert.deepEqual(d.scoring,original.scoring);assert.deepEqual(d.factors,original.factors)
  assert.equal(d.responseAnchors.length,original.responseAnchors.length)
  for(const v of [d.answerScale.min,d.answerScale.max]){
   const answers=Object.fromEntries(d.questions.map(q=>[q.id,q.min??v]))
   const result=scoreAssessment(d,answers)
   assert.deepEqual(result.dimensions,scoreAssessment(original,answers).dimensions)
   for(const dimension of result.dimensions){
    const model=interpretationBandModel(result,dimension,'ru')
    assert.equal(model.verified,true,d.key)
    assert.equal(model.basis,'descriptive',d.key)
    assert.deepEqual(model.bands,[])
    assert.ok(model.limitations.some(n=>n.includes('валидация')))
    assert.equal(interpretationBandModel({...result,contentHash:'invalid'},dimension,'ru').verified,false)
   }
  }
  const slot=slots.find(s=>s.definitionKey===d.key)
  assert.ok(slot.pins.some(p=>p.id===d.id))
  const entry=entries.find(e=>e.key===d.key)
  assert.equal(entry.definition.id,d.id)
  assert.equal(entry.guestEligible,false)
  assert.ok(v13LibraryHref(slot,pins[d.key],'ru',entries)?.startsWith('/ru/app/tests?'),d.key)
 }
 const phq=defs.find(d=>d.key==='phq-9')
 assert.deepEqual(phq.questions[8].safety,getDefinitionById(phq.source.translationSourceDefinitionId).questions[8].safety)
 const sql=readFileSync(new URL('../supabase/seeds/v14-localized-ru-20261208.sql',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(sql.split('$hh_v14_ru$')[1].trim()),defs)
})

test('V14 offers five existing Russian editions only after exact registration and only inside Self Discovery',()=>{
 const en=buildExplorerEntries({locale:'en',audience:'account'})
 const ru=buildExplorerEntries({locale:'ru',audience:'account'})
 const editions=Object.values(V14_REUSED_RU_EDITIONS)
 const rows=editions.map(({pin})=>({id:pin.id,content_hash:pin.contentHash,status:'published',definition:getDefinitionById(pin.id)}))
 const ids=registeredAccountLocalizedIds(rows)
 assert.deepEqual(editions.map(e=>e.key),['brcs','cbi-personal','cdc-healthy-days-symptoms','gse-10','cdc-hrqol-4'])
 assert.equal(ids.length,5)
 assert.deepEqual(registeredAccountLocalizedIds(rows.map(row=>({...row,status:'retired'}))),[])
 assert.deepEqual(registeredAccountLocalizedIds(rows.map(row=>({...row,definition:{...row.definition,title:'Changed'}}))),[])
 const entries=v14LocalizedEntries(en,ru,'ru',ids,{selfDiscovery:true})
 const missing=v14LocalizedEntries(en,ru,'ru',[],{selfDiscovery:true})
 const generic=v14RussianEntries(en,ru,ids)
 const catalog=buildExplorerEntries({locale:'ru',audience:'account',localizedAssessmentIds:ids})
 for(const {key,pin,sourcePin} of editions){
  const slot=slots.find(s=>s.definitionKey===key)
  const definition=getDefinitionById(pin.id),original=getDefinitionById(sourcePin.id)
  assert.ok(slot.pins.includes(pin))
  assert.equal(definition.source.translationSourceContentHash,original.contentHash)
  assert.deepEqual(definition.questions.map(q=>q.id),original.questions.map(q=>q.id))
  assert.deepEqual(definition.scoring,original.scoring)
  const exact=entries.find(e=>e.key===key)
  assert.equal(exact.definition.id,pin.id)
  assert.equal(exact.guestEligible,false)
  assert.equal(exact.starterEligible,false)
  assert.match(v13LibraryHref(slot,pin,'ru',entries),/\/ru\/app\/daybook\/self-discovery\?version=13&lesson=\d+&phase=practice/)
  assert.equal(v13LibraryHref(slot,pin,'ru',missing),null)
  assert.equal(v13LibraryHref(slot,pin,'ru',generic),null)
  assert.equal(v13LibraryHref(slot,pin,'ru',catalog),null)
 }
 const personal=slots.find(s=>s.definitionKey==='cbi-personal')
 assert.equal(personal.lesson,2)
 assert.equal(personal.tier,'B')
 assert.match(v13LibraryHref(personal,V14_REUSED_RU_EDITIONS['cbi-personal'].pin,'ru',entries),/lesson=2&phase=practice$/)
})

test('the two Russian CBI subscales stay separate in the optional lesson 15 practice',()=>{
 const sql=readFileSync(new URL('../docs/assessments/cbi-work-client-ru-registration-20261212.sql',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(sql.split('$hh_cbi_ru$')[1]),cbi)
 assert.deepEqual(cbi.map(d=>[d.key,d.questions.length]),[['cbi-work',7],['cbi-client',6]])
 const en=buildExplorerEntries({locale:'en',audience:'account'})
 const ru=buildExplorerEntries({locale:'ru',audience:'account'})
 const rows=cbi.map(definition=>({id:definition.id,content_hash:definition.contentHash,status:'published',definition}))
 const ids=registeredAccountLocalizedIds(rows)
 const entries=v14LocalizedEntries(en,ru,'ru',ids,{selfDiscovery:true})
 const missing=v14LocalizedEntries(en,ru,'ru',[],{selfDiscovery:true})
 assert.equal(ids.length,2)
 assert.deepEqual(registeredAccountLocalizedIds(rows.map(row=>({...row,status:'draft'}))),[])
 for(const d of cbi){
  const {contentHash,...payload}=d
  const source=getAssessmentDefinition(d.key,d.version,'en')
  const slot=slots.find(s=>s.definitionKey===d.key)
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  assert.equal(d.source.translationSourceDefinitionId,source.id)
  assert.equal(d.source.translationSourceContentHash,source.contentHash)
  assert.equal(d.source.translationStatus,'hh-forward-translation-unvalidated')
  assert.deepEqual(d.questions.map(q=>q.id),source.questions.map(q=>q.id))
  assert.deepEqual(d.questions.map(q=>q.responseAnchors?.length??0),d.key==='cbi-work'?[5,5,5,0,0,0,0]:[5,5,5,5,0,0])
  assert.deepEqual(d.scoring,source.scoring)
  assert.equal(slot.lesson,15)
  assert.equal(slot.tier,'B')
  assert.equal(entries.find(entry=>entry.key===d.key).guestEligible,false)
  const href=new URL(v13LibraryHref(slot,pins[d.key],'ru',entries),'https://example.invalid')
  assert.equal(href.searchParams.get('test'),d.key)
  assert.equal(href.searchParams.get('from'),'self-discovery')
  assert.equal(href.searchParams.get('discoveryLocale'),'ru')
  assert.equal(v13LibraryHref(slot,pins[d.key],'ru',missing),null)
  const answers=Object.fromEntries(d.questions.map(q=>[q.id,0]))
  const result=scoreAssessment(d,answers)
  assert.equal(result.dimensions[0].value,d.key==='cbi-work'?14.29:0)
  assert.deepEqual(result.dimensions,scoreAssessment(source,answers).dimensions)
  for(const language of ['en','ru']){
   const model=interpretationBandModel(result,result.dimensions[0],language)
   assert.equal(model.basis,'descriptive')
   assert.equal(model.verified,true)
  }
 }
})
