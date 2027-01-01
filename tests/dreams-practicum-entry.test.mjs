import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dreamsPracticumHref,dreamsEntry,rememberDreamsEntry,takeDreamsEntry} from '../lib/app/dreams-practicum-entry.mjs'
import {coursePracticumList} from '../lib/coaching/course-practicums.mjs'
import {DREAMS_COACHING_LESSONS} from '../lib/coaching/coach-format-curriculum.mjs'
import {DREAMS_LANDING_COPY} from '../lib/coaching/dreams-landing-copy.mjs'
import {compileStandardProgram,projectStandardScenarios} from '../lib/coaching/standard-scenario-contract.mjs'
const plans=coursePracticumList('dreams-coaching')
test('Every Dreams lesson links to its own Daybook practice without private answers',()=>{
 for(const lang of ['ru','en','es'])for(const plan of plans){
  const url=new URL(dreamsPracticumHref(lang,plan.sessionId),'https://example.org')
  assert.equal(url.pathname,'/'+lang+'/my-page')
  assert.equal(url.hash,'#daybook')
  assert.equal(dreamsEntry(url.search),plan.sessionId)
  assert.equal(plan.steps.length,3)
  assert.equal(plan.steps.reduce((n,s)=>n+s.minutes,0),7)
 }
 for(const invalid of ['dreams_07','dreams_00','dreams_01&practice=dreams_02','advanced_stress_01',''])assert.equal(dreamsEntry('?practice='+invalid),null)
})
test('Guest practice selection survives one Daybook return only',()=>{
 const store=new Map()
 globalThis.window={location:{search:'?practice=dreams_05',hash:'#daybook'},sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}}
 try{
  rememberDreamsEntry()
  window.location.search=''
  assert.equal(takeDreamsEntry(),'dreams_05')
  assert.equal(takeDreamsEntry(),null)
  window.location.search='?practice=dreams_02'
  window.sessionStorage=null
  assert.equal(takeDreamsEntry(),'dreams_02')
 }finally{delete globalThis.window}
})
test('Six 20-minute Dreams scripts match lesson fields are published through the shared program registry',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../lib/coaching/scenario-modules/program-dreams-v1.json',import.meta.url)))
 const rows=compileStandardProgram(manifest)
 assert.equal(rows.length,6)
 assert.equal(projectStandardScenarios(rows).publicRows.length,6)
 for(const [index,row] of rows.entries()){
  assert.equal(row.stages.at(-1).end,20)
  for(const lang of ['en','ru','es'])assert.equal(row.title[lang],DREAMS_LANDING_COPY[lang].lessons[index][0])
  assert.deepEqual(row.stages.flatMap(s=>s.fields.map(f=>f.id.slice(row.id.length+1))),['focus','pre','consent',...DREAMS_COACHING_LESSONS[index].fields,'post','summary'])
 }
})
