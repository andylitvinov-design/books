// Loaded by the existing personality-star suite, so CI exercises real scoring
// and actual catalog admission for these previously unfilled course rays.
import test from 'node:test'
import assert from 'node:assert/strict'
import {NATIVE_COURSE_COMPLETION_DEFINITIONS as nativeDefinitions,NATIVE_COURSE_COMPLETION_PINS as nativePins} from '../data/assessments/native-course-completion-v1.mjs'
import {buildPersonalityStar,starGeometry,PERSONALITY_STAR_AXES,personalityStarAssessmentHref} from '../lib/app/personality-star.mjs'
import {getDefinitionById,provenance} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {verifiedHistoryResult} from '../lib/assessments/verified-history.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {registeredAccountLocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {v14LocalizedEntries} from '../lib/app/personality-v14-localized-entry.mjs'
import {PERSONALITY_ASSESSMENT_V13_MODULES} from '../lib/app/personality-assessment-v13.mjs'

const owner='10000000-0000-4000-8000-000000000008'
// The existing axis identities, source ranges and display polarity are literal
// expectations, independent of the implementation's map and scorer metadata.
const expected=[
 ['v14-l03:0','ders-16','state.ders16.total',16,80,true,16],
 ['v14-l03:1','ders-16','state.ders16.clarity',2,10,true,16],
 ['v14-l03:2','ders-16','state.ders16.impulse',3,15,true,16],
 ['v14-l12:1','vq-10','resources.vq.progress',0,30,false,10],
 ['v14-l12:2','vq-10','resources.vq.obstruction',0,30,false,10],
 ['v14-l13:1','bscs-13','trait.bscs13.total',13,65,false,13],
 ['v14-l16:0','psy-flex-6','resources.psyflex.total',6,30,false,6],
]
const keys=new Set(expected.map(row=>row[1]))
const definitions=nativeDefinitions.filter(d=>keys.has(d.key))
const row=d=>({id:d.id,content_hash:d.contentHash,definition:d,status:'published'})
const sourceRows=nativeDefinitions.map(row)
const negativeBscs=new Set([2,3,4,5,7,9,10,12,13])
function responses(d,position){
 return Object.fromEntries(d.questions.map((q,i)=>{
  const low=q.min??d.answerScale.min,high=q.max??d.answerScale.max
  const raw=low+(high-low)*position
  return [q.id,d.key==='bscs-13'&&negativeBscs.has(i+1)?6-raw:raw]
 }))
}
function scored(d,position=0.5,extra={}){
 return {...scoreAssessment(d,responses(d,position)),...provenance(d),
  id:'star-'+d.id,accountId:owner,runId:'run-'+d.id,
  measurementAt:'2026-12-14T12:00:00.000Z',...extra}
}
const project=(rows,locale,extra={})=>buildPersonalityStar(rows,{owner,verify:verifiedHistoryResult,expanded:true,instrumentLocale:locale,...extra})
function entriesFor(rows=sourceRows){
 const ids=registeredAccountLocalizedIds(rows)
 const en=buildExplorerEntries({locale:'en',audience:'account',localizedAssessmentIds:ids})
 return Object.fromEntries(['en','ru','es'].map(locale=>[locale,v14LocalizedEntries(en,
  buildExplorerEntries({locale,audience:'account',localizedAssessmentIds:ids}),locale,ids,{selfDiscovery:true})]))
}

test('seven native source rays retain all 48 original identities, four groups and immutable V13 source slots',()=>{
 assert.equal(definitions.length,8)
 assert.deepEqual(PERSONALITY_STAR_AXES.map(a=>a.id),Array.from({length:16},(_,i)=>
  Array.from({length:3},(_,j)=>'v14-l'+String(i+1).padStart(2,'0')+':'+j)).flat())
 assert.equal(PERSONALITY_STAR_AXES.filter(a=>a.main).length,16)
 for(let group=0;group<4;group++)assert.equal(PERSONALITY_STAR_AXES.filter(a=>a.group===group).length,12)
 for(const [id,key,dimension,min,max,reverse,count] of expected){
  const axis=PERSONALITY_STAR_AXES.find(a=>a.id===id)
  assert.deepEqual([axis.key,axis.dimension,axis.min,axis.max,axis.reverse,axis.status],[key,dimension,min,max,reverse,'registered'])
  assert.deepEqual(axis.pins,Object.values(nativePins[key]))
  assert.deepEqual(axis.pins.map(p=>p.locale),['en','ru'])
  assert.ok(axis.pins.every(p=>p.questionCount===count&&getDefinitionById(p.id).questions.length===count))
 }
 const historicalDers=PERSONALITY_ASSESSMENT_V13_MODULES.flatMap(m=>m.lessons.flatMap(l=>l.tests)).find(s=>s.definitionKey==='ders-16')
 assert.notEqual(historicalDers.registryStatus,'registered-reference')
 assert.deepEqual(historicalDers.pins,[])
 assert.ok(PERSONALITY_STAR_AXES.filter(a=>['mlq-10','sccs-12','bessi-96-self'].includes(a.key)).every(a=>a.status!=='registered'&&a.pins.length===0))
 const empty=project([], 'en')
 assert.equal(starGeometry(empty).complete,false)
 assert.equal(starGeometry(empty).points.filter(p=>p.point).length,0)
})

test('actual native scorers drive both language stars with exact raw values and truthful display polarity',()=>{
 for(const d of definitions)for(const position of [0,0.5,1]){
  const result=scored(d,position)
  assert.equal(verifiedHistoryResult(result),true,d.key+'/'+d.instrumentLocale)
  const axes=project([result],d.instrumentLocale,{courseResultIds:new Set([result.id])})
  for(const [id,key,dimension,min,max,reverse] of expected.filter(row=>row[1]===d.key)){
   const axis=axes.find(a=>a.id===id),actual=result.dimensions.find(x=>x.key===dimension)
   assert.equal(actual.value,min+(max-min)*position)
   assert.equal(axis.value,100*(reverse?1-position:position))
   assert.deepEqual(axis.raw,{value:actual.value,min,max,label:actual.sourceConstruct||dimension})
   assert.deepEqual(axis.source,{id:result.id,date:result.measurementAt,locale:d.instrumentLocale,key:dimension,origin:'course'})
   assert.equal(axis.populationMean,null)
   assert.equal(axis.personalMean,null)
   assert.equal(axis.reference,50,'The midpoint remains a range marker, not an invented norm')
  }
  const geometry=starGeometry(axes)
  assert.equal(geometry.complete,false)
  assert.equal(geometry.points.filter(p=>p.point!==null).length,expected.filter(row=>row[1]===d.key).length)
 }
 const obstruction=PERSONALITY_STAR_AXES.find(a=>a.dimension==='resources.vq.obstruction')
 assert.equal(obstruction.reverse,false,'Outward obstruction means more obstruction, as the label states')
 assert.match(obstruction.label.en,/Obstruction/)
 for(const key of keys){
  const en=definitions.find(d=>d.key===key&&d.instrumentLocale==='en'),ru=definitions.find(d=>d.key===key&&d.instrumentLocale==='ru')
  const older=scored(en,0,{measurementAt:'2026-12-12T12:00:00.000Z'}),latest=scored(ru,1)
  for(const axis of project([older,latest],'all').filter(a=>a.key===key)){
   assert.equal(axis.source.locale,'ru')
   assert.equal(axis.meanCount,0,'Different language editions are not averaged')
   assert.equal(axis.populationMean,null)
  }
  assert.ok(project([latest],'en').filter(a=>a.key===key).every(a=>a.value===null))
 }
})

test('native rays reject wrong owners and altered latest provenance without inventing or reviving a score',()=>{
 for(const d of definitions){
  const valid=scored(d),older=scored(d,0,{id:'older-'+d.id,measurementAt:'2026-12-13T12:00:00.000Z'})
  const rays=rows=>project(rows,d.instrumentLocale).filter(a=>a.key===d.key)
  assert.ok(rays([valid]).every(a=>a.value===50))
  assert.ok(rays([{...valid,accountId:'someone-else'}]).every(a=>a.value===null))
  for(const patch of [
   {definitionId:'wrong'}, {definitionVersion:'v9'}, {contentHash:'sha256:'+'0'.repeat(64)},
   {translationVersion:'unreviewed'}, {scoringVersion:'v9'},
   {dimensions:valid.dimensions.map(x=>({...x,value:x.max+1}))},
   {dimensions:valid.dimensions.map(x=>({...x,min:x.min-1}))},
   {dimensions:valid.dimensions.map(x=>({...x,key:'wrong.'+x.key}))},
  ])assert.ok(rays([older,{...valid,...patch}]).every(a=>a.value===null),d.key+'/'+Object.keys(patch)[0])
  assert.ok(project([valid],d.instrumentLocale,{verify:()=>false}).filter(a=>a.key===d.key).every(a=>a.value===null))
 }
})

test('native star links use actual localized account admission, exact question counts and English source publication',()=>{
 const entries=entriesFor()
 for(const d of definitions){
  const axes=PERSONALITY_STAR_AXES.filter(a=>a.key===d.key)
  const entry=entries[d.instrumentLocale].find(e=>e.key===d.key)
  assert.equal(entry.definition,d)
  for(const axis of axes){
   const href='/'+d.instrumentLocale+'/app/daybook/self-discovery?version=13&lesson='+axis.lesson+'&phase=practice'
   assert.equal(personalityStarAssessmentHref(axis,d.instrumentLocale,entries),href)
   for(const patch of [
    {selectable:false},{free:false},{rightsStatus:'review'},{managedSafety:true},
    {explicitOptIn:false},{guestEligible:true},{starterEligible:true},
    {definition:{...d,contentHash:'wrong'}},{definition:{...d,translationVersion:'wrong'}},
    {definition:{...d,questions:d.questions.slice(1)}},
   ])assert.equal(personalityStarAssessmentHref(axis,d.instrumentLocale,{[d.instrumentLocale]:[{...entry,...patch}]}),null)
   assert.equal(personalityStarAssessmentHref(axis,'es',entries),null,'No unreviewed Spanish edition is invented')
   assert.equal(personalityStarAssessmentHref(axis,d.instrumentLocale,entriesFor([])),null)
   if(d.instrumentLocale==='ru'){
    const english=nativePins[d.key].en.id
    for(const state of ['absent','retired','changed-hash','changed-payload']){
     const unavailable=sourceRows.flatMap(r=>{
      if(r.id!==english)return [r]
      if(state==='absent')return []
      if(state==='retired')return [{...r,status:'retired'}]
      if(state==='changed-hash')return [{...r,content_hash:'sha256:'+'0'.repeat(64)}]
      return [{...r,definition:{...r.definition,instructions:'changed source'}}]
     })
     assert.equal(personalityStarAssessmentHref(axis,'ru',entriesFor(unavailable)),null,state+' source')
    }
   }
  }
 }
})
