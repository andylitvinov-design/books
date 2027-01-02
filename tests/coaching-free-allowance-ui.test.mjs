import test from 'node:test'
import assert from 'node:assert/strict'
import {coachingAllowancePresentation} from '../lib/coaching/coaching-allowance-presentation.mjs'

const accountId='account-a'
const snapshot={accountId,available:true,remainingSeconds:301,busy:false,resetAt:'2026-11-30T05:00:00.000Z',timezone:'America/Toronto'}

test('signed-in presentation requires the requested account and a valid server snapshot',()=>{
 for(const invalid of [null,{...snapshot,available:false},{...snapshot,remainingSeconds:-1},
   {...snapshot,remainingSeconds:2701},{...snapshot,remainingSeconds:'20'},
   {...snapshot,busy:'false'},{...snapshot,resetAt:'invalid'},{...snapshot,timezone:'Invalid/Region'}]){
  assert.equal(coachingAllowancePresentation(invalid,accountId,'en'),null)
 }
 assert.equal(coachingAllowancePresentation(snapshot,'account-b','en'),null)
 assert.equal(coachingAllowancePresentation(snapshot,null,'en'),null)
})

test('present the exact balance with localized reset time in the ledger timezone',()=>{
 for(const [lang,label,empty,busy] of [['en','Gemini Live Free today','Gemini Live Free allowance used today','Gemini Live Free is using this allowance'],['ru','Gemini Live Free сегодня','Лимит Gemini Live Free на сегодня исчерпан','Gemini Live Free использует этот лимит'],['es','Gemini Live Free hoy','Cupo diario de Gemini Live Free agotado','Gemini Live Free está utilizando este cupo']]){
  const view=coachingAllowancePresentation(snapshot,accountId,lang)
  assert.equal(view.label,label)
  assert.equal(view.remaining,'5:01')
  assert.equal(view.resetAt,snapshot.resetAt)
  assert.match(view.resetLabel,/00:00/)
  assert.equal(coachingAllowancePresentation({...snapshot,remainingSeconds:0},accountId,lang).notice,empty)
  assert.equal(coachingAllowancePresentation({...snapshot,remainingSeconds:0,busy:true},accountId,lang).notice,busy)
 }
})

test('show one- and five-minute warning thresholds and distinguish a pending reservation',()=>{
 for(const [seconds,level] of [[301,'normal'],[300,'low'],[61,'low'],[60,'critical'],[1,'critical'],[0,'empty']]){
  assert.equal(coachingAllowancePresentation({...snapshot,remainingSeconds:seconds},accountId,'en').level,level)
 }
 const pending=coachingAllowancePresentation({...snapshot,remainingSeconds:0,busy:true},accountId,'en')
 assert.equal(pending.level,'busy')
 assert.equal(pending.notice,'Gemini Live Free is using this allowance')
})
