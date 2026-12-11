import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {CATALOG_RU_IDS,CATALOG_RU_DEFINITIONS} from '../data/assessments/catalog-ru-20261210.mjs'
import {getAssessmentDefinition,getDefinitionById} from '../lib/assessments/definitions.js'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {monitoringCatalogItem} from '../data/assessments/catalog.js'
import {resolveCatalogDefinition} from '../lib/assessments/catalog-locale.mjs'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
const numericQuestion=({text,...q})=>q
const dbRow=d=>({id:d.id,definition:d,content_hash:d.contentHash,status:'published'})
test('20 distinct RU source-pinned editions; 260 positions; unchanged English scoring and canonical seed',()=>{
 assert.equal(CATALOG_RU_IDS.length,20)
 assert.equal(new Set(CATALOG_RU_IDS).size,20)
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
