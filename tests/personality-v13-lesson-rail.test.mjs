import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {v13LessonRail,completedV13RailSlots} from '../lib/app/personality-v13-lesson-rail.mjs'
import {V14_COURSE_MODULES} from '../lib/app/personality-v14-course.mjs'
const lessons=V14_COURSE_MODULES.flatMap(module=>module.lessons)
test('all 16 V14.1 lessons have a named step for every planned test in EN/RU/ES',()=>{
 assert.equal(lessons.length,16)
 for(const lesson of lessons)for(const locale of ['ru','en','es']){
  const rail=v13LessonRail(lesson,locale)
  assert.equal(rail.labels.length,lesson.tests.length+2)
  assert.deepEqual(rail.labels.slice(1,-1),lesson.tests.map(s=>s.name))
  assert.equal(rail.stage,1)
  for(const [i,slot] of lesson.tests.entries()){
   const active=v13LessonRail(lesson,locale,{welcomed:true,activeSlotId:slot.slotId,completedSlotIds:lesson.tests.slice(0,i).map(s=>s.slotId)})
   assert.equal(active.stage,i+2)
   assert.deepEqual(active.completed,Array.from({length:i+1},(_,j)=>j+1))
  }
  assert.equal(v13LessonRail(lesson,locale,{welcomed:true}).stage,lesson.tests.length+2)
  assert.deepEqual(v13LessonRail(lesson,locale,{welcomed:true}).completed,[1])
 }
 assert.deepEqual(v13LessonRail(lessons[0],'ru').labels,['Приветствие',...lessons[0].tests.map(s=>s.name),'Результаты'])
})
test('only confirmed stored results mark a step; starts and skips do not count',()=>{
 const lesson={tests:['a','b','c','d'].map(slotId=>({slotId,name:slotId}))}
 const progress=new Map([['a',{measured:[{}]}],['b',{started:[{}]}],['c',{history:[{}]}]])
 assert.deepEqual(completedV13RailSlots(lesson,progress,true,s=>s.slotId==='d'),['a','c','d'])
 assert.deepEqual(completedV13RailSlots(lesson,progress,false,()=>true),[])
 const rail=v13LessonRail(lesson,'en',{welcomed:true,activeSlotId:'c',completedSlotIds:['a','c','d']})
 assert.deepEqual(rail.completed,[1,2,5])
 assert.equal(rail.stage,4)
})
test('lesson overview and inline runner use the same named rail; exact launch and progress remain guarded',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const player=read('components/app/personality-v13-lesson-player.jsx'),runner=read('components/app/app-workspace.jsx'),hub=read('components/app/personality-assessment-v13-hub.jsx'),frame=read('components/app/discovery-golden-frame.jsx'),css=read('components/app/discovery-golden-frame.module.css')
 assert.ok(player.includes('stageLabels={rail.labels}'))
 assert.ok(player.includes('onStageSelect={selectStage}'))
 assert.ok(player.includes('busy||pending?[]'))
 assert.ok(player.includes('v13LibraryHref(selectedSlot,p,locale'))
 assert.ok(player.includes('automaticNext=nextV13Practice'))
 assert.ok(runner.includes('stageLabels={lessonRail?.labels||null}'))
 assert.ok(runner.includes('slot.pins.some(pin=>pin.id===def.id)'))
 assert.ok(hub.includes('completedSlots={completedV13RailSlots'))
 assert.ok(frame.includes('disabled={!selectableStages.includes(i+1)}'))
 assert.ok(css.includes('.namedRail{overflow-x:auto;'))
})
