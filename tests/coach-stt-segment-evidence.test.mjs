import test from 'node:test'
import assert from 'node:assert/strict'
import {coachWhisperReviewQuality} from '../lib/coaching/coach-stt-model.mjs'
import {expressWhisperText} from '../lib/coaching/express-stt-review-server.mjs'
const segment=text=>({text,avg_logprob:-.3,no_speech_prob:.05,compression_ratio:1.2})
const result=(text,parts,language='ru')=>({text,language,segments:parts.map(segment)})
test('whole text cannot borrow segment confidence from a different negation',()=>{
 const mismatch=result('Семь',['Не семь'])
 assert.equal(coachWhisperReviewQuality(mismatch),false)
 assert.equal(expressWhisperText(mismatch,'ru'),'')
})
test('whole text cannot borrow segment confidence from a different number',()=>{
 const mismatch=result('Десять',['Ноль'])
 assert.equal(coachWhisperReviewQuality(mismatch),false)
 assert.equal(expressWhisperText(mismatch,'ru'),'')
})
test('unrelated inserted or omitted content is not corroborated',()=>{
 for(const r of [result('I consent',['I do not consent'],'en'),result('Yes',['Yes','but stop'],'en'),result('Yes continue',['Yes'],'en')]){
  assert.equal(coachWhisperReviewQuality(r),false)
  assert.equal(expressWhisperText(r,'en'),'')
 }
})
test('coherent segments tolerate whitespace and canonical Unicode without changing words',()=>{
 const r=result('Не семь,   а четыре',[' Не семь, ',' а четыре '])
 assert.equal(coachWhisperReviewQuality(r),true)
 assert.equal(expressWhisperText(r,'ru'),r.text)
 assert.equal(coachWhisperReviewQuality(result('café',['cafe\u0301'],'es')),true)
})
test('coherent text still rejects poor segment quality',()=>{
 const r=result('Не семь',['Не семь']);r.segments[0].no_speech_prob=.99
 assert.equal(coachWhisperReviewQuality(r),false)
})
