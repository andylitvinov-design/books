import test from 'node:test'
import assert from 'node:assert/strict'
import {pageAuthReturnPath,safePageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
import {readFileSync} from 'node:fs'
import {createMeditationLiveEntries,meditationLiveEntry} from '../lib/coaching/meditation-live-entry.mjs'
import {STANDARD_SCENARIO_TOPICS} from '../lib/coaching/standard-scenario-public.mjs'
import {compileStandardProgram,projectStandardScenarios} from '../lib/coaching/standard-scenario-contract.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID} from '../lib/coaching/new-year-dream-session.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')

test('New Year alias, Tarot and every registered ID resolve to the same exact live route',()=>{
 const route=(locale,coach,goalCourse)=>'/'+locale+'/coaching/sessions?'+new URLSearchParams({coach,goalCourse})
 assert.equal(meditationLiveEntry(NEW_YEAR_DREAM_ID,'ru','mira').href,route('ru','mira',NEW_YEAR_DREAM_LIVE_ID))
 for(const {id} of STANDARD_SCENARIO_TOPICS)for(const coach of ['caesar','cleopatra','mira']){
   assert.equal(meditationLiveEntry(id,'en',coach)?.href,route('en',coach,id))
   assert.equal(meditationLiveEntry(id,'ru',coach)?.href,route('ru',coach,id))
   assert.deepEqual(meditationLiveEntry(id,'es',coach),{target:id,href:null,alternatives:[route('en',coach,id),route('ru',coach,id)]})
 }
 for(const [id,lang,coach] of [['unknown','ru','mira'],[NEW_YEAR_DREAM_ID,'zz','mira'],[NEW_YEAR_DREAM_ID,'ru','../private']])
   assert.equal(meditationLiveEntry(id,lang,coach),null)
 assert.throws(()=>createMeditationLiveEntries([{id:'egyptian-practice',target:'../bad'}]),/MEDITATION_LIVE_ALIAS_INVALID/)
 assert.equal(createMeditationLiveEntries([{id:'egyptian-practice',target:'module_missing_v1'}])('egyptian-practice','ru','cleopatra'),null)
 assert.throws(()=>createMeditationLiveEntries([{id:NEW_YEAR_DREAM_ID,target:NEW_YEAR_DREAM_LIVE_ID},{id:NEW_YEAR_DREAM_ID,target:NEW_YEAR_DREAM_LIVE_ID}]),/MEDITATION_LIVE_ALIAS_INVALID/)
})
test('Egyptian meditation drafts match the original six titles, compile as standard lessons and are not admitted',()=>{
 const draft=JSON.parse(read('lib/coaching/scenario-modules/program-egyptian_meditation-v1.json'))
 const legacy=JSON.parse(read('lib/coaching/scenario-modules/guided-egyptian_practices-v1.json'))
 const modules=compileStandardProgram(draft)
 assert.deepEqual(modules.map(x=>x.title),legacy.sessions.map(x=>x.title))
 assert.equal(modules.length,6)
 assert.deepEqual(projectStandardScenarios(modules),{publicRows:[],runtime:[]})
 for(const row of modules){
   assert.deepEqual(row.stages.map(s=>s.id),['contact','situation','method','insight','support','integration'])
   assert.equal(meditationLiveEntry(row.id,'ru','cleopatra'),null)
   assert.match(row.stages[2].fields[0].question.ru,/открытыми глазами/)
   assert.match(row.stages[4].fields[0].question.en,/back to the room/)
 }
})
test('program page offers unsupported-language notice, redirects active modules, and archives only explicitly',()=>{
 const src=read('app/[locale]/my-coach/programs/[program]/page.jsx')
 assert.match(src,/meditationLiveEntry\(program,locale,coach\)/)
 assert.match(src,/query\?\.view!=='archive'/)
 assert.match(src,/redirect\(standardCoachPortraitHref\(locale,coach,live.target\)\|\|live.href\)/)
 assert.match(src,/data-coach-module-voice-unavailable/)
 assert.ok(src.indexOf('redirect(standardCoachPortraitHref(')<src.indexOf('return <Renderer'))
 assert.doesNotMatch(src,/getUserMedia|sessionStorage|publishTemplate/)
})

test('New Year private archive remains the same after auth, without widening return paths',()=>{
 for(const locale of ['ru','en','es']){
  const path='/'+locale+'/my-coach/programs/new-year-dream-session?coach=mira&view=archive'
  assert.equal(safePageAuthReturnPath(path,'my-coach-action',locale),true)
  assert.equal(pageAuthReturnPath(path+'&hh_resume=my-coach-action','my-coach-action',locale),path)
  for(const extra of ['&view=archive','&coach=max','&wish=private','&next=https://example.com'])
   assert.equal(pageAuthReturnPath(path+extra,'my-coach-action',locale),null)
  assert.equal(pageAuthReturnPath(path.replace('view=archive','view=anything'),'my-coach-action',locale),null)
 }
})
