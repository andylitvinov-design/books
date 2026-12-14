import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {v13LanguagePins,v13LaunchPin,v13ForeignPin,v13CanLaunchPin,v13AutomaticResumePin,v13HasSavedMeasurement} from '../lib/app/personality-v13-language.mjs'
import {nextV13Practice} from '../lib/app/personality-v13-lesson-flow.mjs'
import {v13RetakeHref} from '../lib/app/personality-v13-journey.mjs'
import {V14_COURSE_SLOTS} from '../lib/app/personality-v14-course.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
const ru={id:'ru',locale:'ru'},en={id:'en',locale:'en'},es={id:'es',locale:'es'}
test('matching language always wins, including interrupted English fallback; other pending retries stay exact',()=>{
 for(const pins of [[en,ru,es],[es,ru,en],[ru,en,es]])for(const [locale,pin] of [['ru',ru],['es',es],['en',en]])assert.equal(v13LaunchPin(pins,locale,'a'),pin)
 assert.equal(v13LaunchPin([en,es],'ru','a'),en)
 assert.equal(v13LaunchPin([es],'ru','a'),null)
 assert.equal(v13LaunchPin([ru],'en','a'),null)
 assert.equal(v13LaunchPin([ru,en],'ru','a',{slotId:'a',definitionId:'en'}),ru)
 assert.equal(v13LaunchPin([ru],'ru','a',{slotId:'a',definitionId:'en',instrumentLocale:'en'}),ru)
 assert.equal(v13LaunchPin([en],'ru','a',{slotId:'a',definitionId:'en'}),en)
 assert.equal(v13LaunchPin([ru,en],'ru','a',null,{startedDefinitionIds:['en']}),ru)
 assert.equal(v13LaunchPin([ru,en],'ru','a',null,{startedDefinitionIds:['ru','en']}),ru)
 assert.equal(v13CanLaunchPin([ru,en],'ru','a',{slotId:'a',definitionId:'en'},ru),true)
 assert.equal(v13CanLaunchPin([ru,en],'ru','a',{slotId:'b',definitionId:'en'},ru),false)
 assert.equal(v13CanLaunchPin([ru,en],'ru','a',{slotId:'a',definitionId:'ru'},en),false)
 assert.equal(v13AutomaticResumePin([ru,en],'ru',{startedDefinitionIds:['en'],measured:[{}]}),null)
 assert.equal(v13AutomaticResumePin([ru,en],'ru',{startedDefinitionIds:['en']}),ru)
 assert.equal(v13LaunchPin([ru,en],'ru','a',{slotId:'b',definitionId:'en'}),ru)
 assert.deepEqual(v13LanguagePins([es,ru,en],'ru'),[ru,en])
 assert.equal(v13ForeignPin(en,'ru'),true)
 assert.equal(v13ForeignPin(ru,'ru'),false)
})
test('real Zest slot prefers admitted RU; English fallback only with exact EN registration; skipped remains unmeasured',()=>{
 const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey==='ipip-via-r-zest-4')
 const entries={}
 for(const p of slot.pins){entries[p.locale]=[{key:slot.definitionKey,selectable:true,free:true,rightsStatus:'cleared',definition:getDefinitionById(p.id),explicitOptIn:p.locale!=='en',guestEligible:false,starterEligible:false}]}
 const lesson={tests:[slot],basicTests:[slot]},progress=new Map([[slot.slotId,{measured:[],started:[],history:[]}]])
 let row=nextV13Practice(lesson,progress,true,'ru',entries)
 assert.equal(v13LaunchPin(row.pins,'ru',slot.slotId).locale,'ru')
 const enPin=slot.pins.find(p=>p.locale==='en')
 progress.set(slot.slotId,{measured:[],startedDefinitionIds:[enPin.id],history:[]})
 row=nextV13Practice(lesson,progress,true,'ru',entries)
 assert.equal(v13LaunchPin(row.pins,'ru',slot.slotId,null,row.record).locale,'ru')
 assert.equal(v13LaunchPin(row.pins,'ru',slot.slotId,{slotId:slot.slotId,definitionId:enPin.id},row.record).locale,'ru')
 const enOnly={en:entries.en}
 row=nextV13Practice(lesson,progress,true,'ru',enOnly)
 assert.equal(v13LaunchPin(row.pins,'ru',slot.slotId).locale,'en')
 assert.equal(nextV13Practice(lesson,progress,true,'ru',enOnly,[slot.slotId]),null)
 assert.deepEqual(progress.get(slot.slotId).measured,[])
 const p=slot.pins.find(p=>p.locale==='en')
 assert.equal(v13RetakeHref(p.id,'ru',entries),null)
 assert.ok(v13RetakeHref(p.id,'en',entries))
})
test('lesson start, retake and skip expose the actual fallback language; no generic first pin fallback',()=>{
 const source=readFileSync(new URL('../components/app/personality-v13-lesson-player.jsx',import.meta.url),'utf8')
 assert.match(source,/foreign\?languageCopy\.open/)
 assert.match(source,/v13ForeignPin\(launchPin,locale\)\?languageCopy\.open/)
 assert.match(source,/data-v13-language-fallback/)
 assert.match(source,/onClick=\{skipForeign\}/)
 assert.doesNotMatch(source,/pins\[0\]/)
})

// Regression: the exact same instrument already has a saved EN result, while
// one or more abandoned attempts still exist in EN/RU. Never require a retake.
test('verified saved Zest wins over unfinished language editions; explicit resume is still possible',()=>{
 const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey==='ipip-via-r-zest-4')
 const nextSlot=V14_COURSE_SLOTS.find(s=>s.definitionKey==='gad-7')
 const entries={}
 for(const s of [slot,nextSlot])for(const p of s.pins){
  (entries[p.locale]??=[]).push({key:s.definitionKey,selectable:true,free:true,rightsStatus:'cleared',definition:getDefinitionById(p.id),explicitOptIn:p.locale!=='en',guestEligible:false,starterEligible:false})
 }
 const lesson={tests:[slot,nextSlot],basicTests:[slot,nextSlot]}
 const pins=slot.pins, enPin=pins.find(p=>p.locale==='en'), ruPin=pins.find(p=>p.locale==='ru')
 for(const locale of ['ru','en','es'])for(const bucket of ['measured','history'])for(const startedDefinitionIds of [[enPin.id],[ruPin.id],[enPin.id,ruPin.id]]){
  const record={measured:[],history:[],started:['old-draft'],startedDefinitionIds,[bucket]:[{id:'verified-result',instrumentLocale:'en'}]}
  const progress=new Map([[slot.slotId,record]])
  assert.equal(v13HasSavedMeasurement(record),true)
  assert.equal(v13AutomaticResumePin(pins,locale,record),null)
  assert.equal(nextV13Practice(lesson,progress,true,locale,entries)?.slot.slotId,nextSlot.slotId)
  assert.equal(nextV13Practice({tests:[slot]},progress,true,locale,entries),null)
  assert.equal(v13LaunchPin(pins,'ru',slot.slotId,{slotId:slot.slotId,definitionId:enPin.id},record),enPin)
  assert.equal(v13LaunchPin(pins,'ru',slot.slotId,null,record),startedDefinitionIds.includes(ruPin.id)?ruPin:enPin)
 }
 const draft={measured:[],history:[],started:['run'],startedDefinitionIds:[enPin.id]}
 assert.equal(v13AutomaticResumePin(pins,'ru',draft),ruPin)
 assert.equal(v13AutomaticResumePin([enPin],'ru',draft),enPin)
 assert.equal(nextV13Practice(lesson,new Map([[slot.slotId,draft]]),true,'ru',entries)?.slot.slotId,slot.slotId)
 assert.equal(nextV13Practice(lesson,new Map(),false,'ru',entries),null)
})
test('completed rail step opens saved results rather than a new test intro',()=>{
 const player=readFileSync(new URL('../components/app/personality-v13-lesson-player.jsx',import.meta.url),'utf8')
 const hub=readFileSync(new URL('../components/app/personality-assessment-v13-hub.jsx',import.meta.url),'utf8')
 assert.match(player,/const reviewing=Boolean\(confirmed&&selectedSlot&&v13HasSavedMeasurement/)
 assert.match(player,/const next=reviewing\?null:/)
 assert.match(player,/const external=reviewing\?null:/)
 assert.match(hub,/v13AutomaticResumePin\(availablePins\(slot\),locale,record\)/)
})
