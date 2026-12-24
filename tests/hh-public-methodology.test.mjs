import test from 'node:test'
import assert from 'node:assert/strict'
import {publicMethodologySeed,isPublishablePublicMethodology,buildPublicMethodologyContext,publicMethodologyDeclaration,createPublicMethodologyHandler,PUBLIC_METHODOLOGY_TOOL} from '../lib/coaching/hh-public-methodology.mjs'
const scope={program:'clarity',courseSessionId:'clarity_day_1',locale:'en'}
const call=(id,args,name=PUBLIC_METHODOLOGY_TOOL)=>({id,args,name})
test('eight scoped public methods have three translations; no cross-topic access',()=>{
 const seed=publicMethodologySeed();assert.equal(seed.fields.length,8);assert.ok(isPublishablePublicMethodology(seed))
 for(const field of seed.fields)for(const locale of ['en','ru','es']){
  const program=field.stageId.startsWith('anti_stress')?'anti-stress':field.stageId.startsWith('clarity')?'clarity':'acquaintance'
  const ctx=buildPublicMethodologyContext(seed,{program,courseSessionId:field.stageId,locale});assert.equal(ctx.method.id,field.id);assert.equal(ctx.method.guidance,field.question[locale])
 }
 assert.equal(buildPublicMethodologyContext(seed,{...scope,program:'anti-stress'}),null)
 assert.equal(buildPublicMethodologyContext(seed,{...scope,courseSessionId:'acquaintance'}),null)
 assert.equal(buildPublicMethodologyContext(seed,{...scope,locale:'other'}),null)
 assert.equal(buildPublicMethodologyContext({...seed,releaseId:'private'},scope),null)
})
test('context pins a published revision; later editor changes cannot mutate active connection',()=>{
 const seed=publicMethodologySeed(),old=buildPublicMethodologyContext(seed,scope)
 seed.templateVersion='studio-2';seed.fields.find(f=>f.id==='values').question.en='Updated public method'
 const next=buildPublicMethodologyContext(seed,scope);assert.notEqual(old.method.guidance,next.method.guidance);assert.equal(next.version,'studio-2')
 assert.ok(Object.isFrozen(old.method));assert.deepEqual(publicMethodologyDeclaration(old).parameters.properties.methodId.enum,['values'])
 seed.fields.find(f=>f.id==='values').question.en='x'.repeat(1001);assert.equal(buildPublicMethodologyContext(seed,scope),null);assert.equal(isPublishablePublicMethodology(seed),false)
})
test('tool preserves call IDs and denies injection, unknown and cross-session methods without echo',()=>{
 const ctx=buildPublicMethodologyContext(publicMethodologySeed(),scope),handler=createPublicMethodologyHandler(ctx)
 const wire=handler({functionCalls:[call('a',{methodId:'values'}),call('b',{methodId:'grounding'}),call('c',{methodId:'values',query:'private details'})]})
 assert.deepEqual(wire.toolResponse.functionResponses[0],{id:'a',name:PUBLIC_METHODOLOGY_TOOL,response:{available:true,version:ctx.version,method:ctx.method}})
 for(const row of wire.toolResponse.functionResponses.slice(1))assert.deepEqual(row.response,{available:false})
 assert.throws(()=>handler({functionCalls:[call('a',{methodId:'values'})]}),/INVALID/)
 assert.throws(()=>handler({functionCalls:[call('z',{},'query_database')]}),/INVALID/)
 assert.throws(()=>handler({functionCalls:[call('x',{}),call('x',{})]}),/INVALID/)
 for(let i=0;i<9;i++)handler({functionCalls:[call('n'+i,{methodId:'values'})]})
 assert.throws(()=>handler({functionCalls:[call('last',{methodId:'values'})]}),/LIMIT/)
})
