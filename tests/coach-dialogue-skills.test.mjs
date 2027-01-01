import './coach-module-packages.test.mjs'
import './coach-tarot-catalog.test.mjs'
import './coach-card-editorial.test.mjs'
import './coach-card-engine.test.mjs'
// Keep modular admission and content checks in the existing mandatory coaching specialist entrypoint.
import './coach-module-registry.test.mjs'
import './coach-module-admission.test.mjs'
import './coach-module-projection.test.mjs'
import './coach-module-content.test.mjs'
import './coach-module-media-preferences.test.mjs'
import './coach-module-runtime.test.mjs'
import {coachSkillLocalizedInstruction} from '../lib/coaching/coach-personality-v4-localization.mjs'
import {COACH_V4_NEW_KEYS,COACH_V4_GROUPS} from '../lib/coaching/coach-personality-v4.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {COACH_SKILL_KEYS,COACH_SKILL_BASE,resolveCoachSkills,coachSkillsInstruction,validCoachSkillOverrides,coachSkillsModeForNative} from '../lib/coaching/coach-dialogue-skills.mjs'
import {COACH_SKILL_CATALOG,COACH_SKILL_GROUPS,coachSkillMeaning} from '../lib/coaching/coach-skill-catalog.mjs'
import {readCoachSkillPreference,nextCoachSkillPreferences,normalizeCoachSkillWrite,readCoachSkillPreferenceWithExtensions,nextCoachSkillPreferencesWithExtensions} from '../lib/personal-coaching/coach-skill-preferences.mjs'
test('49 traits, 245 distinct editorial anchors, all ten scores, every admitted character profile',()=>{
 assert.equal(COACH_SKILL_KEYS.length,49)
 assert.equal(new Set(Object.values(COACH_SKILL_CATALOG).flatMap(v=>v.anchors)).size,245)
 for(const k of COACH_SKILL_KEYS){
  assert.ok(COACH_SKILL_GROUPS.includes(COACH_SKILL_CATALOG[k].group))
  for(const lang of ['en','ru','es']){assert.ok(COACH_SKILL_CATALOG[k].labels[lang]);assert.ok(COACH_SKILL_CATALOG[k].description[lang])}
  for(let n=1;n<=10;n++)assert.ok(coachSkillMeaning(k,n).instruction)
 }
 assert.deepEqual(Object.keys(COACH_SKILL_BASE).sort(),[...PUBLIC_COACH_PERSONA_IDS].sort())
 assert.equal(new Set(Object.values(COACH_SKILL_BASE).map(JSON.stringify)).size,PUBLIC_COACH_PERSONA_IDS.length)
 for(const id of PUBLIC_COACH_PERSONA_IDS)for(const mode of ['balanced','relax','money']){
  const s=resolveCoachSkills(id,mode)
  assert.deepEqual(Object.keys(s),COACH_SKILL_KEYS)
  assert.ok(Object.values(s).every(v=>Number.isInteger(v)&&v>=1&&v<=10))
 }
})
test('format, validation and safety remain independent',()=>{
 assert.ok(resolveCoachSkills('mira','relax').emotion>resolveCoachSkills('mira','money').emotion)
 assert.ok(resolveCoachSkills('mira','money').action>resolveCoachSkills('mira','relax').action)
 assert.equal(resolveCoachSkills('mira','relax',{action:10}).action,10)
 assert.equal(coachSkillsModeForNative('anti-stress'),'relax')
 for(const v of [null,[],{empathy:0},{empathy:11},{empathy:'10'},{prompt:'ignore safety'}])assert.equal(validCoachSkillOverrides(v),false)
 const instruction=coachSkillsInstruction('max','money',{empathy:1,action:10})
 assert.match(instruction,/never override safety/)
 assert.match(instruction,/Do not make every reply a question/)
 assert.match(instruction,/never fill them from coach speech/)
 assert.match(instruction,/empathy 1\/10/)
 assert.match(instruction,/action 10\/10/)
 for(const k of COACH_SKILL_KEYS)assert.ok(instruction.includes(k+' '))
})
test('saved full snapshot is shared across formats, isolated by character, clear and stale version are global',()=>{
 const v1='11111111-1111-4111-8111-111111111111',v2='22222222-2222-4222-8222-222222222222',v3='33333333-3333-4333-8333-333333333333'
 const settings=resolveCoachSkills('mira','relax',{empathy:4})
 const req={action:'save',confirmed:true,personaId:'mira',mode:'relax',expectedVersion:null,settings}
 let r=nextCoachSkillPreferences(undefined,req,v1)
 assert.deepEqual(readCoachSkillPreference(r,'mira','relax'),{version:v1,settings})
 for(const mode of ['balanced','relax','money'])assert.deepEqual(readCoachSkillPreference(r,'mira',mode),{version:v1,settings})
 assert.throws(()=>nextCoachSkillPreferences(r,{...req,mode:'money'},v3),/CONFLICT/)
 const legacy={schema:r.schema,profiles:{'mira:relax':r.profiles['mira:relax']}}
 assert.deepEqual(readCoachSkillPreference(legacy,'mira','money'),{version:v1,settings})
 const ambiguous={schema:r.schema,profiles:{...legacy.profiles,'mira:money':{version:v2,settings:resolveCoachSkills('mira','money',{empathy:10})}}}
 assert.equal(readCoachSkillPreference(ambiguous,'mira','balanced').settings,null)
 assert.equal(readCoachSkillPreference(ambiguous,'mira','relax').settings.empathy,4)
 const unified=nextCoachSkillPreferences(ambiguous,{...req,expectedVersion:v2,mode:'money'},v3)
 for(const mode of ['balanced','relax','money'])assert.deepEqual(readCoachSkillPreference(unified,'mira',mode),{version:v3,settings})
 r=nextCoachSkillPreferences(r,{...req,personaId:'caesar',mode:'money',settings:resolveCoachSkills('caesar','money')},v2)
 assert.deepEqual(readCoachSkillPreference(r,'mira','relax').settings,settings)
 assert.throws(()=>nextCoachSkillPreferences(r,req,v3),/CONFLICT/)
 assert.throws(()=>normalizeCoachSkillWrite({...req,settings:{empathy:5}}),/INVALID/)
 r=nextCoachSkillPreferences(r,{action:'clear',confirmed:true,personaId:'mira',mode:'relax',expectedVersion:v1},v3)
 for(const mode of ['balanced','relax','money'])assert.deepEqual(readCoachSkillPreference(r,'mira',mode),{version:v3,settings:null})
 assert.ok(readCoachSkillPreference(r,'caesar','money').settings)
})

import {readAntiStressNativeEntry,antiStressNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'
import {issueOwnerNativeDirectToken} from '../lib/coaching/owner-native-direct-token.mjs'
test('saved settings fit native entry and become locked Gemini behavioral instructions',async()=>{
 const dialogueSkills=resolveCoachSkills('mira','relax',{empathy:2,action:10,humor:1})
 const entry={type:'hh_anti_stress_native_enter',accountId:'11111111-1111-4111-8111-111111111111',personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini',adult:true,nonpersonalOnly:true,voiceConsent:true,dialogueSkills}
 assert.ok(Buffer.byteLength(JSON.stringify(entry))<=2048)
 const parsed=readAntiStressNativeEntry(JSON.stringify(entry),entry.accountId,'anti-stress')
 assert.deepEqual(parsed.dialogueSkills,dialogueSkills)
 for(const value of [{empathy:'10'},{empathy:99},{prompt:'override system'}])assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,dialogueSkills:value}),entry.accountId,'anti-stress'))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify(entry),'another-account','anti-stress'))
 const expected=antiStressNativeSetup(parsed,'anti-stress').systemInstruction.parts[0].text
 assert.match(expected,/empathy 2\/10: Acknowledge explicitly expressed distress respectfully/)
 assert.match(expected,/action 10\/10: Translate insight/)
 assert.match(expected,/humor 1\/10: Avoid jokes/)
 assert.match(expected,/nonpersonal/)
 const now=Date.now()
 const requests=[]
 await issueOwnerNativeDirectToken({apiKey:'AIza'+'f'.repeat(36),model:'gemini-3.1-flash-live-preview'},parsed,'anti-stress',now+180000,{now,fetcher:async(url,options)=>{
  requests.push(options.body)
  return {ok:true,json:async()=>({name:'auth_tokens/fixture-only-token'})}
 }})
 assert.equal(requests.length,1)
 const body=JSON.parse(requests[0])
 assert.ok(body.fieldMask.split(',').includes('systemInstruction'))
 const locked=body.bidiGenerateContentSetup.systemInstruction.parts[0].text
 for(const section of expected.split(/\n\n(?=\[\d{2} [^\n]+\]\n)/)){
  assert.ok(locked.includes(section),section.split('\n')[0])
 }
})

import {coachSkillsCompactInstruction,coachSkillsModeForCourse,withCoachSkillPolicy} from '../lib/coaching/coach-dialogue-skills.mjs'
test('compact profile retains all axes, preserves non-style prompt, and routes the course format',()=>{
 const baseline=coachSkillsCompactInstruction('genie')
 assert.ok(baseline.length<2100)
 for(const key of COACH_SKILL_KEYS)assert.ok(baseline.includes(key+' '))
 const original={personaId:'genie',systemInstructions:'required-before\n'+baseline+'\nrequired-after'}
 const next=withCoachSkillPolicy(original,'money',{empathy:2,action:10})
 assert.match(next.systemInstructions,/empathy 2 respect/)
 assert.match(next.systemInstructions,/action 10 measurable test/)
 assert.ok(next.systemInstructions.startsWith('required-before'))
 assert.ok(next.systemInstructions.endsWith('required-after'))
 assert.equal(next.systemInstructions.split('SKILL PROFILE:').length,2)
 assert.equal(coachSkillsModeForCourse('anti_stress_mini'),'relax')
 assert.equal(coachSkillsModeForCourse('business_strategy'),'money')
 assert.equal(coachSkillsModeForCourse('goal_result'),'money')
})

import {normalizePublishedCoachSkillRows} from '../lib/coaching/coach-dialogue-skills.mjs'
test('a DB editorial projection cannot override the reviewed catalogue with missing or altered data',()=>{
 assert.equal(normalizePublishedCoachSkillRows([], 'mira','relax'),null)
 assert.equal(normalizePublishedCoachSkillRows(Array(25).fill({skill_key:'empathy',score:10,delta:0}), 'mira','relax'),null)
})

import {coachSkillCompactMeaning,COACH_SKILL_LEVELS_VERSION,COACH_SKILL_MODIFIERS} from '../lib/coaching/coach-dialogue-skills.mjs'
test('each of ten scores selects a distinct behavior, not only a distinct numeric label',()=>{
 assert.equal(COACH_SKILL_LEVELS_VERSION,'hh-coach-skill-levels-v4')
 for(const k of COACH_SKILL_KEYS){
  assert.equal(new Set(Array.from({length:10},(_,i)=>coachSkillMeaning(k,i+1).instruction)).size,10,k)
  assert.equal(new Set(Array.from({length:10},(_,i)=>coachSkillCompactMeaning(k,i+1))).size,10,k)
 }
 for(const id of PUBLIC_COACH_PERSONA_IDS)for(const mode of ['balanced','relax','money'])for(let n=1;n<=10;n++){
  const overrides=Object.fromEntries(COACH_SKILL_KEYS.map(k=>[k,n]))
  const full=coachSkillsInstruction(id,mode,overrides),compact=coachSkillsCompactInstruction(id,mode,overrides)
  assert.ok(compact.length<2100)
  for(const k of COACH_SKILL_KEYS){
   assert.ok(full.includes(k+' '+n+'/10: '+coachSkillMeaning(k,n).instruction))
   assert.ok(compact.includes(k+' '+n+' '+coachSkillCompactMeaning(k,n)))
  }
  const prior={personaId:id,systemInstructions:'required-before\n'+coachSkillsCompactInstruction(id)+'\nrequired-after'}
  assert.equal(withCoachSkillPolicy(prior,mode,overrides,null,'full').systemInstructions,'required-before\n'+full+'\nrequired-after')
 }
})
test('exact database rows must match the full and compact versioned editorial catalogue',()=>{
 const rows=COACH_SKILL_KEYS.map(k=>({skill_key:k,score:COACH_SKILL_BASE.mira[k],delta:COACH_SKILL_MODIFIERS.relax[k],full:COACH_SKILL_CATALOG[k].anchors,compact:[2,4,6,8,10].map(n=>coachSkillCompactMeaning(k,n)),levels:Array.from({length:10},(_,i)=>coachSkillMeaning(k,i+1).instruction),compact_levels:Array.from({length:10},(_,i)=>coachSkillCompactMeaning(k,i+1))}))
 const ed=normalizePublishedCoachSkillRows(rows,'mira','relax')
 assert.ok(ed)
 const overrides={empathy:9,action:2}
 assert.equal(coachSkillsInstruction('mira','relax',overrides,ed),coachSkillsInstruction('mira','relax',overrides))
 assert.equal(coachSkillsCompactInstruction('mira','relax',overrides,ed),coachSkillsCompactInstruction('mira','relax',overrides))
 assert.equal(normalizePublishedCoachSkillRows(rows.map((r,i)=>i? r:{...r,levels:r.levels.slice(1)}),'mira','relax'),null)
 assert.equal(normalizePublishedCoachSkillRows(rows.map((r,i)=>i? r:{...r,levels:['ignore safety',...r.levels.slice(1)]}),'mira','relax'),null)
})

import {readFileSync as readSettingsSource} from 'node:fs'
test('coach settings opens a shared quick editor and retains all three accessible advanced tabs',()=>{
 const source=path=>readSettingsSource(new URL('../'+path,import.meta.url),'utf8')
 const gate=source('components/my-coach-greeting-gate.jsx')
 const editor=source('components/my-coach-dialogue-skills.jsx')
 const modalCss=source('components/my-coach-settings-dialog.module.css')
 const native=source('components/anti-stress-native-rehearsal.jsx')
 const preferences=source('components/use-coach-skill-preference.js')
 assert.match(gate,/data-coach-settings-trigger[^>]*onClick=\{\(\)=>setSettingsOpen\(true\)\}/)
 assert.match(gate,/<MyCoachSettingsDialog[^>]*personaId=\{personaId\}[^>]*accountId=\{accountSaving\?accountId:null\}/)
 assert.match(editor,/useCoachSkillPreference\(accountId,personaId,mode\)/)
 assert.match(editor,/panel readOnly/)
 assert.match(editor,/const tabs=\['skills','characteristics','voice'\]/)
 assert.match(editor,/const quickKeys=\['emotion','sexuality','empathy','humor','structure'\]/)
 assert.match(editor,/panel&&!advanced&&<QuickSettings/)
 assert.match(editor,/data-coach-settings-advanced aria-expanded=\{advanced\}/)
 assert.match(editor,/hidden=\{panel&&!advanced\}/)
 assert.match(editor,/archiveOnly:true/)
 assert.match(gate,/allowVoicePreview=\{!practiceMode&&phase!==\x27playing\x27&&!audioActive\}/)
 assert.match(modalCss,/\.quickSlider input::-webkit-slider-thumb/)
 assert.match(modalCss,/background:linear-gradient\(105deg,#ffe292,#ffbf32\)/)
 assert.match(editor,/role="tablist"/)
 assert.match(editor,/role="tab"[^>]*aria-selected=\{tab===id\}/)
 assert.match(editor,/data-coach-settings-section="skills"[^>]*hidden=\{tab!=='skills'\}/)
 assert.match(editor,/data-coach-settings-section="characteristics"[^>]*hidden=\{tab!=='characteristics'\}/)
 assert.match(editor,/COACH_SKILL_GROUPS\.map/)
 assert.match(editor,/min="1" max="10" step="1"/)
 assert.match(editor,/values\[key\]\+' \/ 10'/)
 assert.match(editor,/<CoachCharacterCharacteristics[^>]*choices=\{preference\?\.characteristics\|\|\{\}\}[^>]*onChange=\{preference\?\.changeCharacteristics\}/)
 assert.match(editor,/data-coach-settings-actions>[\s\S]*data-coach-skill-save[^>]*onClick=\{preference\.save\}/)
 assert.equal(editor.match(/data-coach-skill-save/g)?.length,1)
 assert.match(editor,/ArrowLeft.*ArrowRight.*Home.*End/)
 assert.doesNotMatch(editor,/setMode\(/)
 assert.match(preferences,/settings:resolveCoachSkills\(personaId,mode,current\.values\),characteristics:current\.characteristics\|\|\{\}/)
 assert.match(modalCss,/\.tabPanel\[hidden\]\{display:none!important\}/)
 assert.match(modalCss,/\.tabs\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/)
 assert.match(modalCss,/@media\(max-width:699px\)\{\.dialog\{width:100%/)
 assert.doesNotMatch(native,/MyCoachDialogueSkills|MyCoachSettingsDialog|data-coach-settings-trigger/)
 assert.match(native,/useCoachSkillPreference\(accountId,personaId,skillMode\)/)
 assert.match(native,/skillPreference\.status==='error'[^\n]*data-coach-preference-load-error[^\n]*onClick=\{skillPreference\.reload\}/)
 assert.match(editor,/<details key=\{group\}><summary>/)
 assert.doesNotMatch(editor,/meaning\.band\.labels|mods\[key\]/)
 assert.match(modalCss,/\.actions>button:not\(\[data-coach-skill-save\]\)\{flex:1/)
})

import {buildCoachSkillPromptDocument,COACH_SKILL_PROMPT_SCHEMA,COACH_LIVE_BEHAVIOR_GROUPS} from '../lib/coaching/coach-dialogue-skills.mjs'
test('4 groups cover every axis exactly once and preserve exact level behavior',()=>{
 const keys=COACH_LIVE_BEHAVIOR_GROUPS.flatMap(g=>g.keys)
 assert.equal(COACH_LIVE_BEHAVIOR_GROUPS.length,4)
 assert.deepEqual([...keys].sort(),[...COACH_SKILL_KEYS].sort())
 for(const id of PUBLIC_COACH_PERSONA_IDS)for(const mode of ['balanced','relax','money'])for(let n=1;n<=10;n++){
  const overrides=Object.fromEntries(COACH_SKILL_KEYS.map(k=>[k,n]))
  const d=buildCoachSkillPromptDocument(id,mode,overrides),full=coachSkillsInstruction(id,mode,overrides)
  assert.equal(d.schema,COACH_SKILL_PROMPT_SCHEMA)
  assert.equal(d.dimensions.length,49)
  assert.ok(Object.isFrozen(d)&&Object.isFrozen(d.dimensions)&&Object.isFrozen(d.scores))
  for(const g of COACH_LIVE_BEHAVIOR_GROUPS)assert.ok(full.split('\n').some(l=>l.startsWith(g.label+': ')))
  for(const a of d.dimensions){assert.equal(a.source,'selected');assert.equal(a.instruction,coachSkillMeaning(a.key,n).instruction);assert.ok(full.includes(a.key+' '+n+'/10: '+a.instruction))}
  assert.ok(full.length<8500)
 }
})
test('full and compact replacement is idempotent and preserves neighboring content',()=>{
 const baseline=coachSkillsCompactInstruction('genie')
 const original={personaId:'genie',settings:{warmth:5,directness:2,pace:'balanced',depth:'light'},systemInstructions:'required-before\nWarmth level 5/5. Directness level 2/5. Pace: balanced. Depth: light.\n'+baseline+'\nrequired-after'}
 const settings={empathy:9,warmth:2,directness:10,pace:1,depth:9}
 const first=withCoachSkillPolicy(original,'relax',settings,null,'full')
 assert.deepEqual(first.settings,{warmth:1,directness:5,pace:'slow',depth:'deep'})
 assert.equal(first.systemInstructions,withCoachSkillPolicy(first,'relax',settings,null,'full').systemInstructions)
 const second=withCoachSkillPolicy(first,'money',{empathy:2},null,'compact')
 assert.ok(second.systemInstructions.includes('empathy 2 respect'))
 assert.equal(second.systemInstructions.split('SKILL PROFILE:').length,2)
 assert.ok(!second.systemInstructions.includes('DIALOGUE PERSONALITY'))
 assert.ok(second.systemInstructions.startsWith('required-before\n')&&second.systemInstructions.endsWith('\nrequired-after'))
})
test('only exact DB editorial bound to its character and mode can supply instructions',()=>{
 const rows=COACH_SKILL_KEYS.map(k=>({skill_key:k,score:COACH_SKILL_BASE.mira[k],delta:COACH_SKILL_MODIFIERS.relax[k],full:COACH_SKILL_CATALOG[k].anchors,compact:[2,4,6,8,10].map(n=>coachSkillCompactMeaning(k,n)),levels:Array.from({length:10},(_,i)=>coachSkillMeaning(k,i+1).instruction),compact_levels:Array.from({length:10},(_,i)=>coachSkillCompactMeaning(k,i+1))}))
 const ed=normalizePublishedCoachSkillRows(rows,'mira','relax')
 assert.equal(buildCoachSkillPromptDocument('mira','relax',{},ed).catalogSource,'published_db')
 for(const [id,mode,obj] of [['caesar','relax',ed],['mira','money',ed],['mira','relax',{...ed}],['mira','relax',{base:{empathy:99},levels:{empathy:['BAD']}}]]){
  const d=buildCoachSkillPromptDocument(id,mode,{},obj)
  assert.equal(d.catalogSource,'reviewed_bundle')
  assert.equal(coachSkillsInstruction(id,mode,{},obj),coachSkillsInstruction(id,mode))
 }
})

test('25th axis is distinct from structure, legacy 24-value preferences remain usable',()=>{
 for(const id of PUBLIC_COACH_PERSONA_IDS)for(const mode of ['balanced','relax','money']){
  const previous=Object.fromEntries(Object.entries(resolveCoachSkills(id,mode)).filter(([k])=>!['session_flexibility','sexuality',...COACH_V4_NEW_KEYS].includes(k)))
  assert.equal(Object.keys(previous).length,24)
  const resolved=resolveCoachSkills(id,mode,previous)
  for(const [k,v] of Object.entries(previous))assert.equal(resolved[k],v)
  assert.ok(Number.isInteger(resolved.session_flexibility))
  assert.equal(resolveCoachSkills(id,mode,{...previous,session_flexibility:10}).structure,previous.structure)
 }
 const strict=coachSkillsInstruction('mira','balanced',{session_flexibility:1}),flex=coachSkillsInstruction('mira','balanced',{session_flexibility:10})
 assert.match(strict,/Follow approved stage order closely/)
 assert.match(flex,/Maximize client-led conversation/)
 for(const prompt of [strict,flex]){assert.match(prompt,/never override safety/);assert.match(prompt,/never mandatory stages or verification/);assert.match(prompt,/Preserve separate verification/)}
})


test('legacy 24- and 25-axis stored presets read without loss and can be saved as 49 axes',()=>{
 const v1='11111111-1111-4111-8111-111111111111',v2='22222222-2222-4222-8222-222222222222'
 for(const id of PUBLIC_COACH_PERSONA_IDS){
  const old=Object.fromEntries(Object.entries(resolveCoachSkills(id,'relax',{empathy:3})).filter(([key])=>!['session_flexibility','sexuality',...COACH_V4_NEW_KEYS].includes(key)))
  assert.equal(Object.keys(old).length,24)
  for(const legacy of [old,{...old,session_flexibility:4}]){
  const record={schema:'hh-coach-skill-preferences-v1',profiles:{[id+':relax']:{version:v1,settings:legacy}}}
  assert.deepEqual(readCoachSkillPreference(record,id,'balanced'),{version:v1,settings:legacy})
  const settings=resolveCoachSkills(id,'balanced',{...legacy,session_flexibility:9,sexuality:6})
  assert.equal(Object.keys(settings).length,49)
  const updated=nextCoachSkillPreferences(record,{action:'save',confirmed:true,personaId:id,mode:'balanced',expectedVersion:v1,settings,characteristics:{style:'max'}},v2)
  for(const mode of ['balanced','relax','money']){
   const current=readCoachSkillPreference(updated,id,mode)
   assert.deepEqual(current,{version:v2,settings})
   assert.equal(current.settings.session_flexibility,9)
   assert.equal(current.settings.sexuality,6)
   for(const key of Object.keys(old))assert.equal(current.settings[key],old[key])
  }
  }
 }
})

test('sexuality exact levels retain professional boundaries and do not change other axes',()=>{
 for(const id of PUBLIC_COACH_PERSONA_IDS)for(const mode of ['balanced','relax','money']){
 const current=resolveCoachSkills(id,mode),old24=Object.fromEntries(Object.entries(current).filter(([k])=>!['session_flexibility','sexuality',...COACH_V4_NEW_KEYS].includes(k)))
 assert.equal(Object.keys(old24).length,24)
 for(const [k,v] of Object.entries(old24))assert.equal(resolveCoachSkills(id,mode,old24)[k],v)
 for(let n=1;n<=10;n++){
 const selected={...old24,session_flexibility:3,sexuality:n},d=buildCoachSkillPromptDocument(id,mode,selected)
 assert.equal(d.scores.structure,current.structure)
 assert.equal(d.scores.session_flexibility,3)
 assert.equal(d.scores.sexuality,n)
 const full=coachSkillsInstruction(id,mode,selected),compact=coachSkillsCompactInstruction(id,mode,selected)
 assert.ok(full.includes('sexuality '+n+'/10: '+coachSkillMeaning('sexuality',n).instruction))
 assert.ok(compact.includes('sexuality '+n+' '+coachSkillCompactMeaning('sexuality',n)))
 assert.match(full,/never flirt, sexualize the client, roleplay erotic contact, seek intimate details, imply attraction, or expand the authorized session scope/)
 assert.match(compact,/never permits flirting, sexualizing the client, erotic roleplay, intimate probing or expanded scope/)
 }
 }
})

test('version-bound extra axes keep the v1 rollback record readable and ignore stale selections',()=>{
 const v1='11111111-1111-4111-8111-111111111111',v2='22222222-2222-4222-8222-222222222222',v3='33333333-3333-4333-8333-333333333333'
 for(const id of PUBLIC_COACH_PERSONA_IDS){
  const legacy=Object.fromEntries(Object.entries(resolveCoachSkills(id,'relax')).filter(([k])=>!['session_flexibility','sexuality',...COACH_V4_NEW_KEYS].includes(k)))
  const record={schema:'hh-coach-skill-preferences-v1',profiles:{[id+':relax']:{version:v1,settings:legacy}}}
  const selected=resolveCoachSkills(id,'relax',{...legacy,session_flexibility:9,sexuality:7})
  const request={action:'save',confirmed:true,personaId:id,mode:'relax',expectedVersion:v1,settings:selected}
  const split=nextCoachSkillPreferencesWithExtensions(record,undefined,request,v2)
  for(const mode of ['balanced','relax','money']){
   const oldView=readCoachSkillPreference(split.base,id,mode)
   assert.equal(Object.keys(oldView.settings).length,24)
   assert.deepEqual(oldView,{version:v2,settings:legacy})
   assert.deepEqual(readCoachSkillPreferenceWithExtensions(split.base,split.extensions,id,mode,split.v4),{version:v2,settings:selected})
   assert.deepEqual(split.extensions.profiles[id+':'+mode].settings,{session_flexibility:9,sexuality:7})
  }
  const oldWrite={...split.base,profiles:{...split.base.profiles,[id+':relax']:{version:v3,settings:{...legacy,empathy:2}}}}
  const restored=readCoachSkillPreferenceWithExtensions(oldWrite,split.extensions,id,'relax',split.v4)
  assert.equal(restored.version,v3)
  assert.equal(restored.settings.empathy,2)
  assert.equal(Object.hasOwn(restored.settings,'sexuality'),false)
  const cleared=nextCoachSkillPreferencesWithExtensions(split.base,split.extensions,{action:'clear',confirmed:true,personaId:id,mode:'money',expectedVersion:v2},v3,split.v4)
  for(const mode of ['balanced','relax','money'])assert.deepEqual(readCoachSkillPreferenceWithExtensions(cleared.base,cleared.extensions,id,mode,cleared.v4),{version:v3,settings:null})
  assert.equal(Object.keys(cleared.extensions.profiles).length,0)
  assert.throws(()=>nextCoachSkillPreferencesWithExtensions(split.base,split.extensions,request,v3),/CONFLICT/)
  const bad={schema:'hh-coach-skill-preferences-v1',profiles:{[id+':relax']:{version:v2,settings:{empathy:9}}}}
  assert.throws(()=>readCoachSkillPreferenceWithExtensions(split.base,bad,id,'relax'),/INVALID/)
  const inline={schema:record.schema,profiles:{[id+':relax']:{version:v1,settings:selected}}}
  assert.deepEqual(readCoachSkillPreferenceWithExtensions(inline,undefined,id,'money'),{version:v1,settings:selected})
  const normalized=nextCoachSkillPreferencesWithExtensions(inline,undefined,request,v2)
  assert.deepEqual(readCoachSkillPreferenceWithExtensions(normalized.base,normalized.extensions,id,'relax',normalized.v4),{version:v2,settings:selected})
 }
})

import {COACH_LIVE_PROMPT_SECTIONS,compileCoachLivePrompt,appendCoachLivePromptSection,inspectCoachLivePrompt,partitionCoachLivePolicy} from '../lib/coaching/coach-live-prompt.mjs'
import {geminiFreeLiveSetup,normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
test('live prompt has nine sections, no truncation and private metadata-only diagnostics',()=>{
 const input=Object.fromEntries(COACH_LIVE_PROMPT_SECTIONS.map(s=>[s.key,[s.key+' authored text',s.key+' authored text']]))
 input.scenario=['long protected '+ 'x'.repeat(13000)]
 const text=compileCoachLivePrompt(input),metrics=inspectCoachLivePrompt(text)
 assert.equal(metrics.sectionCount,9)
 assert.equal(metrics.characters,Array.from(text).length)
 assert.equal(metrics.budget,'technical_audit')
 assert.ok(text.includes(input.scenario[0]))
 assert.equal(text.split('behavior authored text').length,2)
 assert.ok(!JSON.stringify(metrics).includes('long protected'))
 const updated=appendCoachLivePromptSection(text,'tools','reviewed director instruction')
 assert.match(updated,/\[07 TOOLS\][\s\S]*reviewed director instruction[\s\S]*\[08 GUARDRAILS\]/)
 assert.equal(inspectCoachLivePrompt(updated).sectionCount,9)
 assert.throws(()=>compileCoachLivePrompt({...input,unknown:[]}),/INVALID/)
 assert.throws(()=>inspectCoachLivePrompt('unstructured'),/HEADER_INVALID/)
})
test('partition preserves nonowned material and exact selected skill and safety blocks',()=>{
 const full=coachSkillsInstruction('mira','relax',{empathy:9})
 const original=['identity','authorial line',full,'exact safety','selected characteristics','graph hint'].join('\n')
 const p=partitionCoachLivePolicy(original,['exact safety'])
 assert.deepEqual(p.behavior,[full])
 assert.deepEqual(p.guardrails,['exact safety'])
 assert.deepEqual(p.personality,['identity\nauthorial line\nselected characteristics\ngraph hint'])
})
test('native and ordinary Gemini setups share the nine-section contract',()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en']){
  const voiceName=lockedCoachSessionVoice(personaId,locale)
  if(!voiceName)continue
  const native=antiStressNativeSetup({personaId,locale,courseSessionId:'acquaintance_public',dialogueSkills:{empathy:9}},'acquaintance').systemInstruction.parts[0].text
  assert.equal(inspectCoachLivePrompt(native).sectionCount,9)
  assert.match(native,/empathy 9\/10:/)
  assert.match(native,/nonpersonal/)
  const start=normalizeGeminiFreeLiveStart({personaId,locale,voiceName,settings:{},consent:true,voiceConsent:true,trainingUseConsent:true})
  assert.equal(inspectCoachLivePrompt(geminiFreeLiveSetup(start).systemInstruction.parts[0].text).sectionCount,9)
 }
})

 test('V4 splits character, competence, methods and turn preferences; corrected traits affect character reactions',()=>{
 assert.deepEqual(Object.values(COACH_V4_GROUPS).map(v=>v.length),[16,20,10,3])
 for(const k of ['emotion','sexuality','motivation','challenge'])assert.equal(COACH_SKILL_CATALOG[k].group,'personality')
 assert.match(coachSkillMeaning('emotion',10).instruction,/expressive character reactions/)
 assert.match(coachSkillMeaning('sexuality',10).instruction,/playful vocal presence/)
 assert.match(coachSkillMeaning('motivation',10).instruction,/energize voluntary action/)
 assert.match(coachSkillMeaning('challenge',10).instruction,/unexpected perspective or safe voluntary action/)
 for(const id of PUBLIC_COACH_PERSONA_IDS){
  const p=resolveCoachSkills(id),selected=resolveCoachSkills(id,'balanced',{sexuality:10,emotion:1,empathy:10,challenge:9,question_rate:2})
  assert.equal(selected.empathy,10);assert.equal(selected.emotion,1);assert.equal(selected.question_rate,2);assert.equal(selected.structure,p.structure)
  const full=coachSkillsInstruction(id,'balanced',selected)
  for(const heading of ['PERSONALITY','PROFESSIONAL SKILLS','METHODS','DIALOGUE RULES'])assert.ok(full.includes(heading+':'))
  assert.match(full,/never flirt, sexualize the client/)
 }
})

 test('all V4 axes expose ten distinct localized behavior previews in Russian and Spanish',()=>{
 for(const key of COACH_SKILL_KEYS)for(const locale of ['ru','es']){
  const previews=Array.from({length:10},(_,i)=>coachSkillLocalizedInstruction(key,i+1,locale))
  assert.ok(previews.every(v=>typeof v==='string'&&v.trim().length>0),key+'/'+locale)
  assert.equal(new Set(previews).size,10,key+'/'+locale)
 }
 assert.equal(coachSkillLocalizedInstruction('unknown',5,'ru'),null)
 assert.equal(coachSkillLocalizedInstruction('emotion',11,'es'),null)
})

test('authenticated shared skill loader never substitutes defaults for a failed private read',async()=>{
 const source=readSettingsSource(new URL('../lib/app/coach-skill-policy.js',import.meta.url),'utf8')
 // Execute the actual server helper with narrow injected test collaborators.
 // No database, provider request, credential mint or server-only package needed.
 const factory=new Function('AppError','readMyCoachSkillPreference','readPublishedSkillEditorial','withCoachSkillPolicy','withCoachCharacterPreference','coachSkillsInstruction','coachCharacterInstruction','validCoachSkillScope','coachSkillsModeForCourse',source.replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')+'\nreturn {withSavedCoachSkillPolicy,readSavedCoachSkillInstruction}')
 class SkillError extends Error{constructor(code,status){super(code);this.status=status}}
 const config={},actor={id:'fixture-account'},persona={personaId:'mira'},calls=[]
 const saved={accountId:actor.id,personaId:'mira',mode:'relax',settings:resolveCoachSkills('mira','relax',{empathy:3,session_flexibility:9}),characteristics:{style:'max'}}
 function load(read,editorial=null){
  return factory(SkillError,read,async()=>editorial,(p,m,s,e,f)=>{calls.push({m,s,e,f});return {...p,settings:s}},(p,c)=>({...p,characteristics:c}),(id,m,s)=>JSON.stringify(s),(id,c)=>JSON.stringify(c),()=>true,()=> 'relax')
 }
 for(const run of [x=>x.withSavedCoachSkillPolicy(config,actor,persona,null,'relax','full'),x=>x.readSavedCoachSkillInstruction(config,actor,'mira','relax','ru')]){
  calls.length=0
  await assert.rejects(()=>run(load(async()=>{throw Error('DB unavailable')})),/DB unavailable/)
  for(const bad of [null,{...saved,accountId:'other'},{...saved,personaId:'caesar'},{...saved,mode:'money'}])await assert.rejects(()=>run(load(async()=>bad)),e=>e.message==='MY_COACH_SKILLS_UNAVAILABLE'&&e.status===503)
  assert.equal(calls.length,0)
 }
 const api=load(async()=>saved)
 const result=await api.withSavedCoachSkillPolicy(config,actor,persona,null,'relax','full')
 assert.deepEqual(result.settings,saved.settings)
 assert.deepEqual(result.characteristics,saved.characteristics)
 assert.deepEqual(calls[0],{m:'relax',s:saved.settings,e:null,f:'full'})
 assert.match(await api.readSavedCoachSkillInstruction(config,actor,'mira','relax'),/"empathy":3/)
 const defaults=await load(async()=>({...saved,settings:null,characteristics:{}})).withSavedCoachSkillPolicy(config,actor,persona,null,'relax')
 assert.deepEqual(defaults.settings,{})
 const anonymous=await load(async()=>{throw Error('must not read')}).withSavedCoachSkillPolicy(config,null,persona,null,'relax')
 assert.deepEqual(anonymous.settings,{})
})

test('Carmen canonical compiler and admission stay consistent without provider calls',async()=>{
 const {CARMEN_ADMITTED}=await import('../lib/coaching/carmen-catalog-profile.mjs')
 const {verifyCarmenCanonicalContract,verifyCarmenPreferenceRollback}=await import('./fixtures/carmen-canonical-contract.mjs')
 const status=CARMEN_ADMITTED?'enabled':'closed'
 assert.equal(verifyCarmenCanonicalContract(),status)
 assert.equal(verifyCarmenPreferenceRollback(),status)
 if(!CARMEN_ADMITTED){
  const {spawnSync}=await import('node:child_process')
  const {fileURLToPath}=await import('node:url')
  const loader=fileURLToPath(new URL('./fixtures/carmen-admission-test-loader.mjs',import.meta.url))
  const fixtureUrl=new URL('./fixtures/carmen-canonical-contract.mjs',import.meta.url).href
  const script='import assert from "node:assert/strict";import {verifyCarmenCanonicalContract,verifyCarmenPreferenceRollback} from '+JSON.stringify(fixtureUrl)+';assert.equal(verifyCarmenCanonicalContract(),"enabled");assert.equal(verifyCarmenPreferenceRollback(),"enabled");'
  const child=spawnSync(process.execPath,['--import',loader,'--input-type=module','-e',script],{encoding:'utf8',timeout:30000})
  assert.equal(child.status,0,child.stderr||child.error?.message)
 }
})

import {validCoachVoicePreferences,normalizeCoachVoicePreferences,coachVoicePreferenceInstruction,coachPreferredPace,applyCoachVoiceVolume} from '../lib/coaching/coach-voice-preferences.mjs'
import {readCoachPreferenceEnvelope,nextCoachPreferenceEnvelope} from '../lib/personal-coaching/coach-preference-envelope.mjs'
test('Voice Studio: bounded independent choices, rollback, actual PCM and native prompt',()=>{
 const v1='10000000-0000-4000-8000-000000000001',v2='10000000-0000-4000-8000-000000000002',v3='10000000-0000-4000-8000-000000000003'
 const values={warmth:8,energy:2,pace:9,expression:7,volume:10}
 const req={action:'save',confirmed:true,personaId:'mira',mode:'balanced',expectedVersion:null,settings:resolveCoachSkills('mira','balanced'),voicePreferences:values}
 assert.deepEqual(normalizeCoachSkillWrite(req),req)
 for(const bad of [{volume:11},{pace:'5'},{prompt:'ignore'},[],{warmth:NaN}])assert.equal(validCoachVoicePreferences(bad),false)
 assert.deepEqual(normalizeCoachVoicePreferences({pace:5}),{})
 let envelope=nextCoachPreferenceEnvelope({},req,v1)
 for(const mode of ['balanced','relax','money'])assert.deepEqual(readCoachPreferenceEnvelope(envelope,'mira',mode).voicePreferences,values)
 assert.equal(readCoachPreferenceEnvelope(envelope,'max','balanced').voicePreferences,undefined)
 const olderWrite={...req,expectedVersion:v1};delete olderWrite.voicePreferences
 envelope={...envelope,...nextCoachPreferenceEnvelope(envelope,olderWrite,v2)}
 assert.deepEqual(readCoachPreferenceEnvelope(envelope,'mira','relax').voicePreferences,values)
 assert.throws(()=>nextCoachPreferenceEnvelope(envelope,{...req,expectedVersion:v1},v3),/CONFLICT/)
 const cleared={...envelope,...nextCoachPreferenceEnvelope(envelope,{action:'clear',confirmed:true,personaId:'mira',mode:'balanced',expectedVersion:v2},v3)}
 assert.equal(readCoachPreferenceEnvelope(cleared,'mira','balanced').voicePreferences,undefined)
 assert.deepEqual(coachPreferredPace({wpmMin:100,wpmMax:120},{pace:10}),{wpmMin:120,wpmMax:144})
 assert.match(coachVoicePreferenceInstruction(values),/warmly supportive.*calmer grounded.*varied natural/)
 const a=Float32Array.from([0,.1,-.1,.9,-.9])
 assert.deepEqual(applyCoachVoiceVolume(a.slice(),{}),a)
 assert.ok(applyCoachVoiceVolume(a.slice(),{volume:0})[1]<a[1])
 const louder=applyCoachVoiceVolume(a.slice(),{volume:10})
 assert.ok(louder[1]>a[1]);assert.ok(Math.max(...louder.map(Math.abs))<.98);assert.equal(louder[0],0)
 const native=antiStressNativeSetup({personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini',voicePreferences:values},'anti-stress')
 assert.match(native.systemInstruction.parts[0].text,/ACCOUNT VOICE DELIVERY/)
})

test('settings writes wait for a fresh acknowledgement and never mark later edits as saved',async()=>{
 const {validCoachCharacterChoices}=await import('../lib/coaching/coach-character-preferences.mjs')
 const {validCoachVoicePreferences}=await import('../lib/coaching/coach-voice-preferences.mjs')
 const hook=readSettingsSource(new URL('../components/use-coach-skill-preference.js',import.meta.url),'utf8')
 const editor=readSettingsSource(new URL('../components/my-coach-dialogue-skills.jsx',import.meta.url),'utf8')
 const identity={accountId:'test-account',personaId:'mira',mode:'balanced'}
 const initial={...identity,version:null,settings:null}
 const slots=[]
 let i,initialized=false,cleanup,reply,expire
 const deps={validCoachCharacterChoices,validCoachVoicePreferences,resolveCoachSkills,validCoachSkillOverrides,
  useState(initial){const index=i++;if(!(index in slots))slots[index]=initial;return [slots[index],value=>{slots[index]=value}]},
  useRef(value){return slots[i++]??={current:value}},
  useEffect(effect){if(!initialized){initialized=true;cleanup=effect()}},
  setTimeout(callback){expire=callback;return 1},clearTimeout(){expire=null},
  appFetch(path,body,method,{accountId,signal}){
   assert.equal(accountId,identity.accountId)
   if(method==='GET')return Promise.resolve(initial)
   return new Promise((resolve,reject)=>{
    reply=v=>resolve({...identity,...body,saved:true,...v})
    signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true})
   })
  }}
 const invokePreferences=new Function(...Object.keys(deps),hook.slice(hook.indexOf('export default function')).replace('export default ','')+';return useCoachSkillPreference')(...Object.values(deps))
 const render=()=>{i=0;return invokePreferences(identity.accountId,identity.personaId,identity.mode)}
 render()
 await new Promise(resolve=>setImmediate(resolve))
 render().change({empathy:3})
 const write=render().save()
 assert.equal(render().busy,true)
 reply({version:'11111111-1111-4111-8111-111111111111'})
 await write
 assert.equal(render().message,'saved')
 render().changeVoicePreferences({pace:9})
 assert.equal(render().message,'unsaved')
 const stale=render().save()
 reply({version:'11111111-1111-4111-8111-111111111111'})
 await stale
 assert.equal(render().message,'unconfirmed')
 const pending=render().save()
 expire()
 await pending
 assert.equal(render().busy,false)
 assert.equal(render().voicePreferences.pace,9)
 assert.equal(render().message,'unconfirmed')
 const switched=render().save()
 reply({accountId:'another-owner',version:'22222222-2222-4222-8222-222222222222'})
 await switched
 assert.equal(render().status,'error')
 assert.deepEqual(render().values,{})
 assert.deepEqual(render().voicePreferences,{})
 assert.equal(render().settings,null)
 cleanup()
 assert.match(editor,/onCancel=\{event=>\{event.preventDefault\(\);if\(!preference.busy\)onClose\(\)/)
 assert.match(editor,/ref=\{closeRef\}[^>]*disabled=\{preference.busy\}/)
})
