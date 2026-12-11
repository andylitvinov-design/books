import test from 'node:test'
import assert from 'node:assert/strict'
import {paidCourseEntryHref,readPaidCourseEntryRoute} from '../lib/coaching/scenario-modules/paid-course-entry-route.mjs'
test('all paid authored variants have the same voice-CSP-approved entry and preserve selected coach',()=>{
 for(const locale of ['ru','en','es'])for(const [program,variant] of [['dreams-coaching','standard'],['advanced-anti-stress','standard'],['advanced-anti-stress','relaxed-style'],['bright-mind-coaching','tao'],['bright-mind-coaching','olympus'],['bright-mind-coaching','kemet']]){
  const href=paidCourseEntryHref(locale,program,variant,'mira')
  assert.ok(href?.startsWith('/'+locale+'/coaching/sessions?'))
  const u=new URL(href,'https://holistichouse.vercel.app')
  const entry=readPaidCourseEntryRoute(locale,Object.fromEntries(u.searchParams))
  assert.equal(entry.programId,program);assert.equal(entry.variant,variant);assert.equal(entry.coachId,'mira')
 }
 assert.equal(paidCourseEntryHref('ru','basic-coaching','standard','mira'),null)
 assert.equal(readPaidCourseEntryRoute('ru',{paidCourse:'dreams-coaching',variant:'standard',coach:'mira',courseRunId:'fake'}),null)
 assert.equal(readPaidCourseEntryRoute('ru',{paidCourse:'bright-mind-coaching',variant:'zen'}),null)
})
