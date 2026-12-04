import test from 'node:test'
import assert from 'node:assert/strict'
import {SELF_DISCOVERY_V4_CATALOG,discoveryV4Href,discoveryV4SourceQuery} from '../lib/app/self-discovery-v4-catalog.mjs'
import {SELF_DISCOVERY_V4} from '../lib/app/self-discovery-v4.mjs'
import {v4Steps,v4Initial,v4Valid,v4Draft,v4Decode,v4Latest,v4Progress,v4Eligible,v4Result} from '../lib/app/self-discovery-v4-progress.mjs'
import {discoveryNavigation} from '../lib/app/self-discovery-themes.mjs'
const id='9b825a31-39a8-469f-a990-9f7c6de768b2',runId='f2676fb1-3c7b-4846-b16a-6d65ee034791',resultId='dca583d0-8dc2-4f51-9ba8-dbc56c12842e'
test('V4: 16 lessons, 3 distinct stages, localized authored questions and exact private cursor',()=>{
 assert.equal(SELF_DISCOVERY_V4.length,16);assert.equal(new Set(SELF_DISCOVERY_V4.map(r=>r.id)).size,16)
 for(const row of SELF_DISCOVERY_V4){
  assert.equal(row.stages.length,3);assert.equal(row.id,SELF_DISCOVERY_V4_CATALOG[row.number-1].id)
  const steps=v4Steps(row);assert.equal(new Set(steps.map(s=>s.id)).size,steps.length)
  for(const locale of ['en','ru','es']){
   const state=v4Initial(row,locale)
   for(const s of steps.filter(s=>s.kind==='question')){assert.ok(s.question.prompt[locale]);if(s.question.options)assert.ok(s.question.options.every(o=>o[locale]));state.answers[s.id]=s.question.options?[0]:null}
   state.cursor=steps.length;state.finished=true
   const entry={...v4Draft({row,state,id,timezone:'UTC',localDay:'2026-12-04'}),revision:1}
   assert.ok(v4Valid(row,state));assert.deepEqual(v4Decode(entry,row),state);assert.deepEqual(v4Latest([entry],row).state,state)
   assert.equal(discoveryNavigation(new URLSearchParams(discoveryV4SourceQuery(row.id,locale)),locale==='es'?'en':locale).practiceHref,discoveryV4Href(locale,row.id))
  }
 }
})
test('skips and unrelated results do not create test evidence',()=>{
 const row=SELF_DISCOVERY_V4.find(r=>r.stages[2].keys.length),state=v4Initial(row,'en'),steps=v4Steps(row)
 for(const s of steps.filter(s=>s.kind==='question'&&s.stage<3))state.answers[s.id]=null
 state.cursor=steps.findIndex(s=>s.kind==='test')
 state.test={key:row.stages[2].keys[0],definitionId:'definition',instrumentLocale:'en',runId}
 assert.deepEqual(v4Progress(row,state).completed,[])
 const result={id:resultId,runId,definitionId:'definition',definitionKey:state.test.key,instrumentLocale:'en'}
 assert.equal(v4Result(state,[{...result,runId:id}],()=>true),null);assert.equal(v4Result(state,[result],()=>false),null);assert.deepEqual(v4Result(state,[result],()=>true),result)
 assert.equal(v4Valid(row,{...state,finished:true,cursor:steps.length}),false)
 assert.ok(v4Valid(row,{...state,finished:true,cursor:steps.length,test:{...state.test,resultId}}))
 const option={key:state.test.key,free:true,selectable:true,rightsStatus:'cleared',durationMinutes:2,definition:{id:'definition',key:state.test.key,instrumentLocale:'en'}}
 assert.deepEqual(v4Eligible(row,[option],'en'),[option]);assert.deepEqual(v4Eligible(row,[option],'ru'),[]);assert.deepEqual(v4Eligible(row,[{...option,free:false}],'en'),[])
})
