import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {v13Lesson,parseV13Lesson,v13LessonForSlot,v13LessonForDefinition,nextV13Practice} from '../lib/app/personality-v13-lesson-flow.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {discoveryNavigation} from '../lib/app/self-discovery-themes.mjs'
import {v13SourceQuery} from '../lib/app/personality-v13-journey.mjs'
test('all 16 lessons map to exact original registered instrument pins and fixed return navigation',()=>{
 for(let n=1;n<=16;n++){const row=v13Lesson(n);assert.equal(row.number,n);assert.equal(row.moduleIndex,Math.floor((n-1)/4));for(const s of row.lesson.tests){assert.equal(v13LessonForSlot(s.slotId),n);for(const p of s.pins){const d=getDefinitionById(p.id);if(s.registryStatus==='registered-reference'){assert.ok(v13LessonForDefinition(d,n));assert.equal(v13LessonForDefinition({...d,contentHash:'old'},n),null)}}}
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
 assert.equal(nextV13Practice(l,progress,true,'es',entries).preferred,null)
 progress.set(slot.slotId,{measured:[{}],started:[]})
 assert.equal(nextV13Practice(l,progress,true,'ru',entries),null)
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
