import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {compileCoachModuleManifest,syncCoachManifest} from '../scripts/compile-coach-module-manifest.mjs'
import {syncStandardScenarioModules} from '../scripts/sync-standard-scenario-modules.mjs'
import {compileStandardScenario,projectStandardScenarios} from '../lib/coaching/standard-scenario-contract.mjs'
import {getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'
import {COACH_RUNTIME_PACKAGES} from '../lib/coaching/coach-modules/runtime-index.mjs'
import {fixtureStandardScenario} from './fixtures/standard-scenario-module-data.mjs'

function manifestFixture(){
 const p=getCoachModulePackage('dion'),r=COACH_RUNTIME_PACKAGES.dion
 const profiles=Object.fromEntries(p.voiceProfiles.map(v=>[v.locale,Object.fromEntries(['voiceName','register','coaching','therapy','output','acousticStatus'].map(k=>[k,v[k]]))]))
 const publicContent=structuredClone(p.publicContent)
 publicContent.persona.id='fixture-manifest'
 return {id:'fixture-manifest',version:'fixture-v1',presentationVersion:p.admission.presentationVersion,publicContent,skillScores:p.skillScores,speechStyle:p.speechStyle,
  voice:{greetings:p.preview.greeting,profiles,styles:Object.fromEntries(p.voiceProfiles.map(v=>[v.locale,p.presentation(v.locale).style])),directions:Object.fromEntries(p.voiceProfiles.map(v=>[v.locale,{coaching:p.vocalDirection(v.locale,v.voiceName,'coaching'),therapy:p.vocalDirection(v.locale,v.voiceName,'therapy')}]))},
  media:{motion:null},coreContent:r.coreContent,dialogueContent:r.dialogueContent,openingContent:r.openingContent}
}
test('one coach manifest produces the existing six-file package, defaulting to held and preserving public/private separation',()=>{
 const m=manifestFixture(),files=compileCoachModuleManifest(m,m.id)
 assert.equal(Object.keys(files).length,6)
 assert.match(files['public.mjs'],/"mediaStaged": false/)
 assert.match(files['public.mjs'],/"profileKey": "fixture-manifest-gemini-ru"/)
 assert.doesNotMatch(files['public.mjs'],/coreContent|dialogueContent|openingContent/)
 assert.throws(()=>compileCoachModuleManifest(m,'wrong-id'),/COACH_MANIFEST_INVALID/)
 assert.throws(()=>compileCoachModuleManifest({...m,skillScores:{x:5}},m.id),/COACH_MANIFEST_INVALID/)
 const root=mkdtempSync(join(tmpdir(),'hh-coach-manifest-'))
 try{
  writeFileSync(join(root,'module.json'),JSON.stringify(m))
  assert.equal(syncCoachManifest(root,m.id),true)
  assert.equal(syncCoachManifest(root,m.id,{check:true}),true)
  writeFileSync(join(root,'skills.mjs'),files['skills.mjs']+'// stale\n')
  assert.throws(()=>syncCoachManifest(root,m.id,{check:true}),/GENERATED_STALE/)
  writeFileSync(join(root,'skills.mjs'),'// handwritten\n')
  assert.throws(()=>syncCoachManifest(root,m.id),/WOULD_OVERWRITE_AUTHORED/)
 }finally{rmSync(root,{recursive:true,force:true})}
})
test('standard scenario projections are deterministic, draft-free, and preserve immutable published editions',()=>{
 assert.equal(syncStandardScenarioModules({check:true}).length,2)
 const f=fixtureStandardScenario,r=compileStandardScenario(f)
 assert.equal(r.id,'module_fixture_topic_v1');assert.equal(r.stages[0].fields.length,0)
 assert.equal(r.stages.at(-1).end,20)
 assert.equal(projectStandardScenarios([compileStandardScenario({...f,published:false})]).runtime.length,0)
 assert.throws(()=>compileStandardScenario({...f,slug:'../invalid'}),/STANDARD_SCENARIO_INVALID/)
 assert.throws(()=>compileStandardScenario({...f,stages:f.stages.slice(1)}),/STANDARD_SCENARIO_INVALID/)
 assert.throws(()=>projectStandardScenarios([r,r]),/DUPLICATE/)
 const dir=mkdtempSync(join(tmpdir(),'hh-scenario-manifest-'))
 try{
  for(const n of ['public-index.mjs','runtime-index.mjs'])writeFileSync(join(dir,n),readFileSync(new URL('../lib/coaching/scenario-modules/'+n,import.meta.url),'utf8').replace(/=\[[\s\S]*\]\s*$/,'=[]\n'))
  writeFileSync(join(dir,'fixture_topic-v1.json'),JSON.stringify(f))
  syncStandardScenarioModules({directory:dir})
  syncStandardScenarioModules({directory:dir,check:true})
  writeFileSync(join(dir,'fixture_topic-v1.json'),JSON.stringify({...f,title:{en:'Changed',ru:'Изменено',es:'Cambiado'}}))
  assert.throws(()=>syncStandardScenarioModules({directory:dir}),/IMMUTABLE/)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('test-only future scenario reaches real catalogue, entry link, shared compiler and protocol seed without a custom adapter',()=>{
 const loader=new URL('./fixtures/standard-scenario-module-loader.mjs',import.meta.url)
 const script=new URL('./fixtures/standard-scenario-module-runtime.mjs',import.meta.url)
 const result=spawnSync(process.execPath,['--import',loader.href,script.pathname],{encoding:'utf8',timeout:30000})
 assert.equal(result.status,0,[result.error?.message,result.stdout,result.stderr].filter(Boolean).join('\n'))
 assert.match(result.stdout,/STANDARD_SCENARIO_RUNTIME_OK/)
})
