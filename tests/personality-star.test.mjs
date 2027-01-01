import test from 'node:test'
import './native-course-star.cases.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildPersonalityStar,starGeometry,PERSONALITY_STAR_AXES,personalityStarAssessmentHref} from '../lib/app/personality-star.mjs'
import {getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {verifiedHistoryResult} from '../lib/assessments/verified-history.js'
import {V14_COURSE_SLOTS} from '../lib/app/personality-v14-course.mjs'
const owner='10000000-0000-4000-8000-000000000001'
const current=PERSONALITY_STAR_AXES.find(a=>a.key==='ipip-via-r-zest-4')
function scored(axis,answer='min',overrides={}){
 const def=getDefinitionById(axis.pins[0].id)
 const responses=Object.fromEntries(def.questions.map(q=>[q.id,answer==='min'?(q.min??def.answerScale.min):(q.max??def.answerScale.max)]))
 const score=scoreAssessment(def,responses)
 return {...score,...provenance(def),id:'result-'+axis.key,runId:'run-'+axis.key,accountId:owner,measurementAt:'2026-12-06T12:00:00.000Z',...overrides}
}
const opts={owner,verify:verifiedHistoryResult,expanded:true}
const project=(rows,extra={})=>buildPersonalityStar(rows,{...opts,...extra})
const zest=rows=>project(rows).find(a=>a.id===current.id)
test('exact V14.1 named 16/48 rays, same primary IDs, four balanced groups, no fake values',()=>{
 const basic=buildPersonalityStar(null),full=project(null)
 assert.equal(basic.length,16);assert.equal(full.length,48)
 assert.equal(new Set(full.map(a=>a.id)).size,48)
 assert.deepEqual(full.filter(a=>a.main),basic)
 for(let i=0;i<4;i++)assert.equal(full.filter(a=>a.group===i).length,12)
 assert.ok(full.every(a=>a.value===null&&a.raw===null&&a.populationMean===null&&a.key&&a.dimension&&a.label.ru&&a.label.en&&a.label.es))
 assert.equal(full.filter(a=>a.status==='registered').length,33)
 assert.equal(full.filter(a=>a.main&&a.status==='registered').length,15)
 assert.equal(starGeometry(full).segments.length,0)
 assert.equal(starGeometry(full).complete,false)
})
test('all 33 registered rays resolve exact source pin, scorer-produced dimension and range',()=>{
 const axes=PERSONALITY_STAR_AXES.filter(a=>a.status==='registered')
 const rows=new Map()
 for(const axis of axes){
  assert.ok(axis.pins.length,axis.key)
  const result=scored(axis)
  const d=result.dimensions.find(d=>d.key===axis.dimension)
  assert.ok(d,axis.key+'/'+axis.dimension)
  assert.equal(d.min,axis.min);assert.equal(d.max,axis.max)
  assert.equal(verifiedHistoryResult(result),true,axis.key)
  rows.set(axis.key,result)
 }
 const result=project([...rows.values()])
 assert.equal(result.filter(a=>a.value!==null).length,33)
 assert.ok(result.filter(a=>a.status!=='registered').every(a=>!a.pins.length&&a.value===null))
 for(const a of result.filter(a=>a.source)){
  const position=(a.raw.value-a.raw.min)/(a.raw.max-a.raw.min)
  assert.equal(a.value,100*(a.reverse?1-position:position))
  assert.equal(a.source.origin,'history')
 }
})
test('owner, exact immutable version, malformed latest, language and course marker isolation',()=>{
 const result=scored(current)
 assert.ok(zest([result]).value!==null)
 assert.equal(zest([{...result,accountId:'other'}]).value,null)
 assert.equal(zest([{...result,contentHash:'bad'}]).value,null)
 assert.equal(zest([{...result,dimensions:[{...result.dimensions[0],value:999}]}]).value,null)
 assert.equal(zest([result,{...result,id:'new',measurementAt:'2026-12-07T00:00:00Z',contentHash:'bad'}]).value,null)
 assert.equal(project([result],{instrumentLocale:'ru'}).find(a=>a.id===current.id).value,null)
 assert.equal(project([result],{owner:null}).find(a=>a.id===current.id).value,null)
 assert.equal(project([result],{courseResultIds:new Set([result.id])}).find(a=>a.id===current.id).source.origin,'course')
})
test('historical mean uses at least two unique strictly older comparable measurements',()=>{
 const latest=scored(current)
 const first=scored(current,'min',{id:'first',measurementAt:'2026-12-04T12:00:00Z'})
 const second=scored(current,'max',{id:'second',measurementAt:'2026-12-05T12:00:00Z'})
 const bad={...first,id:'bad',contentHash:'different'}
 assert.equal(zest([latest,first]).personalMean,null)
 const result=zest([latest,first,second,second,bad])
 assert.equal(result.meanCount,2)
 const f=zest([first]).value,s=zest([second]).value
 assert.equal(result.personalMean,(f+s)/2)
 assert.equal(result.populationMean,null)
})
test('missing breaks polygon; 0 is a measurement, not missing',()=>{
 const rows=project(null)
 const single=rows.map((a,i)=>i===0?{...a,value:0}:a)
 const g=starGeometry(single)
 assert.equal(g.points.filter(p=>p.point!==null).length,1)
 assert.equal(g.segments.length,0)
 const full=starGeometry(rows.map(a=>({...a,value:50})))
 assert.equal(full.segments.length,48)
 assert.equal(full.complete,true)
})
test('course Results mounts actual star, not static example',()=>{
 const ui=readFileSync(new URL('../components/app/personality-assessment-v13-hub.jsx',import.meta.url),'utf8')
 assert.match(ui,/results=\{state.results\} owner=\{state.id\} verify=\{verifiedHistoryResult\}/)
 const chart=readFileSync(new URL('../components/app/personality-star.jsx',import.meta.url),'utf8')
 assert.match(chart,/buildPersonalityStar\(results/)
 assert.match(chart,/window\.print|\.print\(\)/)
})

test('star print is scoped to the report even when the browser blocks a popup',()=>{
 const chart=readFileSync(new URL('../components/app/personality-star.jsx',import.meta.url),'utf8')
 assert.match(chart,/if\(!w\)\{setPrintBlocked\(true\);return\}/)
 assert.doesNotMatch(chart,/window\.print\s*\(/)
 assert.match(chart,/doc\.importNode\(svg,true\)/)
 assert.match(chart,/\{printBlocked&&<p role="alert"/)
 assert.match(chart,/sourceCount=axes\.filter\(a=>a\.pins\.some\(p=>language==='all'\|\|p\.locale===language\)\)\.length/)
 assert.match(chart,/append\('p',t\.sources\+': '\+sourceCount\+'\/'\+axes\.length\)/)
})

test('registered star tests use exact account-only manual admission including Brief MAIA-2',()=>{
 const axis=PERSONALITY_STAR_AXES.find(a=>a.key==='brief-maia-2')
 const pin=axis.pins[0],d=getDefinitionById(pin.id)
 const entry={key:axis.key,selectable:true,free:true,rightsStatus:'cleared',managedSafety:false,explicitOptIn:true,guestEligible:false,starterEligible:false,definition:d}
 const href=e=>personalityStarAssessmentHref(axis,'en',{en:[e]})
 assert.equal(href(entry),'/en/app/tests?explore=1&test=brief-maia-2')
 for(const bad of [{guestEligible:true},{starterEligible:true},{managedSafety:true},{rightsStatus:'review'},{free:false},{selectable:false},{definition:{...d,key:'wrong'}},{definition:{...d,contentHash:'wrong'}},{definition:{...d,questions:d.questions.slice(1)}}])assert.equal(href({...entry,...bad}),null)
 assert.equal(personalityStarAssessmentHref(axis,'ru',{en:[entry]}),null)
 assert.equal(personalityStarAssessmentHref({...axis,status:'review'},'en',{en:[entry]}),null)
})

test('all languages keeps the actual verified source, ownership and explicit-language isolation',()=>{
 const row=scored(current)
 const all=project([row],{instrumentLocale:'all'}).find(a=>a.id===current.id)
 const en=project([row],{instrumentLocale:'en'}).find(a=>a.id===current.id)
 assert.deepEqual(all,en)
 assert.equal(all.source.locale,'en')
 assert.equal(project([row],{instrumentLocale:'ru'}).find(a=>a.id===current.id).value,null)
 assert.equal(project([{...row,accountId:'another'}],{instrumentLocale:'all'}).find(a=>a.id===current.id).value,null)
 assert.equal(project([{...row,contentHash:'wrong'}],{instrumentLocale:'all'}).find(a=>a.id===current.id).value,null)
})
test('context-only GAD-7 and K6 measurements never invent a personality ray',()=>{
 const rows=['gad-7','k6'].map(key=>{
  const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===key)
  assert.ok(slot?.pins.length,key)
  const row=scored({key,pins:slot.pins})
  assert.equal(verifiedHistoryResult(row),true,key)
  return row
 })
 assert.ok(project(rows,{instrumentLocale:'all'}).every(a=>a.value===null))
})
test('extra measured rays remain available when basic view has no matching measurement',()=>{
 const extra=PERSONALITY_STAR_AXES.find(a=>!a.main&&a.key==='ipip-optimism-10')
 const row=scored(extra)
 const axes=project([row],{instrumentLocale:'all'})
 assert.ok(axes.find(a=>a.id===extra.id).value!==null)
 assert.ok(axes.filter(a=>a.main).every(a=>a.value===null))
})
test('results are star-first with one collapsed card per V14.1 module and preserved original scores',()=>{
 const ui=readFileSync(new URL('../components/app/personality-assessment-v13-hub.jsx',import.meta.url),'utf8')
 const section=ui.slice(ui.indexOf("  {tab==='results'&&<div"),ui.indexOf('  <details className={pathStyles.about}'))
 assert.ok(section.indexOf('<PersonalityStar')<section.indexOf('data-v13-module-report'))
 assert.match(section,/renderGroups=\{\(\{groupAxes,renderAxis\}\)=>modules\.map/)
 assert.match(section,/m\.lessons\.map/)
 assert.match(section,/lesson\.tests\.map/)
 assert.match(section,/externalRecords\(journal\.entries,slot\.definitionKey\)/)
 assert.match(section,/data-v13-module-report=\{mi\+1\}>\s*<details>/)
 assert.match(section,/data-v13-lesson-test/)
 assert.match(section,/meter min=\{d\.min\} max=\{d\.max\} value=\{d\.value\}/)
 assert.doesNotMatch(section,/externalSlots\.map|modules\.flatMap\(m=>m\.lessons\)\.map/)
 assert.match(section,/TestDynamics results=\{rows\}/)
 assert.match(section,/testCoverage=/)
 const chart=readFileSync(new URL('../components/app/personality-star.jsx',import.meta.url),'utf8')
 assert.match(chart,/\[language,setLanguage\]=useState\('all'\)/)
 assert.match(chart,/fullAxes\.some\(a=>a\.value!==null\)/)
 assert.match(chart,/testCoverage>0/)
 assert.match(chart,/!renderGroups&&<details/)
})
