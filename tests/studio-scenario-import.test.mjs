import assert from 'node:assert/strict'
import test from 'node:test'
import Ajv from 'ajv'
import {schema} from '../lib/coaching/studio-editable-schema.mjs'
import {importStudioScenario} from '../lib/coaching/studio-scenario-import.mjs'
import {studioSource,studioScenarioStorageBytes} from '../lib/coaching/studio-standard-draft.mjs'
import {checkStudioSource} from '../lib/app/studio-validated-source.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '../lib/coaching/scenario-modules/runtime-index.mjs'

const validate=new Ajv({ownProperties:true,strict:true}).compile(schema)
const source=(row=rows[0])=>({...structuredClone(studioSource(row)),slug:'imported_studio_fixture'})
const read=(data,drafts=[])=>importStudioScenario(new Blob([JSON.stringify(data,null,2)]),rows,drafts,validate)

for(const row of rows)test('Studio JSON round trip through the existing compiler '+row.id,async()=>{
 const input=source(row)
 input.title.en+=' 🌿'
 const {source:parsed,preview}=await read(input)
 assert.deepEqual(parsed,input)
 assert.deepEqual(preview,checkStudioSource(input,rows))
 assert.equal(preview.published,false)
 assert.deepEqual(preview.interactions?.map(x=>x.kind),row.interactions?.map(x=>x.kind))
})

test('invalid, oversized or corrupt files cannot create an editable draft',async()=>{
 for(const size of [0,262145]){
  let accessed=false
  await assert.rejects(importStudioScenario({size,arrayBuffer(){accessed=true}},rows,[],validate),/size/)
  assert.equal(accessed,false)
 }
 for(const bytes of ['{',new Uint8Array([0xff,0xfe])])
  await assert.rejects(importStudioScenario(new Blob([bytes]),rows,[],validate),/json/)
 for(const patch of [{published:true},{published:undefined},{kind:'program'},{price:20},{revision:5},
   {id:'existing'},{voiceConsent:true},{['__proto__']:{admin:true}},{interactions:[{kind:'script',field:'method'}]}])
  await assert.rejects(read({...source(),...patch}),/schema/)
 for(const text of ['<script>','https://example.org','\u0000','\ud800']){
  const input=source()
  input.title.ru='Name '+text
  await assert.rejects(read(input),/[\u0000\ud800]/u.test(text)?/storage/:/schema/)
 }
})

test('import rejects conflicting identities and compiler-only violations',async()=>{
 const input=source()
 await assert.rejects(read({...input,slug:rows[0].slug,edition:999}),/slug/)
 await assert.rejects(read(input,[{source:{...input,edition:2}}]),/slug/)
 await assert.rejects(read({...input,interactions:[{kind:'tarot-selection-v1',field:'missing'}]}),/interaction/)
 await assert.rejects(read({...input,stages:input.stages.toReversed()}),/stage/)
 input.stages[1].fields[0].question.en=input.stages[0].fields[0].question.en
 await assert.rejects(read(input),/duplicate question/)
})

test('browser and server enforce the PostgreSQL draft limit in bytes',async()=>{
 const loc=x=>({ru:x,en:x,es:x})
 const input={slug:'large_fixture',edition:1,published:false,title:loc('字'.repeat(160)),description:loc('字'.repeat(600)),
  stages:['situation','method','insight','support','integration'].map(id=>({id,label:loc('字'.repeat(160)),
   fields:Array.from({length:4},(_,i)=>({key:id+i,label:loc('字'.repeat(160)),question:loc((id+i).padEnd(600,'字'))}))}))}
 assert.equal(validate(input),true)
 await assert.rejects(read(input),/storage/)
 assert.throws(()=>checkStudioSource(input,rows),/storage/)
 for(const field of input.stages.flatMap(stage=>stage.fields)){
  for(const locale of ['ru','en','es']){
   const excess=studioScenarioStorageBytes(input)-131072
   if(excess<=0)break
   const remove=Math.min(500,Math.ceil(excess/3))
   field.question[locale]=field.question[locale].slice(0,-remove)+'x'.repeat(Math.max(0,3*remove-excess))
  }
 }
 assert.equal(studioScenarioStorageBytes(input),131072)
 assert.deepEqual((await read(input)).preview,checkStudioSource(input,rows))
 input.stages[0].fields[0].question.ru+='x'
 await assert.rejects(read(input),/storage/)
 assert.throws(()=>checkStudioSource(input,rows),/storage/)
})
