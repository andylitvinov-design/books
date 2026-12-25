import test from 'node:test'
import assert from 'node:assert/strict'
import {parseProtocolRating} from '../lib/coaching/protocol-rating.mjs'

test('spoken explicit scores can repeat the denominator in words',()=>{
 for(const [utterance,score] of [
  ['семь из десяти',7],['пять баллов из десяти.',5],['ноль из десяти',0],['десять из десяти!',10],
  ['eight out of ten',8],['five points out of ten.',5],['zero out of ten',0],
  ['cinco de diez',5],['diez puntos de diez',10],['cero de diez',0],
  ['3 из пяти',3],['two out of five',2],['tres de cinco',3],
 ]) assert.equal(parseProtocolRating(utterance,{min:0,max:utterance.endsWith('пяти')||utterance.endsWith('five')||utterance.endsWith('cinco')?5:10}),score,utterance)
})
test('word denominators must match the actual scale; ambiguity is not a score',()=>{
 for(const utterance of ['семь из пяти','пять из девяти','seven out of five','cinco de cuatro','five out of maybe ten','семь или восемь из десяти','примерно семь из десяти','five to six out of ten','пять из десяти?','7/11','0 из ста','unknown out of ten','seven out of','I feel seven out of ten','пять из десяти и три'])assert.equal(parseProtocolRating(utterance),null,utterance)
})
test('existing numeric and word-only explicit replies and custom min/max are unchanged',()=>{
 for(const [utterance,score] of [['восемь',8],['семь баллов из 10',7],['eight out of 10',8],['cero',0],['diez puntos',10],['6/10',6],['10',10],['0',0],['five.',5]])assert.equal(parseProtocolRating(utterance),score)
 assert.equal(parseProtocolRating('50',{min:0,max:100}),50)
 assert.equal(parseProtocolRating('7/100',{min:0,max:100}),7)
 assert.equal(parseProtocolRating('zero out of ten',{min:1,max:10}),null)
 assert.equal(parseProtocolRating('7 out of five',{min:0,max:5}),null)
})
import {basicGoalScore,basicGoalMeasurements,BASIC_GOAL_MEASURED_VERSION} from '../lib/coaching/basic-coaching-measurements.mjs'
test('a spoken full-scale reply can be recorded only in an active measured field and verified same-attempt pair',()=>{
 assert.equal(basicGoalScore('goal_clarity_score_before','семь из десяти'),7)
 assert.equal(basicGoalScore('other_field','семь из десяти'),null)
 const row=(id,quote,sourceTurnIndex)=>({id,quote,sourceTurnIndex,status:'confirmed',source:'client_reviewed_quote',scenarioVersion:BASIC_GOAL_MEASURED_VERSION})
 const metric=basicGoalMeasurements([row('goal_clarity_score_before','пять из десяти',1),row('goal','synthetic',2),row('goal_clarity_score_after','восемь из десяти',3)],'ru')[0]
 assert.deepEqual([metric.before,metric.after,metric.change],[5,8,3])
})

test('natural exact rating answer with an explicit grammatical prefix',()=>{
 for(const [utterance,score] of [['на семь',7],['на 7 баллов из десяти',7],['ну, на восемь',8],['at seven out of ten',7],['a seven',7],['un siete de diez',7]])assert.equal(parseProtocolRating(utterance),score,utterance)
 for(const utterance of ['на семь или восемь','на пять из семи','на семь?','примерно на семь','не на семь','на семь, но не уверен','a seven or eight','at seven?','un siete aproximadamente','на 07'])assert.equal(parseProtocolRating(utterance),null,utterance)
 assert.equal(basicGoalScore('goal_clarity_score_before','на семь'),7)
 assert.equal(basicGoalScore('other_field','на семь'),null)
})
