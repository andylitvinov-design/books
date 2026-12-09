import test from 'node:test'
import assert from 'node:assert/strict'
import {archiveDialogueObservations,archiveQualityProjection} from '../lib/personal-coaching/coach-archive-quality.mjs'
const u=content=>({role:'user',content}),a=content=>({role:'assistant',content})
const protocol=turns=>({provenance:'client_reviewed_dialogue',turns})

test('archive counts generic questions and possible ignored boundaries without exposing private words or a score',()=>{
 for(const [request,generic,question,invitation,specific] of [
  ['Без вопросов.','Понимаю.','Что вы сделаете завтра?','Теперь можно вопросы.','Вам важно выбрать собственный темп. Что поможет вам?'],
  ['No questions.','I understand.','What will you do tomorrow?','You can ask me questions now.','You want to choose your own pace. What would help?'],
  ['Sin preguntas.','Entiendo.','¿Qué vas a hacer mañana?','Puedes hacerme preguntas ahora.','Quieres elegir tu propio ritmo. ¿Qué te ayudaría?']
 ]){
  const turns=[u(request+' PRIVATE_SENTINEL.'),a(generic+' '+question),u(invitation),a(specific)]
  const report=archiveDialogueObservations(protocol(turns))
  assert.equal(report.status,'observed_only')
  assert.equal(report.eligiblePairs,2)
  assert.equal(report.genericAcknowledgments,1)
  assert.equal(report.possibleIgnoredBoundaries,1)
  assert.equal(report.questionOnlyStreaks,0)
  assert.equal(report.semanticStatus,'not_assessed')
  assert.equal(report.overallScore,null)
  assert.doesNotMatch(JSON.stringify(report),/PRIVATE_SENTINEL|Понимаю|I understand|Entiendo/)
  assert.deepEqual(archiveQualityProjection(protocol(turns)).dialogueObservations,report)
 }
})
test('archive boundary counts require eligible reviewed reply pairs',()=>{
 const turns=[u('No questions.'),a('What matters now?')]
 assert.equal(archiveDialogueObservations(protocol(turns)).possibleIgnoredBoundaries,1)
 for(const marker of [{interrupted:true},{unanswered:true},{requestedSavedContext:true},{privateGreetingPrefix:true},{rejected:true},{final:false}]){
  for(const index of [0,1]){
   const rows=turns.map((row,n)=>n===index?{...row,...marker}:row)
   const report=archiveDialogueObservations(protocol(rows))
   assert.equal(report.eligiblePairs,0)
   assert.equal(report.possibleIgnoredBoundaries,0)
   assert.equal(report.status,'not_assessed')
  }
 }
 const unreviewed=archiveDialogueObservations({...protocol(turns),provenance:'client_autosaved_unreviewed_draft'})
 assert.equal(unreviewed.possibleIgnoredBoundaries,0)
 assert.equal(unreviewed.status,'not_assessed')
})
test('archive boundary counts obey the existing last-200-row window',()=>{
 const turns=Array.from({length:300},(_,i)=>i%2?a('What matters now?'):u('No questions.'))
 const report=archiveDialogueObservations(protocol(turns))
 assert.equal(report.eligiblePairs,100)
 assert.equal(report.possibleIgnoredBoundaries,100)
 assert.equal(report.overallScore,null)
 const outside=[u('No questions.'),a('I will listen.'),...Array.from({length:200},(_,i)=>i%2?a('What matters now?'):u('Tell me more.'))]
 assert.equal(archiveDialogueObservations(protocol(outside)).possibleIgnoredBoundaries,0)
})
