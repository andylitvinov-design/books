import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TEMPLE_MYSTERIES, TEMPLE_STAGE_MINUTES } from '../lib/app/temple-mysteries.mjs'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Temple Mysteries has six complete localized stages and honest duration',()=>{
  assert.deepEqual(Object.keys(TEMPLE_MYSTERIES),['en','ru','es'])
  assert.deepEqual(TEMPLE_STAGE_MINUTES,[[15,30],[30,30],[30,30],[30,30],[30,30],[20,30]])
  assert.equal(TEMPLE_STAGE_MINUTES.reduce((a,b)=>a+b[0],0),155)
  assert.equal(TEMPLE_STAGE_MINUTES.reduce((a,b)=>a+b[1],0),180)
  for(const locale of ['en','ru','es']){
    const t=TEMPLE_MYSTERIES[locale]
    assert.equal(t.stages.length,6)
    assert.equal(t.benefits.length,3)
    for(const row of [...t.stages,...t.benefits]) assert.ok(row.length===2 && row.every(v=>typeof v==='string'&&v.trim()))
    for(const k of ['title','intro','card','request','energyTitle','energy','essenceTitle','essence','stepsTitle','duration','format','note']) assert.ok(t[k]?.trim())
  }
})
test('new landing is scoped to existing pro tab and reuses original request path',()=>{
  const dashboard=read('components/app/profile-space-dashboard.jsx')
  const goal=read('components/app/profile-goal-console.jsx')
  const temple=read('components/app/temple-mysteries-landing.jsx')
  assert.match(dashboard,/<TempleMysteriesLanding locale=\{selected\}\/>\s*<ExtraHelpPanel locale=\{selected\} proMode\/>/)
  assert.ok(dashboard.includes("goalFormat==='pro'?TEMPLE_MYSTERIES[selected].request:undefined"))
  assert.ok(goal.includes('request={supportRequest}'))
  assert.ok(goal.includes("supportFormat==='pro'?'temple-mysteries-request':undefined"))
  assert.ok(temple.includes('href="#temple-mysteries-request"'))
  assert.ok(temple.includes('data-temple-stage={index+1}'))
})
