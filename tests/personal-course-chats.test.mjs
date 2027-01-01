import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {COURSE_CHAT_IDS,courseChatCourse,courseChatLesson,isCourseChatStartCommand} from '../lib/app/course-chat.mjs'

test('assessment course chats lead the directory in all three locales and reuse existing cover photos',()=>{
 assert.deepEqual(COURSE_CHAT_IDS,['self-discovery','business-efficiency'])
 for(const locale of ['ru','en','es'])for(const id of COURSE_CHAT_IDS){
  const course=courseChatCourse(id,locale)
  assert.ok(course.title&&course.detail)
  assert.match(course.photo,/^\/images\/holistic-house\/.+\.(webp|avif)$/)
  assert.ok(readFileSync(new URL('../public'+course.photo,import.meta.url)).length>1024)
 }
})
test('the displayed lesson and both commands point to one exact localized session, not an overview',()=>{
 for(const locale of ['ru','en','es']){
  assert.deepEqual(courseChatLesson('self-discovery',locale,{number:3,title:'Title 3',resume:true}),{number:3,title:'Title 3',resume:true,href:'/'+locale+'/app/daybook/self-discovery?version=13&lesson=3'})
  assert.equal(courseChatLesson('business-efficiency',locale,{number:5,title:'Title 5'}).href,'/'+locale+'/app/daybook/courses/business-efficiency?lesson=5')
 }
 for(const number of [null,0,17,'3',1.5])assert.equal(courseChatLesson('self-discovery','ru',{number,title:'Title'}),null)
 for(const text of ['пройди','Пройти!', '  ПРОЙТИ   следующее занятие  ', 'давай пройдём','продолжить следующую сессию'])assert.equal(isCourseChatStartCommand(text,'ru'),true,text)
 for(const text of ['не пройти','когда пройти','пройти другой курс','пройди занятие 9','как пройти','пройти; не сейчас'])assert.equal(isCourseChatStartCommand(text,'ru'),false,text)
 assert.ok(isCourseChatStartCommand("Let’s start the next lesson!",'en'))
 assert.ok(isCourseChatStartCommand('¿Empezar la siguiente lección?','es'))
 assert.equal(courseChatLesson('other','en',{number:1,title:'anything'}),null)
 assert.equal(courseChatLesson('self-discovery','ru',{number:1,title:' '}),null)
})
test('course command UI is isolated from the coach tab and uses recognized current-owner progress',()=>{
 const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const panel=source('components/app/personal-chats.jsx')
 assert.match(panel,/<section id="personal-chats-panel-courses"[\s\S]*?tab==='courses'&&<CourseChats/)
 assert.equal(panel.match(/<CourseChats/g).length,1)
 const thread=source('components/app/course-chat.jsx')
 assert.match(thread,/result\?\.accountId===accountId/)
 assert.match(thread,/controller.signal.aborted/)
 assert.match(thread,/if\(!lesson\|\|navigating.current\)return/)
 assert.match(thread,/router.push\(lesson.href\)/)
 assert.match(thread,/href=\{lesson.href\}/)
 const adapter=source('lib/app/course-chat-progress.js')
 assert.match(adapter,/journeyCurrent\(cards\)/)
 assert.match(adapter,/view.next/)
 assert.match(adapter,/boot\?\.account\?\.id!==accountId/)
 assert.match(adapter,/snapshot\?\.accountId!==accountId/)
})
