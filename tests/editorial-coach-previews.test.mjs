import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {editorialCoachPreviews} from '../lib/coaching/editorial-coach-previews.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {editorialCoachArchivePath,parseEditorialCoachArchivePath} from '../lib/coaching/editorial-coach-archive.mjs'
import {COACH_MODULE_PACKAGES,getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'

test('all editorial introductions are localized and do not expand session admission',()=>{
 const ids=COACH_MODULE_PACKAGES.staged.map(p=>p.id)
 for(const locale of ['ru','en','es']){
  const rows=editorialCoachPreviews(locale,[])
  assert.deepEqual(rows.map(row=>row.id),ids)
  for(const row of rows){
   for(const key of ['name','role','description','archetype','style','workStyle','greeting'])assert.ok(row[key]?.length>0,key)
   assert.deepEqual(Object.keys(row).sort(),['id','name','role','description','symbol','topic','related','archetype','style','workStyle','greeting','portrait','directoryPortrait','audio','motion'].sort())
   if(locale==='es')assert.equal(row.audio,null)
   else if(row.id==='diana'&&locale==='ru')assert.equal(row.audio,'/audio/coaches/diana/ru-intro-v1.mp3')
   else assert.equal(row.audio,'/api/coaching/intro/'+locale+'/'+row.id+'-'+getCoachModulePackage(row.id).admission.presentationVersion)
   assert.equal(editorialCoachPreviews(locale).some(item=>item.id===row.id),!PUBLIC_COACH_PERSONA_IDS.includes(row.id))
  }
  assert.equal(rows[1].portrait,null)
  assert.equal(rows[1].directoryPortrait,null)
  assert.equal(editorialCoachPreviews(locale,[],false)[0].directoryPortrait,null)
  assert.equal(editorialCoachPreviews(locale,[],true)[0].directoryPortrait,'/images/holistic-house/my-coach-motion/carmen-directory-456-v1.webp')
  assert.equal(rows[1].motion,null)
  assert.equal(editorialCoachPreviews(locale,[],false)[0].motion,null)
  const motion=editorialCoachPreviews(locale,[],true)[0].motion
  assert.match(motion.opening,/carmen-greeting-silent\.mp4$/)
  assert.match(motion.listening,/carmen-listening-silent\.mp4$/)
  assert.equal(editorialCoachPreviews(locale,[],false)[0].portrait,null)
  assert.match(editorialCoachPreviews(locale,[],true)[0].portrait,/^\/images\/holistic-house\/my-coach-motion\/carmen-review-v1\/carmen-anchor\.jpg$/)
  assert.deepEqual(editorialCoachPreviews(locale,['carmen']).map(row=>row.id),ids.filter(id=>id!=='carmen'))
  assert.deepEqual(editorialCoachPreviews(locale,['carmen','cleopatra']).map(row=>row.id),ids.filter(id=>!['carmen','cleopatra'].includes(id)))
  assert.deepEqual(editorialCoachPreviews(locale,ids),[])
  const dion=rows.find(row=>row.id==='dion')
  assert.equal(dion.portrait,'/images/holistic-house/my-coach-motion/dion/dion-anchor-v2.webp')
  assert.equal(dion.directoryPortrait,'/images/holistic-house/my-coach-motion/dion/dion-directory-456-v2.webp')
  assert.equal(dion.motion,null)
  assert.equal(editorialCoachPreviews(locale,[],false).find(row=>row.id==='dion').portrait,null)
  assert.equal(editorialCoachPreviews(locale,[],true).find(row=>row.id==='dion').motion,null)
 }
})
test('editorial cards never link to or start live sessions',()=>{
 const card=readFileSync(new URL('../components/my-coach-editorial-card.jsx',import.meta.url),'utf8')
 const catalog=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 assert.match(card,/data-my-coach-editorial-card/)
 assert.equal((card.match(/const \{portrait,onError\}=useDirectoryPortrait\(preview\)/g)||[]).length,2)
 assert.match(card,/const portrait=compactPortrait\|\|preview\.portrait/)
 assert.match(card,/poster=\{preview\.portrait\|\|undefined\}/)
 assert.match(card,/preload="none"/)
 assert.doesNotMatch(card,/coachSessionHref|MyCoachExpressStart|speechSynthesis|gemini-live/)
 assert.match(catalog,/visibleEditorialPreviews\.map/)
 assert.match(catalog,/PUBLIC_COACH_PERSONA_IDS\.includes\(preview\.id\)/)
})

test('first-screen editorial shortcuts open the matching presentation, never a live persona',()=>{
 const card=readFileSync(new URL('../components/my-coach-editorial-card.jsx',import.meta.url),'utf8')
 const catalog=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 assert.match(catalog,/data-my-coach-rail/)
 assert.ok(catalog.indexOf('editorialOptions.filter(preview=>coachInDirection(preview,rosterDirection)).map(preview=><MyCoachEditorialShortcut')>catalog.indexOf('PUBLIC_COACH_RAIL_IDS.map'))
 assert.match(catalog,/editorialOptions\.filter\(preview=>coachInDirection\(preview,rosterDirection\)\)\.map\(preview=><MyCoachEditorialShortcut/)
 assert.match(catalog,/setEditorialOpenId\(id\);setPendingEditorialId\(id\)/)
 assert.match(catalog,/setDirectoryMode\('ai'\);setSearch\(''\);setTopic\('all'\)/)
 assert.match(catalog,/open=\{editorialOpenId===preview\.id\}/)
 assert.match(card,/data-my-coach-editorial-shortcut=\{preview\.id\}/)
 assert.match(card,/href=\{'#my-coach-editorial-'\+preview\.id\}/)
 assert.match(card,/id=\{id\+'-toggle'\}/)
 assert.doesNotMatch(card,/coachSessionHref|MyCoachExpressStart|speechSynthesis|gemini-live/)
})

test('editorial path aliases are exact and read-only, never choose a new recording',()=>{
 for(const locale of ['ru','en']){
  for(const [id,version] of [['carmen','v15'],['cleopatra','v16'],['diana','v15'],['dion','v18']]){
   const path=editorialCoachArchivePath(id,locale)
   assert.deepEqual(parseEditorialCoachArchivePath(path),{locale,personaId:id,version})
   assert.deepEqual(parseEditorialCoachArchivePath(path+'/'),{locale,personaId:id,version})
  }
 }
 for(const path of ['/api/coaching/intro/es/carmen-v15','/api/coaching/intro/ru/carmen-v16','/api/coaching/intro/en/cleopatra-v15','/api/coaching/intro/ru/mira-v15','/api/coaching/intro/ru/carmen-v15/extra'])assert.equal(parseEditorialCoachArchivePath(path),null)
 assert.equal(editorialCoachArchivePath('carmen','es'),null)
 const route=readFileSync(new URL('../app/api/coaching/intro/[locale]/[coach]/route.js',import.meta.url),'utf8')
 const branch=route.match(/if\(editorialArchive\)\{[\s\S]*?return storedAudioResponse\(saved\)\s*\}/)?.[0]
 assert.ok(branch,'the explicit archive branch returns the stored recording')
 assert.match(branch,/readSavedCoachGreeting/)
 assert.match(branch,/return storedAudioResponse/)
 assert.match(branch,/MY_COACH_INTRO_RECORDING_UNAVAILABLE/)
 assert.doesNotMatch(branch,/synthesize|consumeRate|persistGreeting|saveCoachGreetingOnce/)
 const card=readFileSync(new URL('../components/my-coach-editorial-card.jsx',import.meta.url),'utf8')
 assert.match(card,/muted playsInline autoPlay loop=\{listening\}/)
 assert.match(card,/prefers-reduced-motion/)
 assert.match(card,/onEnded=\{\(\)=>setListening\(true\)\}/)
})
