import {previewRegisteredMenuEntry} from '../lib/coaching/my-coach-course-menu.mjs'
import {smartStartCatalog} from '../lib/coaching/smart-start-guide.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import {prepareStudioRehearsal,runStudioRehearsal} from '../lib/app/studio-director-rehearsal.mjs'
import {compileStandardScenario} from '../lib/coaching/standard-scenario-contract.mjs'
import {standardScenarioCandidateTemplate} from '../lib/coaching/protocol-template-seed.mjs'
import {standardScenarioTopic} from '../lib/coaching/standard-scenario-public.mjs'
import {resolveCoachDialogueCourseContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
const loc=x=>({ru:'RU '+x,en:'EN '+x,es:'ES '+x})
function fixture(locale){
 const key=randomBytes(32),id=randomUUID(),actor={id,claims:{sub:id,session_id:randomUUID()}}
 const source={slug:'fresh_director',edition:1,published:false,title:loc('Title'),description:loc('Description'),
  stages:['situation','method','insight','support','integration'].map(id=>({id,label:loc(id),
    fields:[{key:id,label:loc(id),question:loc('Question '+id)}]}))}
 const row=compileStandardScenario(source),payload=standardScenarioCandidateTemplate(row)
 const release={source,slug:source.slug,source_id:randomUUID(),review_id:randomUUID(),release_id:randomUUID(),
  owner_id:id,session_id:row.id,template_version:payload.templateVersion,revision:2}
 const head={...release,revision:4,active_release_id:release.release_id}
 const db={async query(sql,args){
  assert.match(sql,/^select /)
  if(sql.includes('protocol_templates'))return {rows:[{version:payload.templateVersion,payload}]}
  if(!args.includes(id))return {rows:[]}
  return {rows:[sql.includes('studio_scenario_heads')?head:release]}
 }}
 const selection={slug:source.slug,releaseId:release.release_id,revision:2,activeRevision:4,sessionId:row.id,
  templateVersion:payload.templateVersion,locale,personaId:'mira'}
 return {db,actor,key,selection,head,payload,source}
}
for(const locale of ['en','ru'])test('new Studio ID runs through the owner Director without static publication '+locale,async()=>{
 const {db,actor,key,selection,head,payload,source}=fixture(locale)
 assert.equal(standardScenarioTopic(selection.sessionId),null)
 const receipt=await prepareStudioRehearsal(db,actor,selection,key)
 const run=(patch={},proof=receipt,owner=actor)=>runStudioRehearsal(db,owner,{...selection,...patch},key,proof)
 const result=await run()
 assert.equal(result.admitted,false)
 assert.deepEqual(result.discovery,{title:source.title[locale],duration:locale==='ru'?'20 мин':'20 min',
  category:locale==='ru'?'Символические и тематические сессии':'Symbolic and thematic sessions'})
 const entry=previewRegisteredMenuEntry(locale,{...source,id:selection.sessionId,href:'/forged',price:'Free',program:{amount:0}})
 assert.equal(entry.href,null)
 assert.equal(entry.sessions[0].href,null)
 assert.equal(entry.program,null)
 assert.equal(entry.priceLabel,null)
 assert.equal(previewRegisteredMenuEntry('es',source),null)
 assert.ok(!smartStartCatalog(locale,selection.personaId,selection.sessionId,{nativeOwner:true}).choices.some(row=>row.sessionId===selection.sessionId))
 assert.equal(result.question,source.stages[0].fields[0].question[locale])
 assert.deepEqual(await run(),result)
 assert.equal(standardScenarioTopic(selection.sessionId),null)
 assert.throws(()=>resolveCoachDialogueCourseContract(selection.sessionId,locale,payload.schemaVersion,null,payload),/THEMATIC_CONVERSATION_VERSION_INVALID/)
 for(const patch of [{personaId:'max'},{locale:locale==='en'?'ru':'en'},{locale:'es'},{activeRevision:3},{revision:1},
   {releaseId:randomUUID()},{sessionId:'module_other_v1'},{templateVersion:'old'}])await assert.rejects(run(patch))
 await assert.rejects(run({},{...receipt,runId:randomUUID()}))
 await assert.rejects(run({},receipt,{...actor,claims:{...actor.claims,session_id:randomUUID()}}))
 const id=randomUUID()
 await assert.rejects(run({},receipt,{id,claims:{sub:id,session_id:actor.claims.session_id}}))
 head.active_release_id=null
 await assert.rejects(run())
 head.active_release_id=selection.releaseId;head.revision+=2
 await assert.rejects(run())
 await assert.rejects(run({activeRevision:head.revision}))
 head.revision=4;payload.fields[0].question.en='altered'
 await assert.rejects(run())
})

test('owner action validates access and exact inputs before it prepares or executes a rehearsal',async()=>{
 const {readFileSync}=await import('node:fs')
 const actions=readFileSync(new URL('../app/admin/my-coach/scenarios/release-actions.js',import.meta.url),'utf8')
 const code=actions.slice(actions.indexOf('const rehearsalKeys=')).replace('export async','async').replaceAll('await import(','await load(')
 const {db,actor,key,selection}=fixture('en')
 let authorized=false,loads=0
 const access=async(mode,fn)=>{assert.equal(mode,'read');return fn(db,actor)}
 const load=async path=>{
  if(path.endsWith('/practitioner-access.js'))return {verifiedCoachingQuotaOwner:who=>who===actor&&authorized}
  assert.equal(path,'@/lib/app/studio-director-rehearsal.mjs')
  loads++
  return {prepareStudioRehearsal,runStudioRehearsal}
 }
 const keys=(obj,want)=>Object.keys(obj).length===want.length&&want.every(k=>Object.hasOwn(obj,k))
 const action=new Function('access','load','keys','getAppConfig',code+'\nreturn rehearseRegisteredScenario')(access,load,keys,()=>({encryptionKey:key}))
 assert.ok((await action(selection)).error)
 authorized=true
 assert.ok((await action({...selection,admitted:true})).error)
 assert.ok((await action(selection,{admitted:true,runId:randomUUID(),proof:'x'})).error)
 assert.equal(loads,0)
 const receipt=await action(selection)
 const result=await action(selection,receipt)
 assert.equal(result.runId,receipt.runId)
 assert.equal(result.admitted,false)
 assert.equal(loads,2)
})
