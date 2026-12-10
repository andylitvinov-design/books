import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TEMPLE_MYSTERIES, TEMPLE_STAGE_MINUTES, TEMPLE_TRADITIONS } from '../lib/app/temple-mysteries.mjs'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Temple Mysteries has seven selectable localized levels and exact durations',()=>{
  assert.deepEqual(Object.keys(TEMPLE_MYSTERIES),['en','ru','es'])
  assert.deepEqual(TEMPLE_STAGE_MINUTES,[[10,10],[20,20],[30,30],[30,30],[30,30],[20,20],[30,30]])
  assert.equal(TEMPLE_STAGE_MINUTES.reduce((a,b)=>a+b[0],0),170)
  for(const locale of ['en','ru','es']){
    const t=TEMPLE_MYSTERIES[locale]
    assert.equal(t.stages.length,7)
    assert.ok(t.free.trim())
    assert.ok(!/2[,.]5/.test(t.request))
    assert.equal(t.benefits.length,3)
    for(const row of [...t.stages,...t.benefits]) assert.ok(row.length===2 && row.every(v=>typeof v==='string'&&v.trim()))
    for(const k of ['title','intro','card','request','energyTitle','energy','essenceTitle','essence','stepsTitle','duration','format','note']) assert.ok(t[k]?.trim())
  }
})
test('new landing is scoped to existing pro tab and reuses original request path',()=>{
  const dashboard=read('components/app/profile-space-dashboard.jsx')
  const goal=read('components/app/profile-goal-console.jsx')
  const temple=read('components/app/temple-mysteries-landing.jsx')
  assert.ok(dashboard.includes('<TempleMysteriesLanding locale={selected} tradition={chosenTradition.id}/>'))
  assert.ok(dashboard.includes("formatCards={!resourcesMenu && goalFormatsActive && !(goalFormat==='pro' && chosenTradition.id==='overview')?"))
  assert.ok(!dashboard.includes('<ExtraHelpPanel locale={selected} proMode/>'))
  assert.ok(!temple.includes('data-temple-energy-level'))
  assert.ok(!temple.includes('styles.related'))
  assert.ok(dashboard.includes("goalFormat==='pro'?TEMPLE_MYSTERIES[selected].request"))
  assert.ok(goal.includes("const compactLanding = showLanding && showGoalCourse && supportContext==='consulting'"))
  assert.ok(goal.includes('const guided=compactLanding?getPersonalGoalLanding(lang,goalTradition):null'))
  assert.ok(goal.includes('request={guided?.request||supportRequest}'))
  assert.ok(goal.includes("supportFormat==='pro'?'temple-mysteries-request':undefined"))
  assert.ok(temple.includes('href="#temple-mysteries-request"'))
  assert.ok(temple.includes('data-temple-stage={index+1}'))
  assert.ok(temple.includes('index===0 && <p><strong data-temple-free>'))
})

test('five temple tabs reuse existing localized Academy routes',()=>{
  assert.deepEqual(TEMPLE_TRADITIONS.map(t=>t.id),['overview','greek','egyptian','tantra','norse'])
  assert.deepEqual(TEMPLE_TRADITIONS.map(t=>t.label.ru),['Что это','Греческие','Египетские','Тантра','Скандинавские'])
  for(const tradition of TEMPLE_TRADITIONS.slice(1)){
    for(const lang of ['en','ru','es']) for(const key of ['label','title','description']) assert.ok(tradition[key][lang].trim())
    assert.ok(tradition.path && tradition.image)
  }
  const dashboard=read('components/app/profile-space-dashboard.jsx')
  assert.ok(dashboard.includes("data-temple-tradition-tabs"))
  assert.ok(dashboard.includes("aria-pressed={templeTradition===item.id}"))
  assert.ok(dashboard.includes("setTempleTradition(item.id)"))
  assert.ok(read('components/app/temple-mysteries-landing.jsx').includes("'/'+lang+'/academy/'+selected.path"))
})
