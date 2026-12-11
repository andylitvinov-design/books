import test from 'node:test'
import assert from 'node:assert/strict'
import {V16_STAR_AXES,buildV16Star} from '../lib/app/personality-v16-star.mjs'
import {compileV16RussianCourse,V16_RU_EDITIONS} from '../lib/app/personality-v16-russian-release.mjs'
import {createV16Assignment} from '../lib/app/personality-v16-course-state.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {readFileSync} from 'node:fs'
const owner='10000000-0000-4000-8000-000000000001',course=compileV16RussianCourse(createV16Assignment(owner))
const byKey=new Map(V16_RU_EDITIONS.map(e=>[e.key,e]))
function fixture(){
 const tests=course.active.map(p=>{
  const e=byKey.get(p.key),pin=p.method.pins[0]
  if(e.stage==='source-review-hold')return {definitionKey:p.key,available:false,status:'unavailable',result:null}
  const d=getDefinitionById(pin.id),scored=scoreAssessment(d,Object.fromEntries(d.questions.map(q=>[q.id,q.min??d.answerScale.min])))
  return {definitionKey:p.key,available:true,status:'measured',result:{id:'result-'+p.key,definitionId:pin.id,definitionVersion:pin.version,instrumentLocale:'ru',translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash,measurementAt:'2026-12-10T12:00:00.000Z',dimensions:scored.dimensions}}
 })
 return [{tests}]
}
test('V16 direct-source map contains 16 primary and 48 detailed neutral axes, not clinical symptoms',()=>{
 assert.equal(V16_STAR_AXES.length,48);assert.equal(V16_STAR_AXES.filter(a=>a.main).length,16)
 assert.equal(new Set(V16_STAR_AXES.map(a=>a.id)).size,48)
 assert.deepEqual(V16_STAR_AXES.filter(a=>a.main).map(a=>a.lesson),Array.from({length:16},(_,i)=>i+1))
 assert.ok(V16_STAR_AXES.every(a=>a.role!=='state-context'&&['trait','resources'].includes(a.dimensionClass)))
 assert.equal(V16_STAR_AXES.filter(a=>a.key==='mini-ipip-20').length,5)
 assert.ok(!V16_STAR_AXES.some(a=>['gad-7','phq-9','phq-15','ipip-ipc-32'].includes(a.key)))
})
test('real canonical RU scorers match every available direct axis, all 11 held axes are empty',()=>{
 const star=buildV16Star(course,fixture())
 assert.equal(star.axes.filter(a=>a.value!==null).length,37)
 assert.equal(star.axes.filter(a=>a.status==='unavailable'&&a.value===null).length,11)
 for(const a of star.axes.filter(a=>a.value!==null)){assert.equal(a.value,100*(a.raw.value-a.min)/(a.max-a.min));assert.equal(a.source.locale,'ru');assert.equal(a.personalMean,null)}
})
test('no wrong language, source, range, unmeasured, held or disabled placement can make a ray',()=>{
 const get=patch=>{const p=fixture(),t=p[0].tests.find(t=>t.definitionKey==='brcs');Object.assign(t,patch(t));return buildV16Star(course,p).axes.find(a=>a.key==='brcs')}
 for(const patch of [t=>({available:false}),t=>({status:'in-progress'}),t=>({result:{...t.result,instrumentLocale:'en'}}),t=>({result:{...t.result,contentHash:'wrong'}}),t=>({result:{...t.result,dimensions:[{...t.result.dimensions[0],value:999}]}})])assert.equal(get(patch).value,null)
 const zero=get(t=>({result:{...t.result,dimensions:[{...t.result.dimensions[0],value:4}]}}));assert.equal(zero.value,0)
 const no=buildV16Star({...course,active:course.active.filter(p=>p.key!=='brcs')},fixture()).axes.find(a=>a.key==='brcs');assert.equal(no.status,'not-in-plan');assert.equal(no.value,null)
})
test('star and scoped PDF are mounted only from the verified enrolled passport API',()=>{
 const ui=readFileSync(new URL('../components/app/personality-v16-passports.jsx',import.meta.url),'utf8')
 assert.match(ui,/PersonalityV16Star star=\{data.star\}/)
 assert.match(ui,/w.opener=null/)
 assert.match(ui,/e.textContent=String/)
 assert.match(ui,/if\(!w\)\{setPrintBlocked\(true\);return\}/)
 assert.doesNotMatch(ui,/window\.print\(/)
})
