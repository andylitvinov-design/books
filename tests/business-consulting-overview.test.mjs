import {test} from 'node:test'
import assert from 'node:assert/strict'
import {BUSINESS_CONSULTING_SESSIONS,BUSINESS_CONSULTING_LABELS,BUSINESS_SLIDE_COPY,BUSINESS_SLIDE_LABELS,BUSINESS_SLIDE_PHOTOS} from '../lib/app/business-consulting-overview.mjs'
import {existsSync,readFileSync} from 'node:fs'
test('public consulting presentation has all eight localised sessions and complete screens',()=>{
 for(const locale of ['ru','en','es']){
  const rows=BUSINESS_CONSULTING_SESSIONS[locale]
  assert.equal(rows.length,8)
  assert.equal(new Set(rows.map(row=>row.title)).size,8)
  assert.equal(BUSINESS_CONSULTING_LABELS[locale].phases.length,2)
  for(const row of rows){
   for(const field of ['title','short','essence','document'])assert.ok(typeof row[field]==='string'&&row[field].trim())
   for(const field of ['focus','decisions','week','quality'])assert.ok(row[field].length&&row[field].every(line=>line.trim()))
   assert.ok(row.essence.length>45)
  }
 }
 assert.match(BUSINESS_CONSULTING_SESSIONS.ru[0].focus[0],/3, 5 и 10 лет/)
 assert.equal(BUSINESS_CONSULTING_SESSIONS.ru[1].title,'Функции и сценарии')
 assert.equal(BUSINESS_CONSULTING_SESSIONS.ru[3].title,'Программа развития организации')
 assert.equal(BUSINESS_CONSULTING_SESSIONS.ru[4].title,'Маркетинг и продажи')
 assert.equal(BUSINESS_CONSULTING_SESSIONS.ru[7].title,'Цифровизация управленческого учёта. KPI')
})

test('eight compact business presentation slides have distinct practical outcomes and real local photos in every locale',()=>{
 assert.equal(BUSINESS_SLIDE_PHOTOS.length,8)
 assert.equal(new Set(BUSINESS_SLIDE_PHOTOS).size,8)
 for(const photo of BUSINESS_SLIDE_PHOTOS)assert.ok(existsSync(new URL('../public/images/holistic-house/'+photo,import.meta.url)),photo)
 for(const locale of ['en','ru','es']){
  const rows=BUSINESS_SLIDE_COPY[locale]
  assert.equal(rows.length,8)
  assert.equal(new Set(rows.map(row=>row[3])).size,8)
  for(const [focus,decision,actions,outcome] of rows){
   for(const line of [focus,decision,outcome,...actions])assert.ok(typeof line==='string'&&line.length>=12&&line.length<=180)
   assert.ok(actions.length>=2&&actions.length<=3)
  }
  assert.ok(Object.values(BUSINESS_SLIDE_LABELS[locale]).every(label=>typeof label==='string'&&label.length>0))
 }
 assert.equal(BUSINESS_SLIDE_LABELS.en.weekly,'Weekly Actions & Outcome')
 assert.match(BUSINESS_SLIDE_COPY.en[0][3],/baseline KPI/)
 assert.match(BUSINESS_SLIDE_COPY.en[3][3],/30\/60\/90/)
 assert.match(BUSINESS_SLIDE_COPY.en[7][3],/baseline, target, actual, source and owner/)
 const source=readFileSync(new URL('../components/app/profile-space-dashboard.jsx',import.meta.url),'utf8')
 const slide=source.slice(source.indexOf('data-business-detail-journey'),source.indexOf('<ProfileProgramRequest locale={selected} program="business"',source.indexOf('data-business-detail-journey')))
 assert.doesNotMatch(slide,/session\.quality|consultingLabels\.quality/)
 for(const marker of ['data-business-detail-hero','data-business-day-outcome','data-business-session-pdf','data-business-session-next','data-business-session-prev'])assert.ok(slide.includes(marker),marker)
})
