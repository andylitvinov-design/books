import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {RESOURCE_TABS,ALCHEMY_TABS,DEFAULT_RESOURCE_TAB,DEFAULT_ALCHEMY_TRACK,TALISMAN_COPY} from '../lib/app/resources-menu.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Resources have exactly three ordered tabs and three localized Alchemy tracks',()=>{
  assert.deepEqual(RESOURCE_TABS.map(t=>t.id),['pro','advanced','talisman'])
  assert.deepEqual(RESOURCE_TABS.map(t=>t.title.ru),['Инициации','Алхимия','Талисманы'])
  assert.deepEqual(ALCHEMY_TABS.map(t=>t.id),['wu-xing','personality','goal'])
  assert.deepEqual(ALCHEMY_TABS.map(t=>t.title.ru),['Здоровье','Душа','Цели'])
  assert.ok(RESOURCE_TABS.some(t=>t.id===DEFAULT_RESOURCE_TAB))
  assert.ok(ALCHEMY_TABS.some(t=>t.id===DEFAULT_ALCHEMY_TRACK))
  for(const lang of ['ru','en','es']){
    for(const item of RESOURCE_TABS)assert.ok(item.title[lang].trim())
    for(const item of ALCHEMY_TABS)for(const key of ['title','heading','intro'])assert.ok(item[key][lang].trim())
    assert.ok(TALISMAN_COPY[lang].title.trim()&&TALISMAN_COPY[lang].intro.trim())
  }
})
test('public Resources reuses temple, filtered original program and the real talisman catalog',()=>{
  const dashboard=read('components/app/profile-space-dashboard.jsx')
  const potential=read('components/potential-program.tsx')
  const css=read('components/app/profile-space-dashboard.module.css')
  assert.ok(dashboard.includes('supportLanding && !personalGoalStandalone && !embeddedSection'))
  assert.ok(dashboard.includes('RESOURCE_TABS.map'))
  assert.ok(dashboard.includes('data-alchemy-track-tabs'))
  assert.ok(dashboard.includes('data-temple-tradition-tabs'))
  assert.ok(dashboard.includes('track={alchemyActive?alchemyTrack:undefined}'))
  assert.ok(dashboard.includes('<ResourcesTalismanCatalog locale={selected}/>'))
  assert.ok(dashboard.includes("goalFormat==='talisman' ?"))
  assert.ok(potential.includes('!track||proTracks[index]===track'))
  assert.ok(potential.includes('visibleSlides.map(({slide,index})'))
  assert.ok(potential.includes('visibleSlides.map(({slide:[title,description,outcome],index})'))
  assert.ok(css.includes('.dashboard[data-resources-menu] .profileTabs[data-goal-format-tabs]{grid-template-columns:repeat(3,minmax(0,1fr))}'))
  assert.ok(css.includes('.alchemyTabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))'))
})
