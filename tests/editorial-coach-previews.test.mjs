import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {editorialCoachPreviews} from '../lib/coaching/editorial-coach-previews.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'

test('both editorial introductions are localized and do not expand session admission',()=>{
 for(const locale of ['ru','en','es']){
  const rows=editorialCoachPreviews(locale,[])
  assert.deepEqual(rows.map(row=>row.id),['carmen','cleopatra'])
  for(const row of rows){
   for(const key of ['name','role','description','archetype','style','workStyle','greeting'])assert.ok(row[key]?.length>0,key)
   assert.deepEqual(Object.keys(row).sort(),['id','name','role','description','symbol','topic','related','archetype','style','workStyle','greeting','portrait','audio'].sort())
   if(locale==='es')assert.equal(row.audio,null)
   else assert.equal(row.audio,'/api/coaching/intro/'+locale+'/'+row.id+'?v='+(row.id==='carmen'?15:16)+'&archive=1')
   assert.equal(editorialCoachPreviews(locale).some(item=>item.id===row.id),!PUBLIC_COACH_PERSONA_IDS.includes(row.id))
  }
  assert.equal(rows[1].portrait,null)
  assert.equal(editorialCoachPreviews(locale,[],false)[0].portrait,null)
  assert.match(editorialCoachPreviews(locale,[],true)[0].portrait,/^\/images\/holistic-house\/my-coach-motion\/carmen-review-v1\/carmen-anchor\.jpg$/)
  assert.deepEqual(editorialCoachPreviews(locale,['carmen']).map(row=>row.id),['cleopatra'])
  assert.deepEqual(editorialCoachPreviews(locale,['carmen','cleopatra']),[])
 }
})
test('editorial cards never link to or start live sessions',()=>{
 const card=readFileSync(new URL('../components/my-coach-editorial-card.jsx',import.meta.url),'utf8')
 const catalog=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 assert.match(card,/data-my-coach-editorial-card/)
 assert.match(card,/preload="none"/)
 assert.doesNotMatch(card,/coachSessionHref|MyCoachExpressStart|speechSynthesis|autoPlay|gemini-live/)
 assert.match(catalog,/visibleEditorialPreviews\.map/)
 assert.match(catalog,/PUBLIC_COACH_PERSONA_IDS\.includes\(preview\.id\)/)
})

test('first-screen editorial shortcuts open the matching presentation, never a live persona',()=>{
 const card=readFileSync(new URL('../components/my-coach-editorial-card.jsx',import.meta.url),'utf8')
 const catalog=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 assert.match(catalog,/data-my-coach-rail/)
 assert.ok(catalog.indexOf('editorialOptions.map(preview=><MyCoachEditorialShortcut')>catalog.indexOf('PUBLIC_COACH_RAIL_IDS.map'))
 assert.match(catalog,/editorialOptions\.map\(preview=><MyCoachEditorialShortcut/)
 assert.match(catalog,/setEditorialOpenId\(id\);setPendingEditorialId\(id\)/)
 assert.match(catalog,/setDirectoryMode\('ai'\);setSearch\(''\);setTopic\('all'\)/)
 assert.match(catalog,/open=\{editorialOpenId===preview\.id\}/)
 assert.match(card,/data-my-coach-editorial-shortcut=\{preview\.id\}/)
 assert.match(card,/href=\{'#my-coach-editorial-'\+preview\.id\}/)
 assert.match(card,/id=\{id\+'-toggle'\}/)
 assert.doesNotMatch(card,/coachSessionHref|MyCoachExpressStart|speechSynthesis|autoPlay|gemini-live/)
})
