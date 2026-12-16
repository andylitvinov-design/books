import test from 'node:test'
import assert from 'node:assert/strict'
import {combineInterpretationApprovals,RUNTIME_APPROVED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-runtime-approvals.js'
import {APPROVED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-approved-digests.js'
import {COURSE_COMPLETION_INTERPRETATION_DIGESTS,CATALOG_RU_INTERPRETATION_DIGESTS,CBI_RU_INTERPRETATION_DIGESTS,CESD_CATALOG_INTERPRETATION_DIGESTS,CFPB_RU_INTERPRETATION_DIGESTS,GAD_PHQ_SHORT_RU_INTERPRETATION_DIGESTS,LEADERSHIP_INTERPRETATION_DIGESTS,SCOPED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-approved-digests-extension.js'
import {NATIVE_COURSE_COMPLETION_DEFINITIONS} from '../data/assessments/native-course-completion-v1.mjs'
import {BRS_NATIVE_DEFINITIONS} from '../data/assessments/brs-native-v1.mjs'
import {SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS} from '../data/assessments/self-discovery-ru-completion-v1.mjs'
import {CATALOG_RU_DEFINITIONS} from '../data/assessments/catalog-ru-20261210.mjs'
import {CFPB_FINANCIAL_WELLBEING_RU} from '../data/assessments/cfpb-financial-wellbeing-ru-v1.mjs'
import {GAD_PHQ_SHORT_RU_DEFINITIONS} from '../data/assessments/gad-phq-short-ru-v1.mjs'
import {CBI_WORK_CLIENT_RU_DEFINITIONS} from '../data/assessments/cbi-work-client-ru-v1.mjs'
import {CESD_FULL_RU_V1,CESD_SHORT_EN_V1,CESD_SHORT_RU_V1} from '../data/assessments/cesd-localized-editions-v1.mjs'
import {interpretationRecordApprovalKey} from '../lib/assessments/interpretation-record-integrity.js'
test('SD V16 runtime approval extends without replacing any sealed historical receipt',()=>{
 assert.equal(Object.keys(SCOPED_INTERPRETATION_DIGESTS).length,118)
 assert.equal(Object.keys(APPROVED_INTERPRETATION_DIGESTS).length,1380)
 assert.equal(Object.keys(LEADERSHIP_INTERPRETATION_DIGESTS).length,2)
 assert.equal(Object.keys(RUNTIME_APPROVED_INTERPRETATION_DIGESTS).length,1608)
 for(const [k,d] of Object.entries(LEADERSHIP_INTERPRETATION_DIGESTS))assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[k],d)
 for(const [k,d] of Object.entries(APPROVED_INTERPRETATION_DIGESTS))assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[k],d)
 for(const [k,d] of Object.entries(SCOPED_INTERPRETATION_DIGESTS))assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[k],d)
 const [key,digest]=Object.entries(SCOPED_INTERPRETATION_DIGESTS)[0]
 assert.throws(()=>combineInterpretationApprovals({[key]:digest},{[key]:digest}),/COLLISION/)
 assert.throws(()=>combineInterpretationApprovals({}, {[key]:'bad'}),/INVALID/)
 assert.throws(()=>combineInterpretationApprovals({}, {'[]':digest}),/INVALID/)
})

test('the course completion adds exactly 25 source editions times two report languages and preserves all 1558 prior approvals',()=>{
 assert.deepEqual([NATIVE_COURSE_COMPLETION_DEFINITIONS.length,BRS_NATIVE_DEFINITIONS.length,SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS.length],[18,3,4])
 const definitions=[...NATIVE_COURSE_COMPLETION_DEFINITIONS,...BRS_NATIVE_DEFINITIONS,...SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS]
 assert.equal(new Set(definitions.map(d=>d.id)).size,25)
 const expected=definitions.flatMap(definition=>['en','ru'].map(reportLocale=>interpretationRecordApprovalKey({
  definitionId:definition.id,contentHash:definition.contentHash,interpretationVersion:'2026-10-17.v3',reportLocale,
 })))
 assert.equal(expected.length,50)
 assert.equal(Object.keys(COURSE_COMPLETION_INTERPRETATION_DIGESTS).length,50)
 assert.deepEqual(Object.keys(COURSE_COMPLETION_INTERPRETATION_DIGESTS).sort(),expected.sort())
 const olderMaps=[APPROVED_INTERPRETATION_DIGESTS,SCOPED_INTERPRETATION_DIGESTS,LEADERSHIP_INTERPRETATION_DIGESTS,
  CATALOG_RU_INTERPRETATION_DIGESTS,CFPB_RU_INTERPRETATION_DIGESTS,GAD_PHQ_SHORT_RU_INTERPRETATION_DIGESTS,
  CBI_RU_INTERPRETATION_DIGESTS,CESD_CATALOG_INTERPRETATION_DIGESTS]
 const olderEntries=olderMaps.flatMap(map=>Object.entries(map))
 assert.equal(olderEntries.length,1558)
 assert.equal(new Set(olderEntries.map(([key])=>key)).size,1558)
 for(const [key,digest] of olderEntries){
  assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[key],digest)
  assert.equal(Object.hasOwn(COURSE_COMPLETION_INTERPRETATION_DIGESTS,key),false)
 }
 for(const key of expected){
  assert.match(COURSE_COMPLETION_INTERPRETATION_DIGESTS[key],/^sha256:[a-f0-9]{64}$/)
  assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[key],COURSE_COMPLETION_INTERPRETATION_DIGESTS[key])
 }
 assert.deepEqual(Object.keys(RUNTIME_APPROVED_INTERPRETATION_DIGESTS).sort(),[...olderEntries.map(([key])=>key),...expected].sort())
})

test('the Russian CFPB short form has one approved report for each language',()=>{
 const definition=CFPB_FINANCIAL_WELLBEING_RU
 const expected=['en','ru'].map(reportLocale=>interpretationRecordApprovalKey({
  definitionId:definition.id,contentHash:definition.contentHash,interpretationVersion:'2026-10-17.v3',reportLocale,
 }))
 assert.deepEqual(Object.keys(CFPB_RU_INTERPRETATION_DIGESTS).sort(),expected.sort())
 for(const key of expected)assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[key],CFPB_RU_INTERPRETATION_DIGESTS[key])
})

test('each of the four Russian GAD and PHQ short forms has both exact report approvals',()=>{
 const expected=GAD_PHQ_SHORT_RU_DEFINITIONS.flatMap(definition=>['en','ru'].map(reportLocale=>interpretationRecordApprovalKey({
  definitionId:definition.id,contentHash:definition.contentHash,interpretationVersion:'2026-10-17.v3',reportLocale,
 })))
 assert.equal(expected.length,8)
 assert.deepEqual(Object.keys(GAD_PHQ_SHORT_RU_INTERPRETATION_DIGESTS).sort(),expected.sort())
 for(const key of expected)assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[key],GAD_PHQ_SHORT_RU_INTERPRETATION_DIGESTS[key])
})

test('Russian CBI Work and Client each have their own two exact reports',()=>{
 const expected=CBI_WORK_CLIENT_RU_DEFINITIONS.flatMap(definition=>['en','ru'].map(reportLocale=>interpretationRecordApprovalKey({
  definitionId:definition.id,contentHash:definition.contentHash,interpretationVersion:'2026-10-17.v3',reportLocale,
 })))
 assert.equal(expected.length,4)
 assert.deepEqual(Object.keys(CBI_RU_INTERPRETATION_DIGESTS).sort(),expected.sort())
 for(const key of expected)assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[key],CBI_RU_INTERPRETATION_DIGESTS[key])
})

test('published RU IPIP catalog definitions have two exact report approvals',()=>{
 const entries=CATALOG_RU_DEFINITIONS.filter(d=>d.key!=='ipip-via-r-leadership-4')
 assert.equal(entries.length,19)
 const expected=entries.flatMap(d=>['en','ru'].map(reportLocale=>interpretationRecordApprovalKey({
  definitionId:d.id,contentHash:d.contentHash,interpretationVersion:'2026-10-17.v3',reportLocale
 })))
 assert.deepEqual(Object.keys(CATALOG_RU_INTERPRETATION_DIGESTS).sort(),expected.sort())
 for(const key of expected)assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[key],CATALOG_RU_INTERPRETATION_DIGESTS[key])
})

test('all three CES-D editions have both exact report approvals',()=>{
 const expected=[CESD_FULL_RU_V1,CESD_SHORT_EN_V1,CESD_SHORT_RU_V1].flatMap(definition=>['en','ru'].map(reportLocale=>interpretationRecordApprovalKey({
  definitionId:definition.id,contentHash:definition.contentHash,interpretationVersion:'2026-10-17.v3',reportLocale,
 })))
 assert.deepEqual(Object.keys(CESD_CATALOG_INTERPRETATION_DIGESTS).sort(),expected.sort())
 for(const key of expected)assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[key],CESD_CATALOG_INTERPRETATION_DIGESTS[key])
})
