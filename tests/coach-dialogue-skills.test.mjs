import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {COACH_SKILL_KEYS,COACH_SKILL_BASE,resolveCoachSkills,coachSkillsInstruction,validCoachSkillOverrides,coachSkillsModeForNative} from '../lib/coaching/coach-dialogue-skills.mjs'
import {COACH_SKILL_CATALOG,COACH_SKILL_GROUPS,coachSkillMeaning} from '../lib/coaching/coach-skill-catalog.mjs'
import {readCoachSkillPreference,nextCoachSkillPreferences,normalizeCoachSkillWrite} from '../lib/personal-coaching/coach-skill-preferences.mjs'
test('24 traits, 120 distinct editorial anchors, all ten scores, eight complete character profiles',()=>{
 assert.equal(COACH_SKILL_KEYS.length,24)
 assert.equal(new Set(Object.values(COACH_SKILL_CATALOG).flatMap(v=>v.anchors)).size,120)
 for(const k of COACH_SKILL_KEYS){
  assert.ok(COACH_SKILL_GROUPS.includes(COACH_SKILL_CATALOG[k].group))
  for(const lang of ['en','ru','es']){assert.ok(COACH_SKILL_CATALOG[k].labels[lang]);assert.ok(COACH_SKILL_CATALOG[k].description[lang])}
  for(let n=1;n<=10;n++)assert.ok(coachSkillMeaning(k,n).instruction)
 }
 assert.deepEqual(Object.keys(COACH_SKILL_BASE).sort(),[...PUBLIC_COACH_PERSONA_IDS].sort())
 assert.equal(new Set(Object.values(COACH_SKILL_BASE).map(JSON.stringify)).size,8)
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
test('saved full snapshot survives another persona or format; clear and stale version are isolated',()=>{
 const v1='11111111-1111-4111-8111-111111111111',v2='22222222-2222-4222-8222-222222222222',v3='33333333-3333-4333-8333-333333333333'
 const settings=resolveCoachSkills('mira','relax',{empathy:4})
 const req={action:'save',confirmed:true,personaId:'mira',mode:'relax',expectedVersion:null,settings}
 let r=nextCoachSkillPreferences(undefined,req,v1)
 assert.deepEqual(readCoachSkillPreference(r,'mira','relax'),{version:v1,settings})
 assert.equal(readCoachSkillPreference(r,'mira','money').settings,null)
 r=nextCoachSkillPreferences(r,{...req,personaId:'caesar',mode:'money',settings:resolveCoachSkills('caesar','money')},v2)
 assert.deepEqual(readCoachSkillPreference(r,'mira','relax').settings,settings)
 assert.throws(()=>nextCoachSkillPreferences(r,req,v3),/CONFLICT/)
 assert.throws(()=>normalizeCoachSkillWrite({...req,settings:{empathy:5}}),/INVALID/)
 r=nextCoachSkillPreferences(r,{action:'clear',confirmed:true,personaId:'mira',mode:'relax',expectedVersion:v1},v3)
 assert.equal(readCoachSkillPreference(r,'mira','relax').settings,null)
 assert.ok(readCoachSkillPreference(r,'caesar','money').settings)
})

import {readAntiStressNativeEntry,antiStressNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'
import {issueOwnerNativeDirectToken} from '../lib/coaching/owner-native-direct-token.mjs'
test('saved settings fit native entry and become locked Gemini behavioral instructions',async()=>{
 const dialogueSkills=resolveCoachSkills('mira','relax',{empathy:2,action:10,humor:1})
 const entry={type:'hh_anti_stress_native_enter',accountId:'11111111-1111-4111-8111-111111111111',personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini',adult:true,nonpersonalOnly:true,voiceConsent:true,dialogueSkills}
 assert.ok(Buffer.byteLength(JSON.stringify(entry))<=1024)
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
 let called=0
 await issueOwnerNativeDirectToken({apiKey:'AIza'+'f'.repeat(36),model:'gemini-3.1-flash-live-preview'},parsed,'anti-stress',now+180000,{now,fetcher:async(url,options)=>{
  called++
  const body=JSON.parse(options.body)
  assert.ok(body.fieldMask.includes('systemInstruction'))
  assert.ok(body.bidiGenerateContentSetup.systemInstruction.parts[0].text.includes(expected))
  return {ok:true,json:async()=>({name:'auth_tokens/fixture-only-token'})}
 }})
 assert.equal(called,1)
})

import {coachSkillsCompactInstruction,coachSkillsModeForCourse,withCoachSkillPolicy} from '../lib/coaching/coach-dialogue-skills.mjs'
test('compact profile retains all axes, preserves non-style prompt, and routes the course format',()=>{
 const baseline=coachSkillsCompactInstruction('genie')
 assert.ok(baseline.length<1400)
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
 assert.equal(normalizePublishedCoachSkillRows(Array(24).fill({skill_key:'empathy',score:10,delta:0}), 'mira','relax'),null)
})

import {buildCoachSkillPromptDocument,COACH_SKILL_MODIFIERS,COACH_SKILL_PROMPT_SCHEMA} from '../lib/coaching/coach-dialogue-skills.mjs'
function reviewedSkillRows(id,mode){
 const variants=Array.from({length:5},(_,i)=>buildCoachSkillPromptDocument(id,mode,Object.fromEntries(COACH_SKILL_KEYS.map(key=>[key,2*i+1]))))
 return COACH_SKILL_KEYS.map((key,i)=>({skill_key:key,score:COACH_SKILL_BASE[id][key],delta:COACH_SKILL_MODIFIERS[mode][key],
  full:variants.map(d=>d.dimensions[i].instruction),compact:variants.map(d=>d.dimensions[i].compactInstruction)}))
}
test('one versioned document resolves all persona-format profiles and both provider projections',()=>{
 for(const id of PUBLIC_COACH_PERSONA_IDS)for(const mode of ['balanced','relax','money']){
  const projection=normalizePublishedCoachSkillRows(reviewedSkillRows(id,mode),id,mode)
  assert.ok(projection)
  for(let score=1;score<=10;score++){
   const overrides=Object.fromEntries(COACH_SKILL_KEYS.map(key=>[key,score]))
   const doc=buildCoachSkillPromptDocument(id,mode,overrides,projection)
   assert.equal(doc.schema,COACH_SKILL_PROMPT_SCHEMA)
   assert.equal(doc.catalogSource,'published_db')
   assert.equal(doc.dimensions.length,24)
   assert.ok(Object.isFrozen(doc)&&Object.isFrozen(doc.dimensions)&&Object.isFrozen(doc.scores))
   const full=coachSkillsInstruction(id,mode,overrides,projection),compact=coachSkillsCompactInstruction(id,mode,overrides,projection)
   assert.ok(compact.length<1400)
   for(const d of doc.dimensions){
    assert.equal(d.score,score)
    assert.equal(d.bandIndex,Math.floor((score-1)/2))
    assert.equal(d.source,'selected')
    assert.ok(full.includes(d.key+' '+score+'/10: '+d.instruction))
    assert.ok(compact.includes(d.key+' '+score+' '+d.compactInstruction))
   }
   assert.equal(full,coachSkillsInstruction(id,mode,overrides))
   assert.equal(compact,coachSkillsCompactInstruction(id,mode,overrides))
  }
 }
 const d=buildCoachSkillPromptDocument('mira','relax',{empathy:2})
 assert.equal(d.scores.empathy,2)
 assert.equal(d.dimensions.find(x=>x.key==='action').source,'character_format')
 assert.equal(d.scores.action,Math.max(1,Math.min(10,COACH_SKILL_BASE.mira.action+COACH_SKILL_MODIFIERS.relax.action)))
})
test('unvalidated, cross-persona and cross-format editorial objects cannot affect the prompt',()=>{
 const rows=reviewedSkillRows('mira','relax'),published=normalizePublishedCoachSkillRows(rows,'mira','relax')
 assert.equal(buildCoachSkillPromptDocument('mira','relax',{},published).catalogSource,'published_db')
 for(const [id,mode,editorial] of [['caesar','relax',published],['mira','money',published],['mira','relax',{...published}],['mira','relax',{base:{empathy:99},full:{empathy:['MALICIOUS']}}]]){
  const d=buildCoachSkillPromptDocument(id,mode,{},editorial)
  assert.equal(d.catalogSource,'reviewed_bundle')
  assert.deepEqual(d.scores,resolveCoachSkills(id,mode))
  assert.doesNotMatch(coachSkillsInstruction(id,mode,{},editorial),/MALICIOUS/)
 }
 assert.equal(normalizePublishedCoachSkillRows(rows.map((r,i)=>i?r:{...r,full:['unreviewed',...r.full.slice(1)]}),'mira','relax'),null)
})
test('repeated preset application changes only the profile and explicitly selected legacy axes',()=>{
 const baseline=coachSkillsCompactInstruction('genie')
 const legacy='Warmth level 5/5. Directness level 2/5. Pace: balanced. Depth: light.'
 const original={personaId:'genie',settings:{warmth:5,directness:2,pace:'balanced',depth:'light',questionsPerTurn:1},systemInstructions:['required-before',legacy,baseline,'required-after'].join('\n')}
 const first=withCoachSkillPolicy(original,'relax',{empathy:10,warmth:2,directness:10,pace:1,depth:9})
 assert.deepEqual(first.settings,{warmth:1,directness:5,pace:'slow',depth:'deep',questionsPerTurn:1})
 assert.match(first.systemInstructions,/Warmth level 1\/5. Directness level 5\/5. Pace: slow. Depth: deep./)
 const next=withCoachSkillPolicy(first,'money',{empathy:2,warmth:10,directness:4,pace:9,depth:1})
 assert.match(next.systemInstructions,/empathy 2 respect/)
 assert.match(next.systemInstructions,/Format money/)
 assert.equal(next.systemInstructions.split('SKILL PROFILE:').length,2)
 assert.ok(next.systemInstructions.startsWith('required-before\n')&&next.systemInstructions.endsWith('\nrequired-after'))
 assert.deepEqual(next.settings,{warmth:5,directness:2,pace:'fast',depth:'light',questionsPerTurn:1})
 assert.equal(withCoachSkillPolicy(next,'money',{empathy:2,warmth:10,directness:4,pace:9,depth:1}).systemInstructions,next.systemInstructions)
 assert.equal(withCoachSkillPolicy({...original,systemInstructions:baseline+'\n'+baseline},'money',{}).systemInstructions.split('SKILL PROFILE:').length,2)
})
