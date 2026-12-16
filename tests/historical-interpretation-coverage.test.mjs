import {ONS4_EN_V2} from '../data/assessments/professional-additions-2026.js'
import {TIPI_10_RU_V1} from '../data/assessments/tipi-10-ru-v1.mjs'
import {K10_NSW_DEFINITIONS} from '../data/assessments/k10-nsw-four-weeks-v1.mjs'
import {CATALOG_RU_IDS} from '../data/assessments/catalog-ru-20261210.mjs'
import {V16_RU_CANONICAL_IDS} from '../data/assessments/v16-russian-canonical-definitions.mjs'
import {V14_LOCALIZED_IDS} from '../data/assessments/v14-localized-pins.mjs'
import {NATIVE_COURSE_COMPLETION_DEFINITIONS} from '../data/assessments/native-course-completion-v1.mjs'
import {BRS_NATIVE_DEFINITIONS} from '../data/assessments/brs-native-v1.mjs'
import {SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS} from '../data/assessments/self-discovery-ru-completion-v1.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ASSESSMENT_DEFINITIONS } from '../lib/assessments/definitions.js'
import { APPROVED_INTERPRETATION_DIGESTS } from '../lib/assessments/interpretation-approved-digests.js'
import { interpretationRecordApprovalKey } from '../lib/assessments/interpretation-record-integrity.js'
import { historicalInterpretationCoverage } from './helpers/historical-interpretation-coverage.mjs'

const releases=['2026-10-17.v1','2026-10-17.v2','2026-10-17.v3']
const digestRows = version => Object.fromEntries(Object.entries(APPROVED_INTERPRETATION_DIGESTS)
  .filter(([key])=>JSON.parse(key)[2]===version))

test('every immutable prior interpretation release keeps exactly 230 approved original sources',()=>{
 for(const version of releases){
  const approvedDigests=digestRows(version)
  const result=historicalInterpretationCoverage(ASSESSMENT_DEFINITIONS,approvedDigests,version)
  assert.equal(result.approvedRowCount,460,version)
  assert.equal(result.historical.length,230,version)
  assert.equal(result.newer.length,ASSESSMENT_DEFINITIONS.length-230,version)
  assert.equal(new Set(result.historical.map(x=>x.id)).size,230)
  assert.ok(result.newer.every(row=>!result.historical.some(saved=>saved.id===row.id)))
 }
})

test('newly registered source questionnaires cannot borrow older C3 receipt rows',()=>{
 const result=historicalInterpretationCoverage(ASSESSMENT_DEFINITIONS,digestRows('2026-10-17.v3'),'2026-10-17.v3')
 assert.equal(result.newer.filter(row=>V14_LOCALIZED_IDS.includes(row.id)).length,V14_LOCALIZED_IDS.length)
 assert.equal(result.newer.filter(row=>V16_RU_CANONICAL_IDS.includes(row.id)).length,21)
 assert.equal(result.newer.filter(row=>CATALOG_RU_IDS.includes(row.id)).length,26)
 const brsIds=BRS_NATIVE_DEFINITIONS.map(d=>d.id)
 assert.equal(result.newer.filter(row=>brsIds.includes(row.id)).length,3)
 const nativeIds=NATIVE_COURSE_COMPLETION_DEFINITIONS.map(d=>d.id)
 assert.equal(nativeIds.length,18)
 assert.equal(result.newer.filter(row=>nativeIds.includes(row.id)).length,18)
 const nextIds=new Set([TIPI_10_RU_V1,...K10_NSW_DEFINITIONS].map(d=>d.id))
 assert.deepEqual(result.newer.filter(row=>nextIds.has(row.id)).map(row=>row.key).sort(),['k10-nsw-4w','k10-nsw-4w','tipi-10'])
 assert.equal(result.newer.find(row=>row.id===ONS4_EN_V2.id),ONS4_EN_V2)
 for(const version of releases){
  for(const reportLocale of ['en','ru']){
   const key=interpretationRecordApprovalKey({definitionId:ONS4_EN_V2.id,contentHash:ONS4_EN_V2.contentHash,interpretationVersion:version,reportLocale})
   assert.equal(Object.hasOwn(digestRows(version),key),false)
  }
 }
 assert.deepEqual(result.newer.filter(row=>row.id!==ONS4_EN_V2.id&&!nextIds.has(row.id)&&!nativeIds.includes(row.id)&&!brsIds.includes(row.id)&&!V14_LOCALIZED_IDS.includes(row.id)&&!V16_RU_CANONICAL_IDS.includes(row.id)&&!CATALOG_RU_IDS.includes(row.id)).map(row=>row.key).sort(),[
   'brief-maia-2',
   'ces-d-10',
   'gse-10',
   'ipip-aspect-assertiveness-10',
   'ipip-ipc-32',
   'ipip-emotion-decision-making-9',
   'ipip-empathic-concern-10',
   'ipip-neo120-a1-trust-4',
   'ipip-neo120-c3-dutifulness-4',
   'ipip-neo120-c4-achievement-striving-4',
   'ipip-neo120-c5-self-discipline-4',
   'ipip-neo120-c6-cautiousness-4',
   'ipip-neo120-e3-assertiveness-4',
   'ipip-responsive-distress-10',
   'ipip-responsive-joy-10',
   'ons-personal-wellbeing-4',
 ].sort())
})

test('all 25 course completion editions stay newer than each sealed release and cannot inherit an older source receipt',()=>{
 assert.deepEqual([NATIVE_COURSE_COMPLETION_DEFINITIONS.length,BRS_NATIVE_DEFINITIONS.length,SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS.length],[18,3,4])
 const definitions=[...NATIVE_COURSE_COMPLETION_DEFINITIONS,...BRS_NATIVE_DEFINITIONS,...SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS]
 assert.equal(new Set(definitions.map(d=>d.id)).size,25)
 for(const version of releases){
  const approvedDigests=digestRows(version)
  const result=historicalInterpretationCoverage(ASSESSMENT_DEFINITIONS,approvedDigests,version)
  for(const definition of definitions){
   assert.equal(result.newer.find(d=>d.id===definition.id),definition)
   assert.equal(result.historical.some(d=>d.id===definition.id),false)
   for(const reportLocale of ['en','ru']){
    const key=interpretationRecordApprovalKey({definitionId:definition.id,contentHash:definition.contentHash,interpretationVersion:version,reportLocale})
    assert.equal(Object.hasOwn(approvedDigests,key),false,definition.key+'/'+definition.instrumentLocale+'/'+version+'/'+reportLocale)
   }
  }
 }
})

test('missing paired approved locale or an unidentified digest fails closed',()=>{
 const definition={id:'source-v1',contentHash:'sha256:source'}
 const version='2026-10-17.v3'
 const en=interpretationRecordApprovalKey({definitionId:definition.id,contentHash:definition.contentHash,interpretationVersion:version,reportLocale:'en'})
 const ru=interpretationRecordApprovalKey({definitionId:definition.id,contentHash:definition.contentHash,interpretationVersion:version,reportLocale:'ru'})
 assert.throws(()=>historicalInterpretationCoverage([definition],{[en]:'digest'},version),/INCOMPLETE_APPROVED_LOCALE_PAIR/)
 assert.deepEqual(historicalInterpretationCoverage([definition],{[en]:'digest',[ru]:'digest'},version).newer,[])
 const unknown=interpretationRecordApprovalKey({definitionId:'different',contentHash:'sha256:unmatched',interpretationVersion:version,reportLocale:'en'})
 assert.throws(()=>historicalInterpretationCoverage([definition],{[en]:'digest',[ru]:'digest',[unknown]:'digest'},version),/APPROVED_DIGEST_MISSING_SOURCE/)
})
