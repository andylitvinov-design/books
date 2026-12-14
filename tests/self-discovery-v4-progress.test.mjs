import test from 'node:test'
import assert from 'node:assert/strict'
import {SELF_DISCOVERY_V4_CATALOG,discoveryV4Href,discoveryV4SourceQuery} from '../lib/app/self-discovery-v4-catalog.mjs'
import {SELF_DISCOVERY_V4} from '../lib/app/self-discovery-v4.mjs'
import {v4Steps,v4Initial,v4Valid,v4Draft,v4Decode,v4Latest,v4Progress,v4Eligible,v4Result,v4Applicable,v4Move,v4Choose,v4AnswerValid} from '../lib/app/self-discovery-v4-progress.mjs'
import {discoveryNavigation} from '../lib/app/self-discovery-themes.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
const id='9b825a31-39a8-469f-a990-9f7c6de768b2',runId='f2676fb1-3c7b-4846-b16a-6d65ee034791',resultId='dca583d0-8dc2-4f51-9ba8-dbc56c12842e'
test('V6: all 16 independent lessons, 48 exercises, localized questions and private cursor',()=>{
 assert.equal(SELF_DISCOVERY_V4.length,16);assert.equal(new Set(SELF_DISCOVERY_V4.map(r=>r.id)).size,16)
 assert.equal(new Set(SELF_DISCOVERY_V4.map(r=>r.primary.key)).size,16)
 for(const row of SELF_DISCOVERY_V4){
  assert.equal(row.stages.length,3);assert.equal(row.id,SELF_DISCOVERY_V4_CATALOG[row.number-1].id)
  assert.deepEqual(row.stages[2].keys,[row.primary.key]);assert.ok(row.stages[1].questions.some(q=>q.id==='practice'))
  const steps=v4Steps(row);assert.equal(new Set(steps.map(s=>s.id)).size,steps.length)
  for(const locale of ['en','ru','es']){
   let state=v4Initial(row,locale);assert.ok(row.intro[locale]&&row.insight[locale])
   for(const [index,s] of steps.entries()){
    if(s.kind==='test'){state={...state,cursor:index+1};continue}
    assert.ok(s.question.prompt[locale]);if(s.question.options)assert.ok(s.question.options.every(o=>o[locale]))
    state=v4Move(row,state,s,v4Applicable(s.question,state.answers)?s.question.options?[0]:'sample':null,index+1)
    assert.ok(v4Valid(row,state))
   }
   state={...state,finished:true,cursor:steps.length,insight:{observation:'sample',action:'next'}}
   const entry={...v4Draft({row,state,id,timezone:'UTC',localDay:'2026-12-04'}),revision:1}
   assert.ok(v4Valid(row,state));assert.deepEqual(v4Decode(entry,row),state);assert.deepEqual(v4Latest([entry],row).state,state)
   assert.equal(discoveryNavigation(new URLSearchParams(discoveryV4SourceQuery(row.id,locale)),locale==='es'?'en':locale).practiceHref,discoveryV4Href(locale,row.id))
  }
 }
})
test('skips, exclusivity, dependency changes and unrelated results never create test evidence',()=>{
 const row=SELF_DISCOVERY_V4[0],steps=v4Steps(row),region=steps[0],q=region.question
 assert.deepEqual(v4Choose(q,[0,2],9),[9]);assert.deepEqual(v4Choose(q,[9],0),[0]);assert.equal(v4AnswerValid(q,[9,0]),false)
 let state=v4Initial(row,'en')
 state=v4Move(row,state,region,[0],1);state=v4Move(row,state,steps[1],[0],2)
 state=v4Move(row,state,region,[9],1);assert.equal(state.answers[steps[1].id],null)
 for(const s of steps.filter(s=>s.kind==='question'&&s.stage<3))state=v4Move(row,state,s,null,0)
 state.cursor=steps.findIndex(s=>s.kind==='test')
 state.test={key:row.primary.key,definitionVersion:row.primary.version,definitionId:'definition',instrumentLocale:'en',runId}
 assert.deepEqual(v4Progress(row,state).completed,[])
 const result={id:resultId,runId,definitionId:'definition',definitionKey:state.test.key,definitionVersion:state.test.definitionVersion,instrumentLocale:'en'}
 assert.equal(v4Result(state,[{...result,runId:id}],()=>true),null);assert.equal(v4Result(state,[{...result,definitionVersion:'wrong'}],()=>true),null);assert.equal(v4Result(state,[result],()=>false),null);assert.deepEqual(v4Result(state,[result],()=>true),result)
 assert.equal(v4Valid(row,{...state,finished:true,cursor:steps.length}),false)
 assert.ok(v4Valid(row,{...state,finished:true,cursor:steps.length,test:{...state.test,resultId}}))
 const option={key:state.test.key,free:true,selectable:true,rightsStatus:'cleared',durationMinutes:2,definition:{id:'definition',key:state.test.key,version:row.primary.version,questions:Array.from({length:row.primary.count},()=>({})),instrumentLocale:'en'}}
 assert.deepEqual(v4Eligible(row,[option],'en'),[option]);assert.deepEqual(v4Eligible(row,[option],'es'),[option]);assert.deepEqual(v4Eligible(row,[option],'ru'),[]);assert.deepEqual(v4Eligible(row,[{...option,free:false}],'en'),[])
})
test('V6 main instruments resolve from existing catalogue; no unauthorized fallback or altered version',()=>{
 for(const locale of ['en','ru','es']){
  const entries=buildExplorerEntries({locale,audience:'account'})
  for(const row of SELF_DISCOVERY_V4){
   assert.ok(entries.some(e=>e.key===row.primary.key),row.primary.key+' '+locale)
   for(const e of v4Eligible(row,entries,locale)){assert.equal(e.definition.version,row.primary.version);assert.equal(e.definition.questions.length,row.primary.count);assert.equal(e.rightsStatus,'cleared');assert.equal(e.free,true);assert.equal(e.selectable,true)}
  }
 }
})
