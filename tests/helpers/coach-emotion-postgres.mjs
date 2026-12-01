// Invoked only after the existing isolated-DB guard and synthetic setup.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {emotionDocument as syntheticDocument} from './coach-emotion-fixtures.mjs'
import miraCandidate from '../../docs/coaching/emotion-mira-two-anchor-v1.json' with {type:'json'}
const emotionDocument=options=>syntheticDocument({...options,authored:true})
import {changeCoachEmotionStudio,readCoachEmotionStudio,readSessionEmotionVideo,withSessionEmotion} from '../../lib/app/coach-emotion-studio.js'

export async function verifyCoachEmotionPostgres({db,as,config,actor}){
 const account=actor.id,owner={...actor,email:'andy.litvinov@gmail.com'} // same existing allowlist fixture; no login/token
 const table='app_private.hh_coach_emotion_video_releases'
 await db.query(`
  create table app_private.hh_coach_reaction_video_assets(video_id text primary key,persona_id text,block_id text,revision text,camera_group text,sha256 text,metadata jsonb);
  create table app_private.hh_coach_video_artistic_reviews(persona_id text,source_id text,owner_label text,tags text[],status text,intensity int,source_url text,review_version text,runtime_approved boolean check(not runtime_approved));
  create table app_private.hh_coach_emotion_video_mapping(release_id text,persona_id text,reaction_id text,camera_group text,video_id text);
  alter table app_private.hh_coach_reaction_video_assets enable row level security;
  alter table app_private.hh_coach_video_artistic_reviews enable row level security;
  alter table app_private.hh_coach_emotion_video_mapping enable row level security;
  revoke all on app_private.hh_coach_reaction_video_assets,app_private.hh_coach_video_artistic_reviews,app_private.hh_coach_emotion_video_mapping from public,anon,authenticated,service_role;
  grant usage on schema app_private to anon,authenticated,service_role;
 `)
 await db.query(await readFile(new URL('../../supabase/migrations/20261201061500_coach_emotion_video_releases_v2.sql',import.meta.url),'utf8'))
 const change=input=>changeCoachEmotionStudio(config,owner,{operationId:randomUUID(),...input})
 const draft=emotionDocument()
 for(const mutate of [d=>d.acceptance.clientTranscript='must never persist',d=>d.anchors[0].privateNote='must never persist',d=>d.assets[0].providerSecret='must never persist']){
  const bad=structuredClone(draft);mutate(bad)
  await assert.rejects(()=>change({action:'create',releaseId:bad.releaseId,expectedRevision:0,document:bad}),{code:'EMOTION_DOCUMENT_INVALID'})
 }
 const create={action:'create',releaseId:draft.releaseId,expectedRevision:0,document:draft,operationId:randomUUID()}
 assert.equal((await changeCoachEmotionStudio(config,owner,create)).revision,1)
 assert.deepEqual(await changeCoachEmotionStudio(config,owner,create),{saved:true,already:true})
 await assert.rejects(()=>changeCoachEmotionStudio(config,owner,{...create,document:{...draft,policy:{holdMs:1000}}}),{code:'EMOTION_OPERATION_CONFLICT'})
 assert.equal((await as(account,c=>c.query('select * from '+table))).rowCount,0,'normal backend actor cannot read editorial drafts')
 await assert.rejects(()=>as(account,c=>c.query('insert into '+table+'(release_id,persona_id,camera_group,document,document_sha256) values($1,$2,$3,$4,$5)',
  ['foreign-draft','mira','primary',{...draft,releaseId:'foreign-draft'},'a'.repeat(64)])),/row-level security/i)
 await assert.rejects(()=>change({action:'save',releaseId:draft.releaseId,expectedRevision:0,document:draft}),{code:'EMOTION_REVISION_CONFLICT'})
 // Null JSON comparisons must not evade identity constraints even for an admin.
 await assert.rejects(()=>db.query('insert into '+table+'(release_id,persona_id,camera_group,document,document_sha256) values($1,$2,$3,$4,$5)',
  ['empty','mira','primary',{},'a'.repeat(64)]),/check constraint/i)
 const unreviewed=structuredClone(draft);unreviewed.assets[0].artisticApproved=false
 await change({action:'save',releaseId:draft.releaseId,expectedRevision:1,document:unreviewed})
 await assert.rejects(()=>change({action:'publish',releaseId:draft.releaseId,expectedRevision:2}),{code:'EMOTION_ASSET_UNREVIEWED'})
 await change({action:'save',releaseId:draft.releaseId,expectedRevision:2,document:draft})
 const published=await change({action:'publish',releaseId:draft.releaseId,expectedRevision:3})
 assert.equal(published.status,'published');assert.equal(published.revision,4)
 await assert.rejects(()=>change({action:'save',releaseId:draft.releaseId,expectedRevision:4,document:draft}),{code:'EMOTION_RELEASE_IMMUTABLE'})
 await assert.rejects(()=>db.query('update '+table+' set revision=revision+1 where release_id=$1',[draft.releaseId]),/EMOTION_RELEASE_IMMUTABLE/)
 assert.equal((await as(account,c=>c.query('select * from '+table))).rowCount,1)
 const target={personaId:'mira',sessionId:'synthetic-visit',mode:'coach',expiresAt:Date.now()+3600000}
 const env={HH_COACH_EMOTION_VIDEO_ENABLED:'true'}
 assert.equal(await readSessionEmotionVideo(config,owner,target,{}),null)
 assert.equal(await readSessionEmotionVideo(config,owner,target,env),null,'published is not activated')
 await change({action:'activate',releaseId:draft.releaseId,expectedRevision:4,expectedRolloutRevision:0})
 assert.equal(await readSessionEmotionVideo(config,actor,target,env),null,'unaccepted pilot is owner-only')
 const pilot=await readSessionEmotionVideo(config,owner,target,env)
 assert.ok(pilot);assert.equal(pilot.sessionId,target.sessionId)
 assert.equal(pilot.assets.length,4);assert.equal(pilot.acceptance,undefined)
 assert.equal(pilot.assets[0].catalogVideoId,undefined)
 assert.equal(pilot.anchors[0].sourceUrl,undefined)
 const result={mode:'ai',message:'I hear you.',personaId:'mira'},session={clientSessionId:target.sessionId,personaId:'mira',startedAt:Date.now(),turnCount:2}
 const checkpoint=await withSessionEmotion(config,owner,result,{session,input:{message:'I am afraid'},includeMedia:true},env)
 assert.equal(checkpoint.emotionState.decision.priority,'distress')
 assert.equal(checkpoint.emotionVideo.sessionId,target.sessionId)
 const acquaintance={id:target.sessionId,personaId:'mira',deadlineAt:Date.now()+180000,revision:3,
  turns:[{role:'user',content:'I am afraid.'},{role:'assistant',content:'I hear you.'}]}
 const friend=await withSessionEmotion(config,owner,{}, {session:acquaintance,entryKind:'acquaintance'},env)
 assert.equal(friend.emotionState.decision.mode,'friend');assert.equal(friend.emotionState.decision.priority,'distress')
 const pending=await withSessionEmotion(config,owner,{}, {session:{...acquaintance,pending:true},entryKind:'acquaintance'},env)
 assert.equal(pending.emotionState.enabled,true);assert.equal(pending.emotionState.decision,undefined)
 const ended=await withSessionEmotion(config,owner,{}, {session:{...acquaintance,phase:'ended'},entryKind:'acquaintance'},env)
 assert.equal(ended.emotionState.enabled,false)

 assert.deepEqual(result,{mode:'ai',message:'I hear you.',personaId:'mira'},'visual metadata does not alter stored source object')
 await db.query('begin');await db.query('lock table '+table+' in access exclusive mode')
 const waited=Date.now()
 try{
  const fast=await withSessionEmotion(config,owner,result,{session},env)
  assert.equal(fast.message,result.message);assert.equal(fast.emotionState.enabled,false)
  assert.ok(Date.now()-waited<400,'a blocked visual catalog must not wait for its 800ms database timeout')
 }finally{await db.query('rollback')}

 const max=emotionDocument({personaId:'max',releaseId:'synthetic-max-v1'})
 max.acceptance.signedInReceipt=max.acceptance.technicalReceipt;max.acceptance.mobileSafariReceipt=max.acceptance.technicalReceipt
 await change({action:'create',releaseId:max.releaseId,expectedRevision:0,document:max})
 await change({action:'publish',releaseId:max.releaseId,expectedRevision:1})
 await assert.rejects(()=>change({action:'activate',releaseId:max.releaseId,expectedRevision:2,expectedRolloutRevision:0}),{code:'EMOTION_MIRA_PILOT_REQUIRED'})
 // Acceptance creates a new immutable version; it cannot rewrite the pilot.
 const accepted=emotionDocument({releaseId:'synthetic-emotion-v2'})
 accepted.acceptance.signedInReceipt=accepted.acceptance.technicalReceipt;accepted.acceptance.mobileSafariReceipt=accepted.acceptance.technicalReceipt
 await change({action:'create',releaseId:accepted.releaseId,expectedRevision:0,document:accepted})
 await change({action:'publish',releaseId:accepted.releaseId,expectedRevision:1})
 await assert.rejects(()=>change({action:'activate',releaseId:accepted.releaseId,expectedRevision:2,expectedRolloutRevision:0}),{code:'EMOTION_REVISION_CONFLICT'})
 await change({action:'activate',releaseId:accepted.releaseId,expectedRevision:2,expectedRolloutRevision:1})
 assert.equal((await readSessionEmotionVideo(config,actor,target,env)).releaseId,accepted.releaseId)
 await change({action:'activate',releaseId:max.releaseId,expectedRevision:2,expectedRolloutRevision:0})
 assert.equal(await readSessionEmotionVideo(config,actor,{...target,personaId:'max'},env),null,'default personas remain Mira-only')
 assert.ok(await readSessionEmotionVideo(config,actor,{...target,personaId:'max'},{...env,HH_COACH_EMOTION_VIDEO_PERSONAS:'mira,max'}))
 await change({action:'rollback',releaseId:draft.releaseId,expectedRevision:4,expectedRolloutRevision:2})
 assert.equal((await readSessionEmotionVideo(config,owner,target,env)).releaseId,draft.releaseId)
 assert.equal(await readSessionEmotionVideo(config,actor,target,env),null,'rollback retains pilot scope')
 await change({action:'disable',releaseId:draft.releaseId,expectedRevision:4,expectedRolloutRevision:3})
 assert.equal(await readSessionEmotionVideo(config,owner,target,env),null)
 const disabled=await withSessionEmotion(config,owner,result,{session},env)
 assert.equal(disabled.emotionState.enabled,false)
 for(const name of ['hh_coach_emotion_video_releases','hh_coach_emotion_video_rollout','hh_coach_emotion_video_audit','hh_coach_reaction_video_assets','hh_coach_video_artistic_reviews','hh_coach_emotion_video_mapping']){
  const target='app_private.'+name
  const permissions=(await db.query("select has_table_privilege('anon',$1,'SELECT') as anon_read,has_table_privilege('authenticated',$1,'SELECT') as authenticated_read,has_table_privilege('service_role',$1,'SELECT') as service_read",[target])).rows[0]
  assert.deepEqual(permissions,{anon_read:false,authenticated_read:false,service_read:false})
  for(const role of ['anon','authenticated','service_role']){
   await db.query('begin')
   try{await db.query('set local role '+role);await assert.rejects(()=>db.query('select * from '+target),/permission denied/i)}finally{await db.query('rollback')}
  }
 }
 assert.equal((await as(account,c=>c.query('select * from app_private.hh_coach_emotion_video_audit'))).rowCount,0)
 await assert.rejects(()=>as(account,c=>c.query('update app_private.hh_coach_emotion_video_audit set revision=99')),/permission denied/i)
 await assert.rejects(()=>as(account,c=>c.query('delete from app_private.hh_coach_emotion_video_audit')),/permission denied/i)
 // Rehearse first pointer creation in this synthetic DB. Different immutable
 // releases must not both win an expected-revision-zero activation.
 await db.query("delete from app_private.hh_coach_emotion_video_rollout where persona_id='mira' and camera_group='primary'")
 const racing=['synthetic-emotion-race-a','synthetic-emotion-race-b'].map(releaseId=>emotionDocument({releaseId}))
 for(const document of racing){
  await change({action:'create',releaseId:document.releaseId,expectedRevision:0,document})
  await change({action:'publish',releaseId:document.releaseId,expectedRevision:1})
 }
 const outcomes=await Promise.allSettled(racing.map(document=>change({action:'activate',releaseId:document.releaseId,expectedRevision:2,expectedRolloutRevision:0})))
 assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1)
 assert.equal(outcomes.find(x=>x.status==='rejected').reason.code,'EMOTION_REVISION_CONFLICT')
 const winner=(await db.query("select release_id,revision from app_private.hh_coach_emotion_video_rollout where persona_id='mira' and camera_group='primary'")).rows[0]
 assert.equal(winner.revision,1)
 await change({action:'disable',releaseId:winner.release_id,expectedRevision:2,expectedRolloutRevision:1})
 // The exact lossless-source Mira candidate must pass the same server-side
 // authored-role, camera, endpoint and admission rules as the real editor.
 // Publishing this isolated fixture is not a production activation receipt.
 await change({action:'create',releaseId:miraCandidate.releaseId,expectedRevision:0,document:miraCandidate})
 assert.equal((await change({action:'publish',releaseId:miraCandidate.releaseId,expectedRevision:1})).status,'published')
 assert.equal(miraCandidate.acceptance.signedInReceipt,undefined)
 assert.equal(miraCandidate.acceptance.mobileSafariReceipt,undefined)
 assert.equal(await readSessionEmotionVideo(config,owner,target,env),null,'creating and publishing a candidate never enable the disabled pointer')
 const studio=await readCoachEmotionStudio(config,owner)
 assert.equal(studio.inventory.assets.length,43);assert.ok(studio.audit.length>=12)
 assert.equal(studio.releases.length,6)
 assert.equal(Object.values(studio.emotionPassports).flat().length,56)
 assert.equal(studio.pilotCandidate.releaseId,miraCandidate.releaseId)
 await db.query("update app.accounts set status='inactive' where id=$1",[account])
 assert.equal((await as(account,c=>c.query('select * from '+table))).rowCount,0)
 assert.equal(await readSessionEmotionVideo(config,owner,target,env),null)
 await assert.rejects(()=>readCoachEmotionStudio(config,owner),{code:'SIGN_IN_REQUIRED'})
 await db.query("update app.accounts set status='active' where id=$1",[account])
}
