import {test} from 'node:test'
import assert from 'node:assert/strict'
import {BUSINESS_CONSULTING_SESSIONS,BUSINESS_CONSULTING_LABELS} from '../lib/app/business-consulting-overview.mjs'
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
