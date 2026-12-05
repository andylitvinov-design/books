import test from 'node:test'
import assert from 'node:assert/strict'
import {registeredCourseSchema,registeredCourseStages} from '../lib/coaching/course-template-view.mjs'

const copy=stem=>({en:stem+' EN',ru:stem+' RU',es:stem+' ES'})
const fixture=(sessionId='new_lesson',releaseId='')=>{
 const options={sessionId,schemaVersion:'v1',releaseId,locale:'ru'}
 const stages=[{id:'contact',start:0,end:1},{id:'practice',start:1,end:2},{id:'review',start:2,end:3}]
 const field=(id,stageId)=>({id,questionId:id,stageId,label:copy(id),question:copy('ask '+id)})
 const schema={checkpoints:[{id:'anchor',progressStage:'practice',kind:'choice',requiresConsent:true},{id:'outcome',progressStage:'review',kind:'rating'}]}
 const template={sessionId,schemaVersion:'v1',releaseId,templateVersion:'edition2',programType:'coaching',
  stages:stages.map(s=>({id:s.id,label:copy(s.id)})),fields:[...(releaseId?[field('opening','contact')]:[]),field('anchor','practice'),field('outcome','review')]}
 return {options,stages,schema,template}
}

test('arbitrary authored course IDs and all locales preserve domain evidence and timing',()=>{
 for(const sessionId of ['new_lesson_a','new_lesson_b'])for(const locale of ['en','ru','es']){
  const {options,stages,schema,template}=fixture(sessionId)
  const projected=registeredCourseSchema(template,schema,{...options,locale})
  assert.equal(projected.templateVersion,'edition2')
  assert.deepEqual(projected.checkpoints.map(f=>f.id),['anchor','outcome'])
  assert.equal(projected.checkpoints[0].requiresConsent,true)
  assert.equal(projected.checkpoints[1].kind,'rating')
  assert.equal(projected.checkpoints[0].label,template.fields[0].label[locale])
  assert.deepEqual(registeredCourseStages(template,stages,locale).map(({label,...stage})=>stage),stages)
 }
})

test('invalid stage order, duplicate stages, missing and blank localized labels fail closed',()=>{
 const {stages,template}=fixture()
 for(const bad of [null,{...template,stages:null},{...template,stages:[]},
  {...template,stages:[template.stages[0],template.stages[0],template.stages[2]]},
  {...template,stages:[template.stages[1],template.stages[0],template.stages[2]]},
  {...template,stages:[null,...template.stages.slice(1)]},
  {...template,stages:[{...template.stages[0],label:{ru:'  '}},...template.stages.slice(1)]}]){
  assert.equal(registeredCourseStages(bad,stages,'ru'),null)
 }
 assert.equal(registeredCourseStages(template,[stages[0],stages[0],stages[2]],'ru'),null)
})

test('wrong session/version, missing field, duplicate field or orphan stage never yields a course schema',()=>{
 const {options,schema,template}=fixture()
 const [first,last]=template.fields
 for(const bad of [null,{...template,sessionId:'other'},{...template,schemaVersion:'other'},
  {...template,fields:null},{...template,fields:[null,last]},{...template,fields:[first]},
  {...template,fields:[first,first,last]},{...template,fields:[{...first,stageId:'missing'},last]},
  {...template,fields:[{...first,stageId:'review'},last]},
  {...template,fields:[{...first,questionId:'other'},last]},
  {...template,fields:[{...first,question:{ru:'   '}},last]},
  {...template,stages:[template.stages[0],template.stages[0],template.stages[2]]}]){
  assert.equal(registeredCourseSchema(bad,schema,options),null)
 }
 assert.equal(registeredCourseSchema(template,{checkpoints:[schema.checkpoints[0],schema.checkpoints[0]]},options),null)
})

test('Clarity opening rows remain separate from thematic evidence but must be unique and well formed',()=>{
 const {options,schema,template}=fixture('clarity_day_1','release1')
 const [opening,...fields]=template.fields
 assert.deepEqual(registeredCourseSchema(template,schema,options).checkpoints.map(f=>f.id),['anchor','outcome'])
 for(const bad of [[opening,opening,...fields],[{...opening,questionId:'foreign'},...fields],
  [{...opening,label:{ru:' '}},...fields]]){
  assert.equal(registeredCourseSchema({...template,fields:bad},schema,options),null)
 }
})

test('an intentionally archived historical field remains optional without changing the surviving evidence',()=>{
 const {options,schema,template}=fixture()
 const historical={checkpoints:[...schema.checkpoints,{id:'old',archived:true,progressStage:'review'}]}
 assert.deepEqual(registeredCourseSchema(template,historical,options).checkpoints.map(f=>f.id),['anchor','outcome'])
})
