import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {TIPI_10_RU_V1 as ru} from '../data/assessments/tipi-10-ru-v1.mjs'
import {monitoringCatalogItem} from '../data/assessments/catalog.js'
import {getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {resolveCatalogDefinition} from '../lib/assessments/catalog-locale.mjs'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {createGuestRepository} from '../lib/app/guest-repository.js'
import {compatibilityKey} from '../lib/profile/history.js'
const en=getAssessmentDefinition('tipi-10','v1','en')
const card=monitoringCatalogItem('tipi-10')
const row={id:ru.id,content_hash:ru.contentHash,definition:ru,status:'published'}
const answers=(n,m)=>Object.fromEntries(ru.questions.map((q,i)=>[q.id,i%2?m:n]))
test('TIPI Russian editorial edition preserves exact five score pairs and descriptive reports',()=>{
 const {contentHash,...body}=ru
 assert.equal('sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'),contentHash)
 assert.equal(getAssessmentDefinition(ru.key,ru.version,'ru'),ru)
 assert.equal(en.id,ru.source.translationSourceDefinitionId)
 assert.equal(en.contentHash,ru.source.translationSourceContentHash)
 assert.equal(ru.questions.length,10)
 assert.deepEqual(ru.scoring,en.scoring)
 assert.deepEqual(ru.responseAnchors.length,7)
 for(const [n,m,expected] of [[1,7,1],[7,1,7],[4,4,4],[4,5,3.5]]){
  const result=scoreAssessment(ru,answers(n,m))
  assert.deepEqual(result.dimensions.map(x=>x.value),Array(5).fill(expected))
  const report=buildAssessmentResultReport(result,'ru')
  assert.deepEqual(report.sections.map(x=>x.value),Array(5).fill(expected))
 }
 const incomplete=answers(4,4);delete incomplete[ru.questions[3].id]
 assert.throws(()=>scoreAssessment(ru,incomplete),/REQUIRED_ANSWER/)
 for(const invalid of [0,8,3.5,'4'])assert.throws(()=>scoreAssessment(ru,{...incomplete,[ru.questions[3].id]:invalid}),/INVALID_ANSWER/)
 const accountId=randomUUID();const v=d=>({...scoreAssessment(d,answers(4,4)),id:randomUUID(),accountId,measurementAt:"2026-12-15T15:00:00Z"})
 assert.notEqual(compatibilityKey(v(ru)),compatibilityKey(v(en)))
})
test('only a registered exact RU version becomes selectable, without changing EN or guest behavior',async()=>{
 const ids=registeredAccountLocalizedIds([row])
 assert.deepEqual(ids,[ru.id])
 for(const bad of [{status:'retired'},{content_hash:'wrong'},{definition:{}}])assert.deepEqual(registeredAccountLocalizedIds([{...row,...bad}]),[])
 assert.equal(resolveCatalogDefinition(card,'ru',{audience:'account',localizedAssessmentIds:ids}),ru)
 assert.equal(resolveCatalogDefinition(card,'ru',{audience:'account',localizedAssessmentIds:[]}),en)
 assert.equal(resolveCatalogDefinition(card,'en',{audience:'account',localizedAssessmentIds:ids}),en)
 assert.equal(resolveCatalogDefinition(card,'ru',{audience:'guest',localizedAssessmentIds:ids}),en)
 await assert.rejects(createGuestRepository({}).startRun(null,{definitionKey:ru.key,definitionVersion:ru.version,instrumentLocale:'ru',operationId:randomUUID()}),/GUEST_TEST_UNAVAILABLE/)
})
