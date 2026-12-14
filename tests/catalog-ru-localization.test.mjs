import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {CATALOG_RU_IDS,CATALOG_RU_DEFINITIONS} from '../data/assessments/catalog-ru-20261210.mjs'
import {GAD_PHQ_SHORT_RU_DEFINITIONS} from '../data/assessments/gad-phq-short-ru-v1.mjs'
import {CESD_FULL_RU_V1,CESD_SHORT_EN_V1,CESD_SHORT_RU_V1} from '../data/assessments/cesd-localized-editions-v1.mjs'
import {getAssessmentDefinition,getDefinitionById} from '../lib/assessments/definitions.js'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {monitoringCatalogItem} from '../data/assessments/catalog.js'
import {resolveCatalogDefinition} from '../lib/assessments/catalog-locale.mjs'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
const numericQuestion=({text,...q})=>q
const dbRow=d=>({id:d.id,definition:d,content_hash:d.contentHash,status:'published'})
test('20 distinct RU source-pinned editions; 260 positions; unchanged English scoring and canonical seed',()=>{
 assert.equal(CATALOG_RU_DEFINITIONS.length,20)
 assert.deepEqual(CATALOG_RU_IDS,[...CATALOG_RU_DEFINITIONS,...GAD_PHQ_SHORT_RU_DEFINITIONS,CESD_FULL_RU_V1,CESD_SHORT_RU_V1].map(definition=>definition.id))
 assert.equal(new Set(CATALOG_RU_IDS).size,26)
 assert.equal(CATALOG_RU_DEFINITIONS.reduce((n,d)=>n+d.questions.length,0),260)
 assert.equal(CATALOG_RU_DEFINITIONS.reduce((n,d)=>n+d.scoring.dimensions.length,0),47)
 const seed=readFileSync(new URL('../supabase/seeds/catalog-ru-20261210.sql',import.meta.url),'utf8').split('$hh_catalog_ru_20261210$')[1]
 assert.deepEqual(JSON.parse(seed),CATALOG_RU_DEFINITIONS)
 for(const ru of CATALOG_RU_DEFINITIONS){
  const en=getAssessmentDefinition(ru.key,ru.version,'en'),{contentHash,...payload}=ru
  assert.equal(getAssessmentDefinition(ru.key,ru.version,'ru'),ru)
  assert.equal(getDefinitionById(ru.id),ru)
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  assert.equal(ru.source.translationSourceDefinitionId,en.id)
  assert.equal(ru.source.translationSourceContentHash,en.contentHash)
  assert.equal(ru.source.translationStatus,'hh-forward-translation-unvalidated')
  assert.deepEqual(ru.questions.map(numericQuestion),en.questions.map(numericQuestion))
  assert.deepEqual(ru.scoring,en.scoring)
  assert.deepEqual(ru.answerScale,en.answerScale)
  assert.equal(ru.responseAnchors.length,en.responseAnchors.length)
  assert.ok(ru.questions.every(q=>/[А-Яа-яЁё]/.test(q.text)))
  for(const mode of ['min','max','mixed']){
   const answers=Object.fromEntries(en.questions.map((q,i)=>[q.id,mode==='min'?1:mode==='max'?5:1+(i%5)]))
   assert.deepEqual(scoreAssessment(ru,answers).dimensions,scoreAssessment(en,answers).dimensions,ru.key+' '+mode)
  }
 }
})

test('Russian CES-D-20 and bilingual CES-D-10 use exact sources and descriptive scoring',()=>{
 const registration=readFileSync(new URL('../docs/assessments/cesd-catalog-registration-20261212.sql',import.meta.url),'utf8')
 const editions=[CESD_FULL_RU_V1,CESD_SHORT_EN_V1,CESD_SHORT_RU_V1]
 assert.deepEqual(JSON.parse(registration.split('$hh_cesd_catalog$')[1]),editions)
 const full=getAssessmentDefinition('ces-d-20','v1','en')
 const short=CESD_SHORT_EN_V1
 assert.equal(short.source.parentDefinitionId,full.id)
 assert.equal(short.source.parentContentHash,full.contentHash)
 assert.deepEqual(short.questions.map(({text})=>text.replaceAll('"','').replace(/[.!]$/,'')),[1,5,6,7,8,10,11,12,14,20].map(i=>full.questions[i-1].text.replace(/[.!]$/,'')))
 assert.deepEqual(short.scoring.dimensions[0].reverseItems,['cesd10.05','cesd10.08'])
 assert.equal(short.scoring.dimensions[0].max,30)
 assert.equal(resolveCatalogDefinition(monitoringCatalogItem(short.key),'ru',{audience:'account',localizedAssessmentIds:[short.id]}),short)
 for(const ru of [CESD_FULL_RU_V1,CESD_SHORT_RU_V1]){
  const en=getAssessmentDefinition(ru.key,ru.version,'en'),item=monitoringCatalogItem(ru.key)
  const {contentHash,...payload}=ru
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  assert.equal(ru.source.translationSourceDefinitionId,en.id)
  assert.equal(ru.source.translationSourceContentHash,en.contentHash)
  assert.equal(ru.source.translationStatus,'hh-forward-translation-unvalidated')
  assert.deepEqual(ru.questions.map(numericQuestion),en.questions.map(numericQuestion))
  assert.deepEqual(ru.scoring,en.scoring)
  assert.deepEqual(ru.answerScale,en.answerScale)
  assert.equal(ru.timeframe,en.timeframe)
  assert.equal(ru.responseAnchors.length,en.responseAnchors.length)
  const exact=registeredAccountLocalizedIds([dbRow(ru),{...dbRow(ru),status:'draft'}])
  assert.deepEqual(exact,[ru.id])
  const ids=ru===CESD_SHORT_RU_V1?registeredAccountLocalizedIds([dbRow(short),dbRow(ru)]):exact
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'account',localizedAssessmentIds:exact}),ru===CESD_SHORT_RU_V1?null:ru)
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'account',localizedAssessmentIds:ids}),ru)
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'account'}),ru===CESD_SHORT_RU_V1?null:en)
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'guest',localizedAssessmentIds:ids}),ru===CESD_SHORT_RU_V1?null:en)
  const entry=buildExplorerEntries({locale:'ru',audience:'account',localizedAssessmentIds:ids}).find(x=>x.key===ru.key)
  assert.equal(entry.definition.id,ru.id)
  assert.equal(entry.guestEligible,false)
  assert.equal(entry.selectable,true)
  for(const value of [ru.answerScale.min,ru.answerScale.max]){
   const answers=Object.fromEntries(ru.questions.map(q=>[q.id,value]))
   const result=scoreAssessment(ru,answers)
   assert.deepEqual(result.dimensions,scoreAssessment(en,answers).dimensions)
   for(const locale of ['en','ru']){
    const report=buildAssessmentResultReport(result,locale)
    assert.equal(report.sections.length,ru.scoring.dimensions.length)
    assert.ok(report.sections.every(section=>section.bandBasis==='descriptive'))
   }
  }
 }
})
test('prefer exact registered RU in account catalog; no guest promotion or false validation',()=>{
 const d=CATALOG_RU_DEFINITIONS[0],item=monitoringCatalogItem(d.key),en=getAssessmentDefinition(d.key,d.version,'en')
 assert.equal(registeredAccountLocalizedIds([dbRow(d)])[0],d.id)
 assert.deepEqual(registeredAccountLocalizedIds([{...dbRow(d),status:'retired'},{...dbRow(d),content_hash:'bad'},{...dbRow(d),definition:{...d,title:'tampered'}}]),[])
 assert.equal(resolveCatalogDefinition(item,'ru',{audience:'account',localizedAssessmentIds:[d.id]}),d)
 assert.equal(resolveCatalogDefinition(item,'en',{audience:'account',localizedAssessmentIds:[d.id]}),en)
 assert.equal(resolveCatalogDefinition(item,'ru',{audience:'account'}),en)
 assert.equal(resolveCatalogDefinition(item,'ru',{audience:'guest',localizedAssessmentIds:[d.id]}),en)
 const entry=buildExplorerEntries({locale:'ru',audience:'account',localizedAssessmentIds:[d.id]}).find(e=>e.key===d.key)
 assert.equal(entry.definition.id,d.id)
 assert.equal(entry.validity.respondentLocale,'ru')
 assert.equal(entry.validity.grade,null)
 assert.equal(entry.guestEligible,false)
 assert.equal(entry.bilingual,true)
})

test('Russian GAD and PHQ short forms preserve scoring and account-only exact registration',()=>{
 const registration=readFileSync(new URL('../docs/assessments/gad-phq-short-ru-registration-20261212.sql',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(registration.split('$hh_gad_phq_short_ru$')[1]),GAD_PHQ_SHORT_RU_DEFINITIONS)
 assert.deepEqual(GAD_PHQ_SHORT_RU_DEFINITIONS.map(d=>[d.key,d.questions.length]),[
  ['gad-2',2],['phq-2',2],['phq-4',4],['phq-8',8],
 ])
 const gad=getAssessmentDefinition('gad-7','v1','ru')
 const phq=getAssessmentDefinition('phq-9','v1','ru')
 assert.equal(phq.questions.at(-1).safety.type,'self_harm')
 for(const ru of GAD_PHQ_SHORT_RU_DEFINITIONS){
  const en=getAssessmentDefinition(ru.key,'v1','en'), item=monitoringCatalogItem(ru.key)
  const {contentHash,...payload}=ru
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  assert.equal(ru.source.translationSourceDefinitionId,en.id)
  assert.equal(ru.source.translationSourceContentHash,en.contentHash)
  assert.equal(ru.source.translationStatus,'hh-forward-translation-unvalidated')
  assert.deepEqual(ru.source.russianWordingSources.map(source=>source.contentHash),
   (ru.key==='gad-2'?[gad]:ru.key==='phq-4'?[phq,gad]:[phq]).map(source=>source.contentHash))
  assert.equal(ru.timeframe,'past-2-weeks')
  assert.deepEqual(ru.questions.map(numericQuestion),en.questions.map(numericQuestion))
  assert.ok(ru.questions.every(q=>!q.safety))
  assert.deepEqual(ru.scoring,en.scoring)
  assert.deepEqual(ru.answerScale,{min:0,max:3})
  assert.deepEqual(ru.responseAnchors,gad.responseAnchors)
  assert.equal(item.access,'account')
  assert.deepEqual(registeredAccountLocalizedIds([dbRow(ru),{...dbRow(ru),status:'draft'}]),[ru.id])
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'account'}),en)
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'account',localizedAssessmentIds:[ru.id]}),ru)
  assert.equal(resolveCatalogDefinition(item,'ru',{audience:'guest',localizedAssessmentIds:[ru.id]}),en)
  for(const value of [0,1,2,3]){
   const answers=Object.fromEntries(ru.questions.map((q,i)=>[q.id,(value+i)%4]))
   const result=scoreAssessment(ru,answers)
   assert.deepEqual(result.dimensions,scoreAssessment(en,answers).dimensions)
   for(const locale of ['en','ru']){
    const report=buildAssessmentResultReport(result,locale)
    assert.equal(report.sections.length,ru.scoring.dimensions.length)
    assert.ok(report.sections.every(section=>section.bandBasis==='descriptive'))
    assert.ok(report.sections.every(section=>section.limitations.some(note=>locale==='ru'
     ? /валидация этой версии не подтверждена/.test(note) : /without established independent psychometric validation/.test(note))))
   }
  }
 }
})
