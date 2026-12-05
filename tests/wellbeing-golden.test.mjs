import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PHQ_RU,PHQ_ANCHORS_RU,sumComplete,level,importedWho,safety,ranges} from '../lib/app/wellbeing-golden.mjs'
test('PHQ-9 and GAD-7 retain original score ranges and missing answers never score as zero',()=>{
 assert.equal(PHQ_RU.length,9);assert.equal(PHQ_ANCHORS_RU.length,4)
 for(const length of [9,7]){
  assert.equal(sumComplete(Array(length).fill(0),length),0)
  assert.equal(sumComplete(Array(length).fill(3),length),3*length)
  for(const bad of [null,undefined,-1,4,1.5,'1',NaN]){
   const a=Array(length).fill(1);a[0]=bad;assert.equal(sumComplete(a,length),null)
  }
  assert.equal(sumComplete(Array(length),length),null)
  assert.equal(sumComplete(Array(length-1).fill(0),length),null)
 }
 for(let n=0;n<=27;n++)assert.equal(level('phq',n),n<5?0:n<10?1:n<15?2:n<20?3:4)
 for(let n=0;n<=21;n++)assert.equal(level('gad',n),n<5?0:n<10?1:n<15?2:3)
 assert.equal(level('phq',null),null)
 assert.equal(ranges.phq.at(-1),28);assert.equal(ranges.gad.at(-1),22)
})
test('WHO-5 is manually imported and remains separate; raw 0–25 converted exactly',()=>{
 for(let n=0;n<=25;n++){assert.equal(importedWho(String(n)),4*n);assert.equal(level('who',4*n),n<13?1:0)}
 for(const bad of ['', '26','-1','2.5','01','1e1',' ',null,5])assert.equal(importedWho(bad),null)
})
test('PHQ-9 item 9 activates independent safety, even with incomplete score',()=>{
 for(const v of [null,0,1,2,3]){
  const a=Array(9).fill(null);a[8]=v;assert.equal(safety(a),v>0);assert.equal(sumComplete(a,9),null)
 }
})
test('site route, native shared style, server-visible cover and account guard are present',()=>{
 const ui=readFileSync(new URL('../components/app/wellbeing-golden.jsx',import.meta.url),'utf8')
 const page=readFileSync(new URL('../app/[locale]/app/daybook/self-discovery/wellbeing/page.jsx',import.meta.url),'utf8')
 assert.match(ui,/discovery-golden-frame\.module\.css/)
 assert.ok(ui.includes('<h1>Моё самочувствие</h1>'))
 assert.ok(ui.includes("appFetch('bootstrap')"))
 assert.ok(ui.includes("onboardingState!=='active'"))
 assert.ok(ui.includes('locked||'))
 assert.ok(ui.includes('safetyAck'))
 assert.ok(ui.includes('Официальный бланк WHO-5'))
 assert.ok(!ui.includes('localStorage'))
 assert.ok(!ui.includes('sessionStorage'))
 assert.ok(page.includes('index:false'))
 assert.ok(page.includes('<WellbeingGolden/>'))
})
