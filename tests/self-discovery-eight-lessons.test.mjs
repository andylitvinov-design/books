import test from 'node:test'
import assert from 'node:assert/strict'
import {SELF_DISCOVERY_LESSONS,discoveryLesson,discoveryLessonHref,discoveryPersonalSessionHref,discoveryPresentation,discoveryTestProgress,discoveryLessonTestKeys} from '../lib/app/self-discovery-lessons.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {freeDiscoveryEntries,themeMatches,discoveryNavigation,discoverySourceQuery} from '../lib/app/self-discovery-themes.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
test('eight distinct lessons, approved catalog keys, coach identities and localized content',()=>{
 assert.equal(SELF_DISCOVERY_LESSONS.length,8)
 assert.equal(new Set(SELF_DISCOVERY_LESSONS.map(x=>x.testKey)).size,8)
 assert.equal(new Set(SELF_DISCOVERY_LESSONS.map(x=>x.id)).size,8)
 for(const locale of ['en','ru','es']){
  const free=freeDiscoveryEntries(buildExplorerEntries({locale,audience:'account'}))
  for(const row of SELF_DISCOVERY_LESSONS){
   assert.ok(PUBLIC_COACH_PERSONA_IDS.includes(row.coachId))
   assert.ok(row.title[locale]&&row.script[locale]&&row.measure[locale]&&row.practiceGuide[locale]&&row.prompt[locale]&&row.choices.length===3)
   for(const key of discoveryLessonTestKeys(row))assert.ok(free.some(e=>e.key===key&&themeMatches(e,row.id)),locale+': '+key)
   const back=discoveryNavigation(new URLSearchParams(discoverySourceQuery(row.id,locale)),locale==='es'?'en':locale)
   assert.equal(back.href,discoveryLessonHref(locale,row.id)+'&view=results')
   assert.equal(discoveryPersonalSessionHref(locale,row.id),'/'+locale+'/coaching/sessions?selfDiscoveryLesson='+row.id+'#coaching-intake')
   assert.equal(discoveryPresentation(row.id,locale),null)
  }
 }
 assert.equal(discoveryLesson('https://example.org'),null)
 assert.equal(discoveryPersonalSessionHref('en','bad'),null)
})
test('only eligible verified distinct primary tests count, no invented completion',()=>{
 const a=SELF_DISCOVERY_LESSONS[0],b=SELF_DISCOVERY_LESSONS[1]
 assert.deepEqual(discoveryTestProgress([{key:a.testKey,free:true,selectable:true},{key:b.testKey,free:true,selectable:false}],[{definitionKey:a.testKey},{definitionKey:a.testKey},{definitionKey:b.testKey},{definitionKey:'other'}]),{done:[a.id],total:8})
})

test('approved deeper instruments, separate alternatives and no double counting',()=>{
 const rows=['personality','money','meaning'].map(discoveryLesson)
 assert.deepEqual(rows.map(r=>r.testKey),['ipip-big-five-50','cfpb-financial-wellbeing-5','hh-values-direction'])
 assert.deepEqual(rows.map(r=>r.alternative.testKey),['hh-role-freedom','hh-money-pressure','hh-meaning-compass'])
 const entries=rows.flatMap(r=>discoveryLessonTestKeys(r).map(key=>({key,free:true,selectable:true})))
 assert.deepEqual(discoveryTestProgress(entries,entries.map(e=>({definitionKey:e.key}))),{done:['personality','money','meaning'],total:8})
 assert.deepEqual(discoveryTestProgress(entries,[{definitionKey:rows[0].alternative.testKey}]),{done:['personality'],total:8})
})
