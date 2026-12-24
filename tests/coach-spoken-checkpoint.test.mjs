import test from 'node:test'
import assert from 'node:assert/strict'
import {matchSpokenTextCheckpoint} from '../lib/coaching/coach-spoken-checkpoint.mjs'

const row={id:'goal',kind:'text',scenarioVersion:'v1'}
for(const [locale,reflection,question] of [
 ['ru','Похоже, вам важно что-то изменить. ','Какого результата вы хотите достичь?'],
 ['en','It sounds like this matters to you. ','What outcome would you like to achieve?'],
 ['es','Parece que esto te importa. ','¿Qué resultado quieres conseguir?']
]){
 test(locale+' recognizes the exact registered question after natural reflection',()=>{
  assert.equal(matchSpokenTextCheckpoint(row,reflection+question,[question]),question)
  assert.equal(matchSpokenTextCheckpoint(row,question,[question]),question)
  assert.equal(matchSpokenTextCheckpoint(row,'Really? '+question,[question]),null)
  assert.equal(matchSpokenTextCheckpoint(row,'Example: '+question,[question]),null)
  assert.equal(matchSpokenTextCheckpoint(row,'For example. '+question,[question]),null)
  assert.equal(matchSpokenTextCheckpoint(row,'Например. '+question,[question]),null)
  assert.equal(matchSpokenTextCheckpoint(row,'Por ejemplo. '+question,[question]),null)
  assert.equal(matchSpokenTextCheckpoint(row,'“'+question+'”',[question]),null)
  assert.equal(matchSpokenTextCheckpoint(row,reflection+question+' Another question?',[question]),null)
  assert.equal(matchSpokenTextCheckpoint(row,reflection+question.replace(/[?？]$/u,'.'),[question]),null)
  assert.equal(matchSpokenTextCheckpoint(row,reflection+'Unregistered question?',[question]),null)
  for(const override of [{kind:'consent'},{kind:'rating'},{kind:'choice'},{kind:'review'},{requiresConsent:true},{requiresSeparateReview:true},{archived:true},{scenarioVersion:null}]){
   assert.equal(matchSpokenTextCheckpoint({...row,...override},reflection+question,[question]),null)
  }
 })
}
test('a natural reflection before an authored clarification preserves retry detection',()=>{
 const question='What would help?'
 const clarification='Let me clarify. '+question
 assert.equal(matchSpokenTextCheckpoint(row,'I hear you. '+clarification,[question,clarification]),clarification)
})
