import test from 'node:test'
import assert from 'node:assert/strict'
import {combineInterpretationApprovals,RUNTIME_APPROVED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-runtime-approvals.js'
import {APPROVED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-approved-digests.js'
import {LEADERSHIP_INTERPRETATION_DIGESTS,SCOPED_INTERPRETATION_DIGESTS} from '../lib/assessments/interpretation-approved-digests-extension.js'
test('SD V16 runtime approval extends without replacing any sealed historical receipt',()=>{
 assert.equal(Object.keys(SCOPED_INTERPRETATION_DIGESTS).length,118)
 assert.equal(Object.keys(APPROVED_INTERPRETATION_DIGESTS).length,1380)
 assert.equal(Object.keys(LEADERSHIP_INTERPRETATION_DIGESTS).length,2)
 assert.equal(Object.keys(RUNTIME_APPROVED_INTERPRETATION_DIGESTS).length,1500)
 for(const [k,d] of Object.entries(LEADERSHIP_INTERPRETATION_DIGESTS))assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[k],d)
 for(const [k,d] of Object.entries(APPROVED_INTERPRETATION_DIGESTS))assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[k],d)
 for(const [k,d] of Object.entries(SCOPED_INTERPRETATION_DIGESTS))assert.equal(RUNTIME_APPROVED_INTERPRETATION_DIGESTS[k],d)
 const [key,digest]=Object.entries(SCOPED_INTERPRETATION_DIGESTS)[0]
 assert.throws(()=>combineInterpretationApprovals({[key]:digest},{[key]:digest}),/COLLISION/)
 assert.throws(()=>combineInterpretationApprovals({}, {[key]:'bad'}),/INVALID/)
 assert.throws(()=>combineInterpretationApprovals({}, {'[]':digest}),/INVALID/)
})
