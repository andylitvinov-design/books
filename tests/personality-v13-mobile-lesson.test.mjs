import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {v13Lesson,v14Lesson,parseV13Lesson,v13LessonForSlot,v13LessonForDefinition,nextV13Practice} from '../lib/app/personality-v13-lesson-flow.mjs'
import {getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {V14_LOCALIZED_IDS} from '../data/assessments/v14-localized-pins.mjs'
import {V14_COURSE_MODULES} from '../lib/app/personality-v14-course.mjs'
import {v14LocalizedEntries} from '../lib/app/personality-v14-localized-entry.mjs'
import {journeyCards,journeyCurrent,journeyLessonAction} from '../lib/app/personality-v13-course-path.mjs'
import {v13ResumePin,v13LaunchPin,v13ContinuationPin} from '../lib/app/personality-v13-language.mjs'
import {v13Progress,v13ReceiptDraft} from '../lib/app/personality-v13-progress.mjs'
import {v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
import {discoveryNavigation} from '../lib/app/self-discovery-themes.mjs'
import {v13SourceQuery} from '../lib/app/personality-v13-journey.mjs'
test('all 16 lessons map to exact original registered instrument pins and fixed return navigation',()=>{
 for(let n=1;n<=16;n++){const row=v13Lesson(n);assert.equal(row.number,n);assert.equal(row.moduleIndex,Math.floor((n-1)/4));for(const s of row.lesson.tests){
  // CDC keeps its lesson 4 receipt and return link, but V14 places it in lesson 16.
  const current=s.slotId==='v13.1-l04:cdc-hrqol-4'?16:n
  assert.equal(v13LessonForSlot(s.slotId),current)
  for(const p of s.pins){const d=getDefinitionById(p.id);if(s.registryStatus==='registered-reference'){assert.ok(v13LessonForDefinition(d,n));assert.ok(v13LessonForDefinition(d,current));assert.equal(v13LessonForDefinition({...d,contentHash:'old'},n),null)}}}
 const nav=discoveryNavigation(new URLSearchParams(v13SourceQuery('es',n,true)),'en');assert.equal(nav.lesson,n);assert.equal(nav.audio,true);assert.equal(nav.href,'/es/app/daybook/self-discovery?version=13&lesson='+n+'&phase=practice&audio=1')}
 for(const bad of ['0','17','01','1.0','1x',[],null])assert.equal(parseV13Lesson(bad),null)
 for(const bad of ['17','01','bad','1&discoveryLesson=2'])assert.equal(discoveryNavigation(new URLSearchParams(v13SourceQuery('ru')+'&discoveryLesson='+bad),'ru'),null)
})
test('next practice uses verified receipts, exact eligible language and started priority',()=>{
 const l=v13Lesson(1).lesson,slot=l.tests.find(s=>s.definitionKey==='gad-7'),pin=slot.pins.find(p=>p.locale==='ru'),definition=getDefinitionById(pin.id)
 const entries={ru:[{key:slot.definitionKey,selectable:true,free:true,rightsStatus:'cleared',definition}]}
 const progress=new Map()
 assert.equal(nextV13Practice(l,progress,false,'ru',entries),null)
 assert.equal(nextV13Practice(l,progress,true,'ru',entries).preferred.id,pin.id)
 assert.equal(nextV13Practice(l,progress,true,'es',entries),null)
 const en=slot.pins.find(p=>p.locale==='en')
 const fallback=nextV13Practice(l,progress,true,'es',{...entries,en:[{...entries.ru[0],definition:getDefinitionById(en.id)}]})
 assert.equal(fallback.preferred,null)
 assert.deepEqual(fallback.pins,[en])
 progress.set(slot.slotId,{measured:[{}],started:[]})
 assert.equal(nextV13Practice(l,progress,true,'ru',entries),null)
})

const en=buildExplorerEntries({locale:'en',audience:'account'})
const admitted={en}
for(const lang of ['ru','es'])admitted[lang]=v14LocalizedEntries(en,buildExplorerEntries({locale:lang,audience:'account'}),lang,V14_LOCALIZED_IDS)
const owner=crypto.randomUUID()
const first=v14Lesson(1).lesson,[zest,,gad]=first.tests
function attempt(slot,locale,status='in_progress'){
 const pin=slot.pins.find(p=>p.locale===locale)
 const run={id:crypto.randomUUID(),accountId:owner,...provenance(getDefinitionById(pin.id)),status,timezone:'UTC',startedAt:'2026-12-05T12:00:00.000Z'}
 const receipt={...v13ReceiptDraft(slot,pin,run,owner),revision:1}
 return {pin,run,receipt}
}
test('interrupted optional tests prefer admitted locale; completed local measurements do not reopen for foreign drafts',()=>{
 for(const locale of ['ru','en','es'])for(const slot of [gad,zest]){
  const saved=attempt(zest,locale,'completed'),active=attempt(slot,'en')
  const result={...saved.run,runId:saved.run.id,id:crypto.randomUUID()}
  const progress=v13Progress([saved.receipt,active.receipt],[result],[active.run],owner,()=>true)
  const eligible=s=>s.pins.filter(p=>v13LibraryHref(s,p,locale,admitted[p.locale]))
  const cards=journeyCards(V14_COURSE_MODULES,progress,true,s=>eligible(s).length>0,false,null,()=>null,(s,r)=>v13ContinuationPin(eligible(s),locale,r))
  const local=eligible(slot).find(p=>p.locale===locale)
  const row=nextV13Practice(first,progress,true,locale,admitted)
  if(slot===zest&&local&&locale!=='en'){
   assert.equal(row,null)
   assert.equal(cards[0].lessons[0].started,false)
   assert.equal(journeyLessonAction(cards[0].lessons[0],true),'openLesson')
  }else{
   const current=journeyCurrent(cards)
   assert.equal(current.number,1)
   assert.equal(current.done,true)
   assert.equal(journeyLessonAction(current,true),'next')
   assert.equal(row.slot.slotId,slot.slotId)
   assert.equal(v13LaunchPin(row.pins,locale,slot.slotId,null,row.record).id,(local||active.pin).id)
   assert.equal(nextV13Practice(first,progress,true,locale,admitted,[slot.slotId]),null)
  }
  assert.equal(progress.get(zest.slotId).measured.length,1)
  assert.equal(progress.get(gad.slotId).measured.length,0)
 }
})
test('only admitted, owner-matched editions can be resumed and pending operations keep their edition',()=>{
 const active=attempt(zest,'en'),ru=zest.pins.find(p=>p.locale==='ru')
 const recordFor=run=>v13Progress([active.receipt],[],[run],owner,()=>true).get(zest.slotId)
 const valid=recordFor(active.run)
 assert.equal(v13ResumePin([ru],'ru',valid),null)
 assert.equal(v13LaunchPin(zest.pins,'ru',zest.slotId,{slotId:zest.slotId,definitionId:ru.id},valid),ru)
 assert.equal(v13ResumePin(zest.pins,'es',{startedDefinitionIds:[ru.id]}),null)
 for(const change of [{accountId:crypto.randomUUID()},{status:'completed'},{contentHash:'old'},{definitionId:ru.id}]){
  const record=recordFor({...active.run,...change})
  assert.equal(v13ResumePin(zest.pins,'ru',record),null)
  assert.equal(v13LaunchPin(zest.pins,'ru',zest.slotId,null,record),ru)
 }
})
test('shared coach welcome, one-question frames and canonical links',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 for(const path of ['components/app/wellbeing-golden.jsx','components/app/self-discovery-v4-practice.jsx','components/app/self-discovery-golden-practice.jsx','components/app/personality-v13-lesson-player.jsx'])assert.match(read(path),/<DiscoveryWelcome/)
 assert.match(read('components/app/discovery-welcome.jsx'),/variant="portrait"/)
 assert.match(read('components/app/discovery-welcome.jsx'),/data-discovery-coach=\{coach\}/)
 assert.match(read('components/app/discovery-golden-frame.module.css'),/\.coachVisual/)
 assert.match(read('components/app/app-workspace.jsx'),/v13LessonForDefinition\(def,discoveryExercise.lesson\)/)
 assert.match(read('components/app/personality-assessment-v13-hub.jsx'),/onLaunch=\{\(s,p,audio\)=>launch\(s,p,true,audio\)\}/)
})
