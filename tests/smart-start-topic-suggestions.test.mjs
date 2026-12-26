import assert from 'node:assert/strict'
import test from 'node:test'
import {smartStartQuickSuggestions} from '../lib/coaching/smart-start-suggestions.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID} from '../lib/coaching/new-year-dream-session.mjs'
const row=(id,direction,options={})=>({id,sessionId:null,direction,credits:0,kind:'session',href:'/fixture/'+id,...options})
const interview=row('express-coaching','goal')
const breathe=row('breathing','relax')
const relax=row('express-relax','relax')
const seasonal=row(NEW_YEAR_DREAM_ID,'relax',{sessionId:NEW_YEAR_DREAM_LIVE_ID})
const life=row('life-coaching','goal')
const paid=row('paid','relax',{credits:5})
const held=row('held','relax',{href:null})
const rows=[interview,paid,held,breathe,seasonal,life,relax]
test('Smart Start without a topic starts with the two resting options, not interview',()=>assert.deepEqual(smartStartQuickSuggestions(rows),[relax,seasonal]))
test('Express Relax remains scoped to rest',()=>assert.deepEqual(smartStartQuickSuggestions(rows,{context:'express-relax'}),[relax,seasonal]))
test('The seasonal exact module is recognized as rest',()=>assert.deepEqual(smartStartQuickSuggestions(rows,{context:NEW_YEAR_DREAM_LIVE_ID}),[seasonal,relax]))
test('Goal or a direct interview context does not offer relaxation',()=>assert.deepEqual(smartStartQuickSuggestions(rows,{context:'express-coaching'}),[interview,life]))
test('A recommendation consumes a slot without duplicate text or hints',()=>assert.deepEqual(smartStartQuickSuggestions(rows,{context:'express-relax',recommended:{...relax}}),[seasonal]))
test('A voice recommendation can establish a new topic without explicit context',()=>assert.deepEqual(smartStartQuickSuggestions(rows,{recommended:interview}),[life]))
test('An empty or held relaxation selection never falls back to unrelated topics',()=>assert.deepEqual(smartStartQuickSuggestions([interview,held,paid]),[]))
import {smartStartCatalog} from '../lib/coaching/smart-start-guide.mjs'
test('Actual RU, EN and ES catalogs keep suggestions relevant and retain owner voice choices',()=>{
 for(const persona of ['dion','carmen','cleopatra','mira'])for(const locale of ['ru','en','es'])for(const nativeOwner of [false,true]){
  const options=smartStartCatalog(locale,persona,'express-relax',{nativeOwner}).choices
  const hints=smartStartQuickSuggestions(options,{context:'express-relax'})
  assert.ok(hints.length<=2&&hints.every(row=>row.href&&row.credits===0&&row.direction==='relax'&&row.id!=='express-coaching'))
  if(nativeOwner&&locale!=='es'){
   assert.ok(hints.some(row=>row.id==='express-relax'))
   assert.ok(hints.some(row=>row.id===NEW_YEAR_DREAM_ID&&row.sessionId===NEW_YEAR_DREAM_LIVE_ID))
  }
 }
})
