import './coach-tarot-session-contract.test.mjs'
import './guided-scenario-module.test.mjs'
import test from 'node:test'
import {createCoachModuleRegistry} from '../lib/coaching/coach-module-registry.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS} from '../lib/coaching/scenario-modules/runtime-index.mjs'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {compileCoachModuleManifest,syncCoachManifest} from '../scripts/compile-coach-module-manifest.mjs'
import {syncStandardScenarioModules} from '../scripts/sync-standard-scenario-modules.mjs'
import {compileStandardScenario,compileStandardProgram,projectStandardScenarios} from '../lib/coaching/standard-scenario-contract.mjs'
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
 assert.deepEqual(syncStandardScenarioModules({check:true}).sort(),[
  'guided-public-index.mjs',
  'guided-runtime-index.mjs',
  'interactive-guided-index.mjs',
  'interactive-navigation-index.mjs',
  'public-index.mjs',
  'runtime-index.mjs'
 ])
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

test('one program manifest produces ordered immutable lessons, rejects unsupported access and keeps drafts out',()=>{
 const {title,description,stages}=fixtureStandardScenario
 const program={kind:'program',slug:'fixture_program',edition:1,published:true,title,description,access:'free',sessions:[{slug:'first',title,description,stages},{slug:'second',title,description,stages}]}
 const rows=compileStandardProgram(program)
 assert.equal(rows.length,2)
 assert.equal(rows[0].id,'module_fixture_program_first_v1')
 assert.equal(rows[1].program.number,2)
 assert.equal(rows[1].program.count,2)
 assert.throws(()=>compileStandardProgram({...program,access:'paid'}),/STANDARD_PROGRAM_INVALID/)
 assert.throws(()=>compileStandardProgram({...program,sessions:[program.sessions[0],program.sessions[0]]}),/STANDARD_PROGRAM_INVALID/)
 assert.equal(projectStandardScenarios(compileStandardProgram({...program,published:false})).runtime.length,0)
 const dir=mkdtempSync(join(tmpdir(),'hh-program-manifest-'))
 try{
  for(const [name,exportName] of [['public-index.mjs','STANDARD_SCENARIO_PUBLIC_ROWS'],['runtime-index.mjs','STANDARD_SCENARIO_RUNTIME_ROWS']])writeFileSync(join(dir,name),'// Generated by scripts/sync-standard-scenario-modules.mjs. Do not hand-edit.\nexport const '+exportName+'=[]\n')
  writeFileSync(join(dir,'program-fixture_program-v1.json'),JSON.stringify(program))
  syncStandardScenarioModules({directory:dir})
  syncStandardScenarioModules({directory:dir,check:true})
  writeFileSync(join(dir,'program-fixture_program-v1.json'),JSON.stringify({...program,sessions:program.sessions.slice().reverse()}))
  assert.throws(()=>syncStandardScenarioModules({directory:dir}),/IMMUTABLE/)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('a future program edition reaches the compact menu, exact entry, compiler, protocol seed and fresh-entry guard',()=>{
 const loader=new URL('./fixtures/standard-scenario-module-loader.mjs',import.meta.url)
 const script=new URL('./fixtures/standard-program-module-runtime.mjs',import.meta.url)
 const result=spawnSync(process.execPath,['--import',loader.href,script.pathname],{encoding:'utf8',timeout:30000})
 assert.equal(result.status,0,[result.error?.message,result.stdout,result.stderr].filter(Boolean).join('\n'))
 assert.match(result.stdout,/STANDARD_PROGRAM_RUNTIME_OK/)
})

test('inventory grows without reapproving a count; held coaches and draft scenarios stay out',()=>{
 const gates={mediaStaged:true,visualDeviceAccepted:true,acousticReviewed:true,runtimeWired:true,publicAdmission:true}
 const coach=i=>({id:'fixture-growth-'+i,version:'fixture-v1',presentationVersion:'v1',voices:{ru:'Kore',en:'Kore',es:null},gates:{...gates}})
 const history=STANDARD_SCENARIO_RUNTIME_ROWS.map(row=>({...row,published:true}))
 const held={...coach(99),gates:{...gates,publicAdmission:false}}
 const draft=compileStandardScenario({...fixtureStandardScenario,slug:'fixture_growth_draft',published:false})
 for(const n of [0,1,3,17]){
  const coaches=Array.from({length:n+1},(_,i)=>coach(i))
  const registry=createCoachModuleRegistry([...coaches,held])
  assert.deepEqual(registry.admittedIds,coaches.map(c=>c.id))
  assert.equal(registry.isAdmitted(held.id),false)
  assert.equal(registry.voiceAllowed(coaches[0].id,'es'),false)
  assert.throws(()=>createCoachModuleRegistry([...coaches,coaches[0]]),/COACH_MODULE_ID_INVALID/)
  const additions=Array.from({length:n},(_,i)=>compileStandardScenario({...fixtureStandardScenario,slug:'fixture_growth_'+i}))
  const projected=projectStandardScenarios([...history,...additions,draft])
  assert.equal(projected.runtime.length,history.length+n)
  assert.equal(projected.publicRows.length,history.length+n)
  assert.equal(projected.runtime.some(row=>row.id===draft.id),false)
  for(const old of STANDARD_SCENARIO_RUNTIME_ROWS)assert.deepEqual(projected.runtime.find(row=>row.id===old.id),old)
  for(const row of additions)assert.ok(projected.publicRows.some(publicRow=>publicRow.id===row.id))
  assert.throws(()=>projectStandardScenarios([...history,...additions,draft,draft]),/DUPLICATE/)
 }
})
