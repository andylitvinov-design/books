import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PROFESSIONAL_DISCOVERY_MODULES as modules, PROFESSIONAL_DISCOVERY_COPY as copy,moduleActivities,moduleProgress,markActivity,clearModule,buildPlan,passportText} from '../lib/app/professional-discovery.mjs'
test('4 modules, 16 lessons, 48 unique activities, 24 themes; complete localized content',()=>{
 assert.equal(modules.length,4)
 assert.equal(modules.flatMap(m=>m.lessons).length,16)
 assert.equal(modules.flatMap(m=>m.areas).length,24)
 const activities=modules.flatMap(moduleActivities)
 assert.equal(activities.length,48)
 assert.equal(new Set(activities.map(a=>a.id)).size,48)
 for(const locale of ['ru','en','es']){
  assert.equal(copy[locale].days.length,7)
  for(const m of modules){assert.ok(m.title[locale]);assert.ok(m.passport[locale]);assert.equal(m.lessons.length,4);assert.equal(m.areas.length,6)
   for(const l of m.lessons){assert.ok(l.title[locale]);assert.ok(l.practice[locale]);assert.equal(l.activities.length,3);for(const a of l.activities)assert.ok(a.prompt[locale])}
  }
 }
})
test('modules are independent and skips are not evidence; no passport until reviewed and focus selected',()=>{
 let marks={};const m=modules[2],other=modules[0]
 assert.equal(moduleProgress(m,marks).first,0)
 assert.equal(passportText(m,marks,m.lessons[0].id,'ru'),null)
 assert.equal(markActivity(m,marks,other.lessons[0].activities[0].id,'done'),marks)
 assert.equal(markActivity(m,marks,m.lessons[0].activities[0].id,'fake'),marks)
 for(const [i,a] of moduleActivities(m).entries())marks=markActivity(m,marks,a.id,i===0?'skip':'done')
 assert.deepEqual(moduleProgress(m,marks),{done:11,skipped:1,reviewed:12,total:12,first:-1})
 assert.equal(moduleProgress(other,marks).reviewed,0)
 assert.equal(passportText(m,marks,null,'ru'),null)
 assert.equal(buildPlan(m,other.lessons[0].id,'ru'),null)
 for(const locale of ['ru','en','es']){assert.equal(buildPlan(m,m.lessons[0].id,locale).days.length,7);assert.match(passportText(m,marks,m.lessons[0].id,locale),/11\/12/)}
 marks=markActivity(other,marks,other.lessons[0].activities[0].id,'done')
 const cleared=clearModule(m,marks)
 assert.equal(moduleProgress(m,cleared).reviewed,0);assert.equal(moduleProgress(other,cleared).reviewed,1)
})
test('route is trilingual and pilot does not collect or persist employee data',()=>{
 const ui=readFileSync(new URL('../components/professional-discovery.jsx',import.meta.url),'utf8')
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/professional-discovery/page.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(ui,/\b(fetch|localStorage|sessionStorage|indexedDB|sendBeacon|postMessage)\s*[(.]/)
 assert.doesNotMatch(ui,/<textarea|type=["']text["']/)
 assert.match(ui,/createObjectURL/);assert.match(ui,/passportText/)
 assert.match(page,/\['en','ru','es'\]/);assert.match(page,/index:false/);assert.match(page,/notFound\(\)/)
})
