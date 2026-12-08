import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from '../lib/app/personality-assessment-v13.mjs'
import {journeyCards,journeyCurrent,journeyMeasurementSummary} from '../lib/app/personality-v13-course-path.mjs'
import {V13_REFLECTION_IDS,V13_REFLECTION_COPY,v13Reflection,scoreV13Reflection,v13ReflectionText,v13ReflectionDraft,readV13Reflection,latestV13Reflections} from '../lib/app/personality-v13-reflection.mjs'
const lessons=modules.flatMap(m=>m.lessons),locales=['ru','en','es']
const entry=(id,locale,answers,createdAt='2026-12-07T12:00:00Z')=>({...v13ReflectionDraft({id,locale,answers,entryId:'11111111-1111-4111-8111-111111111111',timezone:'UTC',localDay:'2026-12-07'}),revision:1,createdAt})
test('16 original lesson check-ins; 4 items, five anchors, all three locales',()=>{
 assert.deepEqual(V13_REFLECTION_IDS,lessons.map(l=>l.id))
 for(const lesson of lessons)for(const locale of locales){
  const form=v13Reflection(lesson.id,locale),copy=V13_REFLECTION_COPY[locale]
  assert.equal(form.title,lesson.title[locale]);assert.equal(form.items.length,4);assert.equal(new Set(form.items).size,4);assert.equal(copy.anchors.length,5);assert.ok(form.step.length>10)
  for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++)for(let d=0;d<5;d++){
   const answers=[a,b,c,d],r=scoreV13Reflection(lesson.id,locale,answers),min=Math.min(...answers)
   assert.equal(r.sum,a+b+c+d);assert.equal(r.max,16);assert.equal(r.equal,new Set(answers).size===1)
   assert.deepEqual(r.lowest,r.equal?[]:answers.flatMap((n,i)=>n===min?[i]:[]))
  }
 }
})
test('incomplete, sparse, invalid or wrong-language answers rejected; immutable readback',()=>{
 const id=lessons[0].id
 for(const bad of [null,[],[0,1,2],[0,1,2,5],[0,1,2,-1],[0,1,2,1.5],[0,1,2,'3'],new Array(4)])assert.equal(scoreV13Reflection(id,'ru',bad),null)
 assert.equal(scoreV13Reflection('missing','ru',[1,2,3,4]),null);assert.equal(scoreV13Reflection(id,'fr',[1,2,3,4]),null)
 const row=entry(id,'ru',[0,1,2,3]);assert.deepEqual(readV13Reflection(row).answers,[0,1,2,3])
 for(const bad of [{...row,text:row.text+'x'},{...row,revision:0},{...row,locale:'en'},{...row,goalId:'x'},{...row,tags:[]},{...row,createdAt:'bad'}])assert.equal(readV13Reflection(bad),null)
 const other=entry(id,'en',[4,4,4,4],'2026-12-07T13:00:00Z');assert.equal(latestV13Reflections([row,other]).get(id).sum,16)
 assert.equal(v13ReflectionText(null),null)
})
test('separate original practice access never fabricates verified measurements',()=>{
 const p=new Map(),none=()=>false,legacy=journeyCards(modules,p,true,none),cards=journeyCards(modules,p,true,none,false,new Map())
 assert.equal(journeyCurrent(legacy),null);assert.equal(journeyCurrent(cards).number,1)
 assert.equal(cards.flatMap(c=>c.lessons).filter(l=>l.available&&l.reflectionActionable).length,16)
 assert.equal(cards.flatMap(c=>c.lessons).filter(l=>l.done).length,0)
 assert.deepEqual(journeyMeasurementSummary(cards),journeyMeasurementSummary(legacy))
 assert.equal(journeyCurrent(journeyCards(modules,p,true,none,false,new Map(lessons.map(l=>[l.id,{}])))),null)
 assert.equal(journeyCurrent(journeyCards(modules,p,false,none,false,new Map())),null)
})
test('owner scoped explicit save and separate report; no browser storage or AI call',()=>{
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8'),ui=read('../components/app/personality-v13-reflection.jsx'),hub=read('../components/app/personality-assessment-v13-hub.jsx'),player=read('../components/app/personality-v13-lesson-player.jsx')
 for(const s of ['createJournalSaver(appFetch,accountId)','await saver.current.save(draft.current)','readV13Reflection(entry)','onSaved?.(entry)',"mode!=='result'"])assert.ok(ui.includes(s),s)
 assert.doesNotMatch(ui,/localStorage|sessionStorage|gemini|fetch\(/i)
 for(const s of ["key={state.id+':'+activeLesson.number}","journal.accountId===state.id"])assert.ok(hub.includes(s),s)
 // Historical journal codecs stay intact, but no original questionnaire is offered in the professional course.
 assert.doesNotMatch(hub,/latestV13Reflections|data-v13-reflection-progress|data-v13-reflection-results/)
 assert.doesNotMatch(player,/PersonalityV13Reflection|V13_REFLECTION_COPY|reflectionRecord/)
})
