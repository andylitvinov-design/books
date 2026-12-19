import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chatNewCourseOptions,chatNewCoachOptions} from '../lib/app/chat-new-options.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'

for(const locale of ['ru','en','es'])test('new course and new written chat remain separate in '+locale,()=>{
 const courses=chatNewCourseOptions(locale),coaches=chatNewCoachOptions(locale)
 assert.deepEqual(courses.slice(0,3).map(x=>x.id),['tests','self-discovery','business-efficiency'])
 assert.equal(courses[0].openTestChat,true)
 assert.equal(courses[0].href,'/'+locale+'/app/tests')
 assert.notEqual(courses[0].resolveNext,true)
 assert.equal(courses.filter(x=>x.resolveNext===true).length,2)
 assert.equal(new Set(courses.map(x=>x.href)).size,courses.length)
 assert.ok(courses.every(x=>x.title&&x.href.startsWith('/'+locale+'/')))
 assert.deepEqual(coaches.map(x=>x.id),PUBLIC_COACH_PERSONA_IDS)
 assert.ok(coaches.every(x=>{
  const url=new URL(x.href,'https://local.invalid')
  return url.pathname==='/'+locale+'/coaching/sessions'&&url.searchParams.get('coach')===x.id&&
   url.searchParams.get('entry')==='written-chat'&&!url.searchParams.has('chatDraft')
 }))
})
test('new picker routes only to its selected public destination and cancels pending lookup on close',()=>{
 assert.deepEqual(chatNewCourseOptions('ar'),[])
 assert.deepEqual(chatNewCoachOptions('ar'),[])
 const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const picker=source('components/app/chat-new-picker.jsx')
 assert.match(picker,/isCourse\?chatNewCourseOptions\(locale\):chatNewCoachOptions\(locale\)/)
 assert.match(picker,/active.current\?\.abort\(\)/)
 assert.match(picker,/controller.signal.aborted\|\|active.current!==controller/)
 assert.match(picker,/href=option.href/)
 const ui=source('components/app/personal-chats.jsx')
 assert.match(ui,/<ChatNewPicker[\s\S]*?kind=\{tab\}/)
})
