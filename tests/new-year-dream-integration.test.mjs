import test from 'node:test'
import assert from 'node:assert/strict'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME} from '../lib/coaching/new-year-dream-session.mjs'
import {newYearDreamCard,newYearDreamHref} from '../lib/coaching/new-year-dream-entry.mjs'
import {goalCoachHref} from '../lib/coaching/goal-entry-link.mjs'
import {goalTopicById} from '../lib/coaching/coach-program-topics.mjs'
import {coachCourseSessionBrief,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs'
import {resolveSessionContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {coachTimeboxState} from '../lib/coaching/session-timebox.mjs'
import {normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
test('New Year shares registered entry, versioned stages, localized protocol and advisory clock',()=>{
 for(const locale of ['ru','en','es']){
  const topic=goalTopicById(NEW_YEAR_DREAM_ID)
  assert.equal(newYearDreamCard(locale).title,topic.title[locale])
  assert.equal(newYearDreamHref(locale,'mira'),'/'+locale+'/my-coach/programs/'+NEW_YEAR_DREAM_ID+'?coach=mira')
  const query=new URL(goalCoachHref('/'+locale+'/coaching/sessions?coach=mira',NEW_YEAR_DREAM_ID),'https://local.invalid').searchParams
  assert.equal(query.get('coach'),'mira');assert.equal(query.get('goalCourse'),NEW_YEAR_DREAM_ID)
  const contract=resolveSessionContract({entryKind:'course',courseSessionId:NEW_YEAR_DREAM_ID,locale})
  assert.equal(contract.kind,'course-ready');assert.equal(contract.scenarioVersion,NEW_YEAR_DREAM_RELEASE)
  assert.equal(contract.stages.length,8);assert.equal(contract.schema.checkpoints.length,17)
  assert.ok(contract.schema.checkpoints.every(f=>f.question&&f.label))
  assert.equal(coachCourseSessionBrief(NEW_YEAR_DREAM_ID,locale,NEW_YEAR_DREAM_RELEASE).plannedSeconds,720)
  assert.match(coachCourseLiveInstruction(NEW_YEAR_DREAM_ID,locale,NEW_YEAR_DREAM_RELEASE),/explicit practice permission/)
 }
 assert.equal(resolveSessionContract({entryKind:'course',courseSessionId:NEW_YEAR_DREAM_ID,resume:true,scenarioVersion:null}).kind,'course-unavailable')
 assert.equal(coachTimeboxState(600,NEW_YEAR_DREAM_ID).targetSeconds,NEW_YEAR_DREAM_TIME.target)
 assert.equal(coachTimeboxState(600).targetSeconds,1200)
 assert.throws(()=>normalizeGeminiFreeLiveStart({courseSessionId:NEW_YEAR_DREAM_ID}),/GEMINI_LIVE_REQUEST_INVALID/)
})

test('New Year microphone navigation and reviewed policy are distinct from local private guidance',async()=>{
 const {NEW_YEAR_DREAM_LIVE_ID:id}=await import('../lib/coaching/new-year-dream-session.mjs')
 const {newYearDreamVoiceHref}=await import('../lib/coaching/new-year-dream-entry.mjs')
 const {STANDARD_SCENARIO_GROUP}=await import('../lib/coaching/standard-scenario-public.mjs')
 const {authoredStandardScenarioTemplates}=await import('../lib/coaching/protocol-template-seed.mjs')
 const {standardModuleLiveSetup}=await import('../lib/coaching/standard-module-live.mjs')
 const {thematicScenarioVersion}=await import('../lib/coaching/session-blueprint.mjs')
 const {lockedCoachSessionVoice}=await import('../lib/coaching/gemini-voice-catalog.mjs')
 assert.ok(goalTopicById(id))
 assert.ok(!STANDARD_SCENARIO_GROUP.sessions.some(s=>s.id===id))
 const {template,current}=authoredStandardScenarioTemplates().find(x=>x.template.sessionId===id)
 assert.equal(current,true)
 for(const locale of ['ru','en']){
  const href=new URL(newYearDreamVoiceHref(locale,'mira'),'https://local.invalid')
  assert.equal(href.pathname,'/'+locale+'/coaching/sessions')
  assert.deepEqual([...href.searchParams],[['coach','mira'],['goalCourse',id]])
  const setup=standardModuleLiveSetup({personaId:'mira',locale,voiceName:lockedCoachSessionVoice('mira',locale),
    courseSessionId:id,courseScenarioVersion:thematicScenarioVersion(id),
    templateVersion:template.templateVersion,template,decidedFieldIds:[]},'gemini-3.1-flash-live-preview')
  assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
  const policy=setup.systemInstruction.parts[0].text
  assert.match(policy,/the actual wish remains private/)
  assert.match(policy,/wait for an unambiguous current yes before any optional imagery/)
  assert.match(policy,/Start the response without waiting for Director guidance/)
  for(const f of template.fields)assert.ok(policy.includes(f.question[locale]),f.id)
 }
 assert.equal(newYearDreamVoiceHref('es','mira'),null)
 assert.equal(newYearDreamVoiceHref('ru','../unrecognized'),null)
})

test('targeted New Year registration inserts only the new template and exact head',async()=>{
 const {NEW_YEAR_DREAM_LIVE_ID:id}=await import('../lib/coaching/new-year-dream-session.mjs')
 const {seedProtocolTemplates,verifyProtocolTemplateParity,authoredStandardScenarioTemplates}=await import('../lib/coaching/protocol-template-seed.mjs')
 const {template}=authoredStandardScenarioTemplates().find(x=>x.template.sessionId===id)
 const rows=[],heads=[],calls=[]
 const db={async query(sql,args=[]){
   calls.push({sql,args})
   if(sql.includes('any($1::text[])'))assert.deepEqual(args,[[id]])
   else assert.equal(args[0],id)
   if(sql.startsWith('insert into app_private.protocol_templates')){
    if(!rows.length)rows.push({session_id:id,release_id:'',version:args[2],payload:args[3]})
    return {rows:[]}
   }
   if(sql.startsWith('select payload'))return {rows}
   if(sql.startsWith('insert into app_private.protocol_template_heads')){
    if(!heads.length)heads.push({session_id:id,release_id:'',version:args[2]})
    return {rows:[]}
   }
   if(sql.includes('from app_private.protocol_template_heads'))return {rows:heads}
   if(sql.includes('from app_private.protocol_templates'))return {rows}
   assert.fail('Unexpected registry query: '+sql)
 }}
 const scope={standardModuleId:id}
 assert.deepEqual(await seedProtocolTemplates(db,scope),{current:1,versions:1})
 assert.deepEqual(await seedProtocolTemplates(db,scope),{current:1,versions:1})
 assert.deepEqual(await verifyProtocolTemplateParity(db,scope),{current:1,versions:1,publishedVersions:1})
 heads[0].version='different-reviewed-version'
 await assert.rejects(verifyProtocolTemplateParity(db,scope),/PROTOCOL_HEAD_MISMATCH/)
 assert.equal(rows[0].payload.templateVersion,template.templateVersion)
 assert.equal(calls.filter(r=>/^(update|delete|alter)/.test(r.sql)).length,0)
 const count=calls.length
 await assert.rejects(seedProtocolTemplates(db,{standardModuleId:'external'}),/PROTOCOL_SEED_UNKNOWN_STANDARD_MODULE/)
 await assert.rejects(seedProtocolTemplates(db,{standardModuleId:id,standardModulesOnly:true}),/PROTOCOL_SEED_SCOPE_CONFLICT/)
 assert.equal(calls.length,count)
})
