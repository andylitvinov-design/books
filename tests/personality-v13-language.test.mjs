import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {v13LanguagePins,v13LaunchPin,v13ForeignPin,v13CanLaunchPin,v13ContinuationPin} from '../lib/app/personality-v13-language.mjs'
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
 assert.equal(v13ContinuationPin([ru,en],'ru',{startedDefinitionIds:['en'],measured:[{}]}),null)
 assert.equal(v13ContinuationPin([ru,en],'ru',{startedDefinitionIds:['en']}),ru)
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
