import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as daybook from '../lib/app/my-page-daybook.mjs'
import {EXPRESS_RELAX_LESSONS} from '../lib/coaching/express-relax.mjs'
import {expressRelaxCatalogIds,expressRelaxCatalogDurationSeconds} from '../lib/coaching/express-relax-catalog.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from '../lib/coaching/express-scenario-releases.mjs'
test('new RU/EN public voice course is explicitly distinguished from seven original journal lessons',()=>{
 for(const lang of ['en','ru']){
  const v=daybook.daybookExpressCourse(lang)
  assert.equal(v.sessions.length,7)
  assert.equal(expressRelaxCatalogIds(lang).length,8)
  assert.equal(expressRelaxCatalogDurationSeconds(lang),480)
  assert.match(v.detail,/^7 /)
  assert.match(v.detail,/8 × 8/)
  assert.deepEqual(v.sessions.map(s=>s.coachId),EXPRESS_RELAX_LESSONS.map(s=>s.coachId))
  assert.ok(v.sessions.every(s=>s.freshLiveMinutes===resolveExpressScenarioRelease(s.coachId,lang,FRESH_EXPRESS_SCENARIO_RELEASE).durationSeconds/60))
 }
})
test('Spanish journal does not promise live voice absent a registered locale',()=>{
 const v=daybook.daybookExpressCourse('es')
 assert.equal(v.sessions.length,7)
 assert.match(v.detail,/práctica independiente/)
 assert.doesNotMatch(v.detail,/en directo|×/)
 assert.ok(v.sessions.every(s=>s.freshLiveMinutes===null))
})
test('new-session time is never applied to existing, resumed or unknown historical evidence',()=>{
 assert.equal(typeof daybook.daybookExpressSessionCaption,'function')
 for(const lang of ['en','ru','es']){
  const s=daybook.daybookExpressCourse(lang).sessions[0]
  const fresh=daybook.daybookExpressSessionCaption(lang,s,{live:false})
  if(lang==='es')assert.doesNotMatch(fresh,/8|min/)
  else assert.match(fresh,/8/)
  for(const [session,status] of [[s,{live:true}],[s,{live:null}],[{...s,notes:[{id:'synthetic'}]},{live:false}],[{...s,notes:undefined},{live:false}]]){
   assert.doesNotMatch(daybook.daybookExpressSessionCaption(lang,session,status),/8|min/)
  }
 }
})
test('rendered journey uses locale-aware caption rather than a hard-coded three-minute video claim',()=>{
 const source=readFileSync(new URL('../components/app/daybook-course-journey.jsx',import.meta.url),'utf8')
 assert.match(source,/daybookExpressSessionCaption\(locale,s,status\)/)
 assert.doesNotMatch(source,/t\.live\} · \{c\.minutes/)
 assert.doesNotMatch(source,/Live Video Session|Видеосессия|Sesión de vídeo en vivo/)
})
test('existing practice IDs, routes and seven-step denominator remain unchanged',()=>{
 for(const lang of ['en','ru','es']){
  const v=daybook.daybookExpressCourse(lang)
  assert.equal(v.sessions.length,7)
  for(const [i,s] of v.sessions.entries()){
   assert.equal(s.number,i+1);assert.equal(s.lessonId,EXPRESS_RELAX_LESSONS[i].id)
   assert.equal(s.practices[0].minutes,3);assert.equal(s.practices[0].key,s.lessonId)
   assert.equal(s.practices[0].href,'/'+lang+'/app/daybook/practice/'+s.coachId)
   assert.equal(new URL(s.sessionHref,'https://example.test').searchParams.get('expressRelax'),s.coachId)
  }
 }
})
