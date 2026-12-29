import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_PROFILE_AXES} from '../lib/coaching/coach-profile-intake.mjs'
import {INNER_VECTOR_ITEMS,OUTER_VECTOR_ITEMS,emptyDevelopmentVectors,
 normalizeDevelopmentVectors,toVectorDraft,fromVectorDraft,ratingsFromCoachProtocol,coachVectorSummary
} from '../lib/profile/development-vectors.mjs'
const time='2026-11-22T17:00:00.000Z'
test('exactly two disjoint canonical eight-item tracks',()=>{
 assert.deepEqual(INNER_VECTOR_ITEMS.map(x=>x.id),COACH_PROFILE_AXES.map(x=>x.id))
 assert.equal(INNER_VECTOR_ITEMS.length,8)
 assert.equal(OUTER_VECTOR_ITEMS.length,8)
 assert.equal(new Set([...INNER_VECTOR_ITEMS,...OUTER_VECTOR_ITEMS].map(x=>x.id)).size,16)
})
test('no invented ratings and explicit focus',()=>{
 const x=normalizeDevelopmentVectors(emptyDevelopmentVectors())
 assert.deepEqual(x.inner.ratings,{})
 assert.deepEqual(x.outer.ratings,{})
 assert.equal(x.inner.focusId,null)
})
test('invalid numeric values, unknown IDs and fake provenance are blocked',()=>{
 for(const n of [-1,11,1.5,'6',null]){
  const x=emptyDevelopmentVectors()
  x.inner.ratings.anchor={current:n,desired:8,source:'self',recordedAt:time}
  assert.equal(normalizeDevelopmentVectors(x),null)
 }
 const wrong=emptyDevelopmentVectors()
 wrong.outer.ratings.anchor={current:2,desired:8,source:'self',recordedAt:time}
 assert.equal(normalizeDevelopmentVectors(wrong),null)
 const fake=emptyDevelopmentVectors()
 fake.inner.ratings.anchor={current:2,desired:8,source:'AI',recordedAt:time}
 assert.equal(normalizeDevelopmentVectors(fake),null)
})
test('half-completed draft blocks save without fabricating missing values',()=>{
 const draft=toVectorDraft(emptyDevelopmentVectors())
 draft.inner.ratings.anchor={current:'2',desired:''}
 assert.equal(fromVectorDraft(draft),null)
 draft.inner.ratings.anchor.desired='9'
 const x=fromVectorDraft(draft,{now:time,touched:{'inner:anchor':true}})
 assert.equal(x.inner.ratings.anchor.current,2)
 assert.equal(x.inner.ratings.anchor.desired,9)
 assert.equal(x.inner.ratings.anchor.source,'self')
})
test('saved client-reviewed coach profile is importable only in canonical order',()=>{
 const p={completedAt:time,profileCheckin:{version:'hh-coach-profile-intake-v1',ratings:[
  {axis:'anchor',kind:'rated',current:2,desired:8},{axis:'connection',kind:'skipped'}]}}
 assert.equal(ratingsFromCoachProtocol(p).anchor.source,'coach')
 assert.equal(ratingsFromCoachProtocol(p).connection,undefined)
 p.profileCheckin.ratings[0].axis='love'
 assert.equal(ratingsFromCoachProtocol(p),null)
})
test('coach handoff includes only saved owner scores and no omitted axes',()=>{
 const x=emptyDevelopmentVectors()
 x.inner.focusId='anchor'
 x.inner.ratings.anchor={current:2,desired:9,source:'self',recordedAt:time}
 assert.match(coachVectorSummary(x,'ru','inner'),/Опора: 2 → 9/)
 assert.doesNotMatch(coachVectorSummary(x,'ru','inner'),/Связь:/)
 assert.equal(coachVectorSummary(emptyDevelopmentVectors(),'ru','inner'),'')
})

test('reviewed sparse v2 protocol imports only user-confirmed complete meaning-axis scores',()=>{
 const record={provenance:'client_reviewed_dialogue',
  completedAt:'2026-11-22T19:00:00.000Z',
  profileCheckin:{version:'hh-coach-profile-intake-v2',completed:false,ratings:[
   {axis:'recognition',kind:'rated',current:0,desired:9,quote:'0 9'},
   {axis:'freedom',kind:'skipped',current:null,desired:null,quote:'skip'},
   {axis:'anchor',kind:'partial',current:null,desired:8,quote:'8'},
   {axis:'dignity',kind:'rated',current:4,desired:7,quote:'4 7'}
  ]}}
 const score=ratingsFromCoachProtocol(record)
 assert.deepEqual(Object.keys(score),['recognition','dignity'])
 assert.equal(score.recognition.current,'0')
 assert.equal(score.dignity.desired,'7')
 assert.equal(score.recognition.recordedAt,record.completedAt)
 assert.equal(score.anchor,undefined,'missing other half is never invented')
})
test('v2 archive provenance, timestamps, unique IDs and exact ratings fail closed',()=>{
 const record={provenance:'client_reviewed_dialogue',
  completedAt:'2026-11-22T19:00:00.000Z',
  profileCheckin:{version:'hh-coach-profile-intake-v2',completed:false,
   ratings:[{axis:'love',kind:'rated',current:3,desired:8,quote:'3 8'}]}}
 assert.equal(ratingsFromCoachProtocol({...record,provenance:'ai_only'}),null)
 assert.equal(ratingsFromCoachProtocol({...record,completedAt:'not a date'}),null)
 assert.equal(ratingsFromCoachProtocol({...record,profileCheckin:{...record.profileCheckin,completed:true}}),null)
 assert.equal(ratingsFromCoachProtocol({...record,profileCheckin:{...record.profileCheckin,
  ratings:[record.profileCheckin.ratings[0],record.profileCheckin.ratings[0]]}}),null)
 assert.equal(ratingsFromCoachProtocol({...record,profileCheckin:{...record.profileCheckin,
  ratings:[{axis:'wrong',kind:'rated',current:3,desired:8}]}}),null)
 assert.equal(ratingsFromCoachProtocol({...record,profileCheckin:{...record.profileCheckin,
  ratings:[{axis:'love',kind:'rated',current:-1,desired:8}]}}),null)
 assert.equal(ratingsFromCoachProtocol({...record,profileCheckin:{...record.profileCheckin,
  ratings:[{axis:'love',kind:'partial',current:null,desired:12}]}}),null)
})

test('both coach protocol editions require an actual, timezone-bound completion date; no invented import timestamp',()=>{
 for(const version of ['hh-coach-profile-intake-v1','hh-coach-profile-intake-v2']){
  const base={provenance:'client_reviewed_dialogue',profileCheckin:{version,completed:false,ratings:[{axis:'anchor',kind:'rated',current:0,desired:8,quote:'0 8'}]}}
  for(const completedAt of [undefined,null,'','not a date','2026-02-30T17:00:00Z','2026-11-22T24:00:00Z','2026-11-22T17:00:00','2026-11-22T17:00:00+99:00']){
   assert.equal(ratingsFromCoachProtocol({...base,completedAt}),null,version+' '+completedAt)
  }
  for(const completedAt of ['2026-11-22T17:00:00.000Z','2026-11-22T12:00:00-05:00','2026-11-22T18:30:00+01:30']){
   const imported=ratingsFromCoachProtocol({...base,completedAt})
   assert.deepEqual(imported.anchor,{current:'0',desired:'8',source:'coach',recordedAt:time})
  }
 }
})

test('stored and posted vector ratings reject malformed civil dates and timezone-free instants',()=>{
 const invalid=[undefined,null,'','2026-02-30T17:00:00Z','2025-02-29T17:00:00Z','2026-11-22T24:00:00Z','2026-11-22T17:00:00','2026-11-22T17:00:00+99:00','2026-11-22T17:00:00Z extra']
 for(const track of ['inner','outer'])for(const source of ['self','coach']){
  const id=track==='inner'?'anchor':'body_health'
  for(const recordedAt of invalid){
   const x=emptyDevelopmentVectors();x[track].ratings[id]={current:0,desired:8,source,recordedAt}
   assert.equal(normalizeDevelopmentVectors(x),null,track+' '+source+' '+recordedAt)
  }
  for(const recordedAt of ['2026-11-22T17:00:00Z','2026-11-22T12:00:00-05:00','2026-11-22T18:30:00+01:30']){
   const x=emptyDevelopmentVectors();x[track].ratings[id]={current:0,desired:8,source,recordedAt}
   assert.deepEqual(normalizeDevelopmentVectors(x)[track].ratings[id],{current:0,desired:8,source,recordedAt:time})
  }
 }
})

test('untouched imported or existing ratings must have their actual date rather than save time',()=>{
 for(const track of ['inner','outer'])for(const source of ['self','coach']){
  const id=track==='inner'?'anchor':'body_health'
  for(const recordedAt of [undefined,null,'','2026-02-30T17:00:00Z','2026-11-22T17:00:00']){
   const d=toVectorDraft(emptyDevelopmentVectors());d[track].ratings[id]={current:'0',desired:'8',source,recordedAt}
   assert.equal(fromVectorDraft(d,{now:time}),null,track+' '+source+' '+recordedAt)
  }
  const d=toVectorDraft(emptyDevelopmentVectors());d[track].ratings[id]={current:'0',desired:'8',source,recordedAt:'2026-11-22T12:00:00-05:00'}
  assert.deepEqual(fromVectorDraft(d,{now:'2026-12-29T00:00:00Z'})[track].ratings[id],{current:0,desired:8,source,recordedAt:time})
  // A genuinely edited value gets the edit/save instant and self provenance.
  d[track].ratings[id].recordedAt=undefined
  assert.deepEqual(fromVectorDraft(d,{now:time,touched:{[track+':'+id]:true}})[track].ratings[id],{current:0,desired:8,source:'self',recordedAt:time})
 }
})
