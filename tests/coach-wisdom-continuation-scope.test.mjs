import test from 'node:test'
import assert from 'node:assert/strict'
import {classifyWisdomRequest,wisdomTopicQuestion} from '../lib/coaching/wisdom-retrieval.mjs'
const cases=[
 ['en','Work','No thanks','What topic shall we discuss today?','I have no idea'],
 ['ru','Про работу','Не хочу цитат','На какую тему хотите сегодня поговорить?','Не знаю'],
 ['es','Sobre trabajo','No quiero citas','¿Sobre qué tema quieres hablar hoy?','No sé'],
]
for(const [locale,topic,refusal,generic,unclear] of cases){
 const ask={role:'assistant',content:wisdomTopicQuestion(locale)}
 const classify=(message,turns)=>classifyWisdomRequest({locale,message,turns})
 test(locale+': immediate real topic answer works; generic topic question does not',()=>{
  assert.equal(classify(topic,[ask])?.topic,'work')
  assert.equal(classify(topic,[{role:'assistant',content:generic}]),null)
 })
 test(locale+': a declined or superseded catalogue prompt cannot reopen on an unrelated turn',()=>{
  const prior=[ask,{role:'user',content:refusal}]
  assert.equal(classify(topic,prior),null)
  assert.equal(classify(topic,[ask,{role:'user',content:'Okay'}]),null)
 })
 test(locale+': unclear answer cannot reuse older life topic; interrupted prompt does not qualify',()=>{
  assert.equal(classify(unclear,[{role:'user',content:topic},ask]),null)
  assert.equal(classify(topic,[{...ask,interrupted:true}]),null)
 })
}
test('explicit independent requests remain available after a refusal',()=>{
 assert.equal(classifyWisdomRequest({locale:'en',message:'Give me a quote about work',turns:[{role:'user',content:'No thanks'}]})?.topic,'work')
})
