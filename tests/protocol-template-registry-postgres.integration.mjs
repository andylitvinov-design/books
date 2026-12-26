import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import pg from 'pg'
import {boundariesLessons} from '../lib/commerce/personal-boundaries-offer.mjs'
import {randomUUID} from 'node:crypto'
import {bindCourseProtocolTemplate,thematicRegistrySession} from '../lib/app/course-protocol-run-template.js'
import {resolveSessionContract,coachCourseProtocolGuidance} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {BUSINESS_DAYBOOK_COACH_IDS} from '../lib/coaching/business-daybook-coach-scenarios.mjs'
import { authoredProtocolTemplates, seedProtocolTemplates, verifyProtocolTemplateParity } from '../lib/coaching/protocol-template-seed.mjs'
import {bindClarityRunTemplates,resolveClarityDayTemplate} from '../lib/app/clarity-protocol-templates.js'
import {ACTIVE_CLARITY_DIALOGUE_RELEASE} from '../lib/coaching/clarity-scenario-releases.mjs'
import { validateProtocolTemplate } from '../lib/coaching/protocol-template-contract.mjs'
import { readProtocolStudio, resolveProtocolTemplate, writeProtocolStudio,resolveExpressAnalysisPrompt } from '../lib/app/protocol-template-registry.js'
import {authoredExpressAnalysisTemplate} from '../lib/coaching/express-analysis-session-template.mjs'

const connectionString=process.env.HH_PROTOCOL_REGISTRY_TEST_URL
const actor='00000000-0000-4000-8000-000000000001'
test('isolated registry migration, exact reads, immutable pins, seed, publication CAS, rollback and RLS',{skip:!connectionString},async()=>{
  const url=new URL(connectionString)
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.pathname==='/hh_protocol_registry_test')
  const pool=new pg.Pool({connectionString})
  const tx=async(editor,fn,owner=actor)=>{
    const c=await pool.connect()
    try{
      await c.query('begin')
      await c.query('set local role hh_app_backend')
      await c.query("select set_config('request.jwt.claim.sub',$1,true)",[owner])
      if(editor)await c.query("select set_config('hh.protocol_editor','1',true)")
      const value=await fn(c)
      await c.query('commit')
      return value
    }catch(error){await c.query('rollback');throw error}
    finally{c.release()}
  }
  const db=await pool.connect()
  try{
    // New dedicated database only. Existing roles may be shared with another isolated suite.
    for(const role of ['anon','authenticated','hh_app_backend']){
      const r=await db.query('select 1 from pg_roles where rolname=$1',[role])
      if(!r.rowCount)await db.query('create role '+role)
    }
    await db.query(`create schema auth; create schema app_private;
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function app_private.session_active() returns boolean language sql stable as $$select auth.uid() is not null$$;
      grant usage on schema auth,app_private to hh_app_backend;`)
    await db.query(await readFile(new URL('../supabase/migrations/20261130183359_protocol_template_registry.sql',import.meta.url),'utf8'))
    const inventory=authoredProtocolTemplates()
    const ground=inventory.find(item=>item.current&&item.template.sessionId==='anti_stress_ground').template
    const clarityDay=inventory.find(item=>item.current&&item.template.sessionId==='clarity_day_2').template
    for(const [source,corrupt] of [[ground,t=>{t.fields[0].kind='unknown'}],
      [ground,t=>{t.fields.find(field=>field.kind==='choice').choices=['same','same']}],
      [ground,t=>{t.artifacts.push(t.artifacts[0])}],[ground,t=>{t.stages[1].from=-1}],
      [clarityDay,t=>{t.fields.find(field=>field.requiresConsent).requiresConsent='missing'}]]){
      const draft=structuredClone(source);corrupt(draft)
      assert.throws(()=>validateProtocolTemplate(draft),{code:'INVALID_PROTOCOL_TEMPLATE'})
    }
    // The free release can stand on its own before the purchase relation,
    // paid edition and other protocols exist. Check the complete empty registry.
    const trial={boundariesTrialOnly:true}
    await assert.rejects(verifyProtocolTemplateParity(db,trial),/PROTOCOL_SEED_CONTENT_MISMATCH/)
    await db.query('begin')
    try {
      for(let pass=0;pass<2;pass++){
        assert.deepEqual(await seedProtocolTemplates(db,trial),{current:3,versions:3})
        assert.deepEqual(await verifyProtocolTemplateParity(db,trial),{current:3,versions:3,publishedVersions:3})
      }
      for(const relation of ['protocol_templates','protocol_template_heads']){
        const rows=await db.query('select session_id from app_private.'+relation)
        assert.deepEqual(rows.rows.map(row=>row.session_id).sort(),boundariesLessons.slice(0,3).sort())
      }
    }finally{await db.query('rollback')}
    await assert.rejects(verifyProtocolTemplateParity(db,trial),/PROTOCOL_SEED_CONTENT_MISMATCH/)
    // Bind the trial while no paid template or purchase table exists.
    await seedProtocolTemplates(db,trial)
    await db.query('create schema app; create table app.accounts(id uuid primary key)')
    await db.query(await readFile(new URL('../supabase/migrations/20261201000001_protocol_template_run_bindings.sql',import.meta.url),'utf8'))
    const secondOwner=randomUUID(),runId=randomUUID()
    await db.query('insert into app.accounts(id) values ($1),($2)',[actor,secondOwner])
    assert.equal((await db.query("select to_regclass('app_private.course_purchase_orders') as orders")).rows[0].orders,null)
    for(const [index,courseSessionId] of boundariesLessons.entries()){
      const protocolId=randomUUID()
      const bindLesson=(owner,options)=>tx(false,c=>bindCourseProtocolTemplate(c,{id:owner},
        {protocolId,courseSessionId,required:true,...options}),owner)
      if(index>=3){
        await assert.rejects(bindLesson(actor,{create:true}),{code:'COURSE_ACCESS_UNAVAILABLE'})
        continue
      }
      const pinned=await bindLesson(actor,{create:true})
      assert.equal(pinned.sessionId,courseSessionId)
      assert.deepEqual(await bindLesson(actor,{mustExist:true}),pinned)
      await assert.rejects(bindLesson(secondOwner,{mustExist:true}),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
    }
    await seedProtocolTemplates(db)
    const analysisKey={sessionId:'express_analysis_v1',releaseId:'express-coaching-v2'}
    const initialPrompt=await tx(false,c=>resolveExpressAnalysisPrompt(c))
    assert.deepEqual(initialPrompt.template,authoredExpressAnalysisTemplate())
    const promptEdit={...analysisKey,action:'save',expectedHeadRevision:1,expectedDraftRevision:0,
      edits:[{collection:'sessionPrompt',id:'sessionPrompt',property:'body',locale:'ru',text:initialPrompt.template.sessionPrompt.body.ru+' Уточнение.'}]}
    await assert.rejects(tx(false,c=>writeProtocolStudio(c,actor,promptEdit)))
    await tx(true,c=>writeProtocolStudio(c,actor,promptEdit))
    const draftPrompt=await tx(true,c=>writeProtocolStudio(c,actor,{...analysisKey,action:'preview',expectedHeadRevision:1,expectedDraftRevision:1,edits:[]}))
    assert.notEqual(draftPrompt.preview.sessionPrompt.sha256,initialPrompt.pin.promptSha256)
    await tx(true,c=>writeProtocolStudio(c,actor,{...analysisKey,action:'publish',expectedHeadRevision:1,expectedDraftRevision:1}))
    const newPrompt=await tx(false,c=>resolveExpressAnalysisPrompt(c))
    assert.notEqual(newPrompt.pin.templateVersion,initialPrompt.pin.templateVersion)
    assert.deepEqual(await tx(false,c=>resolveExpressAnalysisPrompt(c,initialPrompt.pin)),initialPrompt)
    await assert.rejects(tx(false,c=>resolveExpressAnalysisPrompt(c,{...initialPrompt.pin,templateSha256:'0'.repeat(64)})))
    await tx(true,c=>writeProtocolStudio(c,actor,{...analysisKey,action:'rollback',expectedHeadRevision:2,expectedDraftRevision:0,version:initialPrompt.pin.templateVersion}))
    assert.deepEqual(await tx(false,c=>resolveExpressAnalysisPrompt(c)),initialPrompt)
    assert.deepEqual(await tx(false,c=>resolveExpressAnalysisPrompt(c,newPrompt.pin)),newPrompt)
    const intelligenceKey={sessionId:'hh_coach_intelligence',releaseId:'catalog-v1'}
    await assert.rejects(tx(false,c=>resolveProtocolTemplate(c,intelligenceKey)),{code:'PROTOCOL_TEMPLATE_MISSING'})
    const intelligenceSeed=await tx(false,c=>resolveProtocolTemplate(c,{...intelligenceKey,allowIntelligence:true}))
    assert.equal(intelligenceSeed.fields.length,210)
    assert.equal(intelligenceSeed.fields.filter(f=>f.intelligence.publicApproved).length,12)
    const quote=intelligenceSeed.fields.find(f=>f.id==='epictetus_enchiridion_1').intelligence
    const retire={...quote,status:'retired',publicApproved:false}
    const editIntelligence={...intelligenceKey,action:'save',expectedHeadRevision:1,expectedDraftRevision:0,entry:retire}
    await assert.rejects(tx(false,c=>writeProtocolStudio(c,actor,editIntelligence)))
    await tx(true,c=>writeProtocolStudio(c,actor,editIntelligence))
    const publishIntelligence={...intelligenceKey,action:'publish',expectedHeadRevision:1,expectedDraftRevision:1}
    await assert.rejects(tx(true,c=>writeProtocolStudio(c,actor,publishIntelligence)),{code:'PUBLIC_INTELLIGENCE_APPROVAL_REQUIRED'})
    await tx(true,c=>writeProtocolStudio(c,actor,{...publishIntelligence,publicProviderApproved:true}))
    assert.equal((await tx(false,c=>resolveProtocolTemplate(c,{...intelligenceKey,allowIntelligence:true}))).fields.find(f=>f.id===quote.id).intelligence.status,'retired')
    await tx(true,c=>writeProtocolStudio(c,actor,{...intelligenceKey,action:'rollback',expectedHeadRevision:2,expectedDraftRevision:0,version:intelligenceSeed.templateVersion,publicProviderApproved:true}))
    const methodKey={sessionId:'hh_public_methodology',releaseId:'free-public-v1'}
    const publicSeed=await tx(false,c=>resolveProtocolTemplate(c,methodKey))
    assert.equal(publicSeed.fields.length,8)
    await tx(true,c=>writeProtocolStudio(c,actor,{...methodKey,action:'save',expectedHeadRevision:1,expectedDraftRevision:0,edits:[{collection:'fields',id:'values',property:'question',locale:'en',text:'A fictional public example about values.'}]}))
    const methodPublish={...methodKey,action:'publish',expectedHeadRevision:1,expectedDraftRevision:1}
    await assert.rejects(tx(true,c=>writeProtocolStudio(c,actor,methodPublish)),{code:'PUBLIC_METHODOLOGY_APPROVAL_REQUIRED'})
    assert.equal((await tx(false,c=>resolveProtocolTemplate(c,methodKey))).templateVersion,publicSeed.templateVersion)
    await tx(true,c=>writeProtocolStudio(c,actor,{...methodPublish,publicProviderApproved:true}))
    assert.equal((await tx(false,c=>resolveProtocolTemplate(c,methodKey))).fields.find(f=>f.id==='values').question.en,'A fictional public example about values.')
    await tx(true,c=>writeProtocolStudio(c,actor,{...methodKey,action:'rollback',expectedHeadRevision:2,expectedDraftRevision:0,version:publicSeed.templateVersion,publicProviderApproved:true}))
    for(const {template} of inventory){
      const actual=await tx(false,c=>resolveProtocolTemplate(c,{...template,allowIntelligence:template.sessionId==='hh_coach_intelligence'}))
      assert.deepEqual(actual,template)
    }
    const clarity=inventory.find(({current,template})=>current&&template.sessionId==='clarity_day_1').template
    const clarityStudio=await tx(true,c=>readProtocolStudio(c,clarity))
    const clarityVersions=inventory.filter(({template})=>template.sessionId===clarity.sessionId)
    assert.deepEqual(new Set(clarityStudio.versions.map(row=>row.release_id)),new Set(clarityVersions.map(({template})=>template.releaseId)))
    assert.equal(clarity.fields.find(field=>field.id==='situation').label.en,'Current situation')
    // Supported release IDs can share a scenario version and still address different snapshots.
    for(const version of clarityStudio.versions){
      const template=await tx(true,c=>resolveProtocolTemplate(c,{sessionId:clarity.sessionId,releaseId:version.release_id,templateVersion:version.version}))
      assert.equal(template.releaseId,version.release_id)
    }
    const introduction={sessionId:'acquaintance'}
    const activeIntroduction=await tx(false,c=>resolveProtocolTemplate(c,introduction))
    assert.equal(activeIntroduction.templateVersion,'hh-coach-acquaintance-v5-topics-v1')
    const v3=await tx(false,c=>resolveProtocolTemplate(c,{...introduction,templateVersion:'hh-coach-acquaintance-v3'}))
    const v4=await tx(false,c=>resolveProtocolTemplate(c,{...introduction,templateVersion:'hh-coach-acquaintance-v4'}))
    assert.deepEqual(v3.stages.map(stage=>stage.to),[25,45,75,105,145,180])
    assert.deepEqual(v4.stages.map(stage=>stage.to),[25,55,85,115,145,180])
    // Both historical releases used Q01–Q20 in identical order, wording and stages.
    assert.deepEqual(v3.fields.map(field=>field.questionId),Array.from({length:20},(_,i)=>'Q'+String(i+1).padStart(2,'0')))
    assert.deepEqual(v3.fields,v4.fields)
    await assert.rejects(tx(false,c=>resolveProtocolTemplate(c,{...introduction,templateVersion:'hh-coach-acquaintance-v2'})),{code:'PROTOCOL_TEMPLATE_MISSING'})
    const releaseId=ACTIVE_CLARITY_DIALOGUE_RELEASE
    const clarityKey={sessionId:'clarity_day_2',releaseId}
    const run={dialogueRelease:releaseId}
    const original=await tx(false,c=>bindClarityRunTemplates(c,run,{required:true}))
    const before=original.protocolTemplates[1]
    const edited='Какой вопрос вы хотите прояснить сегодня?'
    await tx(true,c=>writeProtocolStudio(c,actor,{...clarityKey,action:'save',expectedHeadRevision:1,expectedDraftRevision:0,
      edits:[{collection:'fields',id:before.fields[0].id,property:'question',locale:'ru',text:edited}]}))
    await tx(true,c=>writeProtocolStudio(c,actor,{...clarityKey,action:'publish',expectedHeadRevision:1,expectedDraftRevision:1}))
    const latest=await tx(false,c=>bindClarityRunTemplates(c,run,{required:true}))
    assert.equal(latest.protocolTemplates[1].fields[0].question.ru,edited)
    assert.notEqual(latest.protocolTemplates[1].templateVersion,before.templateVersion)
    assert.deepEqual(await tx(false,c=>bindClarityRunTemplates(c,original,{archived:true})),original)
    assert.deepEqual((await tx(false,c=>bindClarityRunTemplates(c,run,{required:true,archived:true}))).protocolTemplates,original.protocolTemplates)
    const historical=await tx(false,c=>resolveClarityDayTemplate(c,{day:2,dialogueRelease:null,archived:true}))
    assert.equal(historical.releaseId,'clarity-20261128-topic')
    assert.notEqual(historical.releaseId,before.releaseId)
    const tampered=structuredClone(original)
    tampered.protocolTemplates[1]=historical
    await assert.rejects(tx(false,c=>bindClarityRunTemplates(c,tampered,{archived:true})),/MISSING/)
    await tx(true,c=>writeProtocolStudio(c,actor,{...clarityKey,action:'rollback',expectedHeadRevision:2,expectedDraftRevision:0,version:before.templateVersion}))
    // Exercise all seven authored Express editions through the actual registry,
    // immutable owner-scoped binding and seed upgrade in disposable Postgres.
    // No provider token, client answer or production data is used.
    const express=inventory.filter(e=>e.current&&e.template.sessionId.startsWith('express_relax_')).map(e=>e.template)
    assert.equal(express.length,7)
    const pins=[]
    for(const template of express){
      const legacy=inventory.find(e=>!e.current&&e.template.sessionId===template.sessionId&&e.template.schemaVersion.startsWith('hh-express-relax-private-v1-')).template
      const current=await tx(false,c=>resolveProtocolTemplate(c,{sessionId:template.sessionId}))
      assert.deepEqual(current,template)
      const binding={protocolId:randomUUID(),courseRunId:runId,courseSessionId:template.sessionId}
      const bindExpress=(options,owner=actor)=>tx(false,c=>bindCourseProtocolTemplate(c,{id:owner},{...binding,...options}),owner)
      assert.deepEqual(await bindExpress({required:true,create:true,templateVersion:legacy.templateVersion}),legacy)
      assert.deepEqual(await bindExpress({required:true,mustExist:true}),legacy)
      await assert.rejects(bindExpress({required:true,mustExist:true},secondOwner),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
      await assert.rejects(bindExpress({required:true,mustExist:true,courseSessionId:express.find(x=>x.sessionId!==template.sessionId).sessionId}),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
      pins.push({template,legacy,bindExpress})
      await db.query('update app_private.protocol_template_heads set version=$2,revision=1 where session_id=$1 and release_id=$3',[template.sessionId,legacy.templateVersion,template.releaseId])
    }
    const [editing,customized]=pins
    const editExpress=({legacy})=>({sessionId:legacy.sessionId,releaseId:legacy.releaseId,action:'save',expectedHeadRevision:1,expectedDraftRevision:0,
      edits:[{collection:'fields',id:legacy.fields[0].id,property:'question',locale:'en',text:'An editor-owned draft question.'}]})
    await tx(true,c=>writeProtocolStudio(c,actor,editExpress(editing)))
    await tx(true,c=>writeProtocolStudio(c,actor,editExpress(customized)))
    await tx(true,c=>writeProtocolStudio(c,actor,{sessionId:customized.legacy.sessionId,releaseId:customized.legacy.releaseId,action:'publish',expectedHeadRevision:1,expectedDraftRevision:1}))
    const customBefore=await tx(false,c=>resolveProtocolTemplate(c,{sessionId:customized.legacy.sessionId}))
    await db.query('begin')
    try{await seedProtocolTemplates(db);await verifyProtocolTemplateParity(db);await db.query('commit')}
    catch(error){await db.query('rollback');throw error}
    for(const pin of pins){
      const {template,legacy,bindExpress}=pin
      const current=await tx(false,c=>resolveProtocolTemplate(c,{sessionId:template.sessionId}))
      assert.deepEqual(current,pin===editing?legacy:pin===customized?customBefore:template)
      assert.deepEqual(await bindExpress({required:true,mustExist:true}),legacy)
      const head=(await db.query('select revision from app_private.protocol_template_heads where session_id=$1 and release_id=$2',[template.sessionId,template.releaseId])).rows[0]
      assert.equal(head.revision,pin===editing?1:2)
    }
    const draft=await tx(true,c=>readProtocolStudio(c,editing.legacy))
    assert.equal(draft.draft.parent_revision,1)
    assert.equal(draft.draft.payload.fields[0].question.en,'An editor-owned draft question.')
    await tx(true,c=>writeProtocolStudio(c,actor,{sessionId:editing.legacy.sessionId,releaseId:editing.legacy.releaseId,action:'discard',expectedHeadRevision:1,expectedDraftRevision:1}))
    await db.query('begin')
    try{await seedProtocolTemplates(db);await verifyProtocolTemplateParity(db);await db.query('commit')}
    catch(error){await db.query('rollback');throw error}
    assert.deepEqual(await tx(false,c=>resolveProtocolTemplate(c,{sessionId:editing.template.sessionId})),editing.template)
    assert.deepEqual(await editing.bindExpress({required:true,mustExist:true}),editing.legacy)
    assert.equal((await db.query('select revision from app_private.protocol_template_heads where session_id=$1 and release_id=$2',[editing.template.sessionId,editing.template.releaseId])).rows[0].revision,2)
    assert.equal(BUSINESS_DAYBOOK_COACH_IDS.every(thematicRegistrySession),true)
    const course='business_daybook_1',protocolId=randomUUID(),currentBusiness=await tx(false,c=>resolveProtocolTemplate(c,{sessionId:course}))
    const scoped={protocolId,courseRunId:runId,courseSessionId:course}
    const bind=(options,owner=actor)=>tx(false,c=>bindCourseProtocolTemplate(c,{id:owner},{...scoped,...options}),owner)
    const [first,retry]=await Promise.all([bind({required:true,create:true}),bind({required:true,create:true})])
    assert.deepEqual(first,currentBusiness)
    assert.deepEqual(retry,first)
    await assert.rejects(bind({required:true,courseRunId:randomUUID()}),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
    await assert.rejects(bind({required:true,courseSessionId:'goal_result'}),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
    await assert.rejects(bind({required:true,mustExist:true},secondOwner),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
    const field=first.fields[0],question='Which business result would you like to review first?'
    await tx(true,c=>writeProtocolStudio(c,actor,{action:'save',expectedHeadRevision:1,expectedDraftRevision:0,sessionId:course,
      edits:[{collection:'fields',id:field.id,property:'question',locale:'en',text:question}]}))
    await tx(true,c=>writeProtocolStudio(c,actor,{action:'publish',expectedHeadRevision:1,expectedDraftRevision:1,sessionId:course}))
    const next=await bind({protocolId:randomUUID(),required:true,create:true})
    assert.notEqual(next.templateVersion,first.templateVersion)
    assert.deepEqual(await bind({mustExist:true,courseRunId:undefined}),first)
    const contract=resolveSessionContract({entryKind:'course',courseSessionId:course,scenarioVersion:next.schemaVersion,template:next})
    assert.equal(contract.schema.checkpoints[0].question,question)
    assert.ok(coachCourseProtocolGuidance(course,'en',next.schemaVersion,undefined,next).includes(question))
    assert.equal(coachCourseProtocolGuidance(course,'en',next.schemaVersion,undefined,next,[field.id]).includes(question),false)
    assert.equal((await bind({required:true,protocolId:randomUUID(),legacyVersion:first.templateVersion,create:true})).templateVersion,first.templateVersion)
    const key={sessionId:'anti_stress_ground'}
    const initial=await tx(false,c=>resolveProtocolTemplate(c,key))
    assert.equal(initial.stages.length,6)
    assert.equal(initial.durationSeconds,900)
    const calm=await tx(false,c=>resolveProtocolTemplate(c,{sessionId:'anti_stress_calm'}))
    assert.notDeepEqual(calm.fields.map(f=>f.id),initial.fields.map(f=>f.id))
    await assert.rejects(tx(false,c=>resolveProtocolTemplate(c,{...key,templateVersion:'absent'})),/MISSING/)
    const edit={collection:'stages',id:initial.stages[0].id,property:'label',locale:'ru',text:'Контакт с собой'}
    const save={...key,action:'save',expectedHeadRevision:1,expectedDraftRevision:0,edits:[edit]}
    await assert.rejects(tx(false,c=>writeProtocolStudio(c,actor,save)))
    await tx(true,c=>writeProtocolStudio(c,actor,save))
    assert.equal((await tx(false,c=>c.query('select count(*)::int as n from app_private.protocol_template_drafts'))).rows[0].n,0)
    const publish={...key,action:'publish',expectedHeadRevision:1,expectedDraftRevision:1}
    const attempts=await Promise.allSettled([0,1].map(()=>tx(true,c=>writeProtocolStudio(c,actor,publish))))
    assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1)
    assert.match(attempts.find(x=>x.status==='rejected').reason.message,/CONFLICT/)
    const current=await tx(false,c=>resolveProtocolTemplate(c,key))
    assert.notEqual(current.templateVersion,initial.templateVersion)
    const parity=await tx(false,c=>verifyProtocolTemplateParity(c))
    assert.equal(parity.current,inventory.filter(e=>e.current).length)
    assert.equal(parity.versions,inventory.length)
    assert.ok(parity.publishedVersions>parity.versions)
    const previousSchema=inventory.find(e=>e.template.sessionId===key.sessionId&&!e.current).template
    await db.query('begin')
    try{
      await db.query('update app_private.protocol_template_heads set version=$1 where session_id=$2',[previousSchema.templateVersion,key.sessionId])
      assert.deepEqual(await verifyProtocolTemplateParity(db),parity)
    }finally{await db.query('rollback')}
    await db.query('begin')
    try{
      await db.query('delete from app_private.protocol_template_heads where session_id=$1',[key.sessionId])
      await assert.rejects(verifyProtocolTemplateParity(db),/PROTOCOL_HEAD_MISMATCH/)
    }finally{await db.query('rollback')}

    assert.equal(current.schemaVersion,initial.schemaVersion)
    assert.equal(current.stages[0].label.ru,edit.text)
    assert.deepEqual(await tx(false,c=>resolveProtocolTemplate(c,initial)),initial)
    await seedProtocolTemplates(db)
    assert.equal((await tx(false,c=>resolveProtocolTemplate(c,key))).templateVersion,current.templateVersion)
    await tx(true,c=>writeProtocolStudio(c,actor,{...key,action:'rollback',expectedHeadRevision:2,expectedDraftRevision:0,version:initial.templateVersion}))
    assert.deepEqual(await tx(false,c=>resolveProtocolTemplate(c,key)),initial)
    assert.deepEqual(await tx(false,c=>resolveProtocolTemplate(c,current)),current)
    assert.equal((await tx(true,c=>readProtocolStudio(c,key))).audit.length,2)
    await assert.rejects(db.query("update app_private.protocol_templates set version='tampered' where session_id='anti_stress_ground'"),/IMMUTABLE/)
  } finally {
    db.release()
    await pool.end()
  }
})
