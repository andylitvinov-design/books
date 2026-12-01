import 'server-only'
import {createHash} from 'node:crypto'
import {transaction} from './database.js'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {AppError,requireUUID,canonicalJSON} from '../assessments/contracts.js'
import inventory from '../coaching/coach-emotion-video-registry.json' with {type:'json'}
import miraPilot from '../../docs/coaching/emotion-mira-two-anchor-v1.json' with {type:'json'}
import {EMOTION_VIDEO_SCHEMA,EMOTION_PERSONAS,validateEmotionVideoDocument} from '../coaching/coach-emotion-video-transitions.mjs'
import {COACH_EMOTION_DEFINITIONS,COACH_EMOTION_PASSPORTS} from '../coaching/coach-emotion-passports.mjs'
import {coachDirectorEmotion,serverEmotionMode} from '../coaching/coach-emotion-director.mjs'

const digest=value=>createHash('sha256').update(canonicalJSON(value)).digest('hex')
const fail=(code,status=409)=>{throw new AppError(code,status)}
const id=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9:_-]{0,119}$/.test(value)
const sourceById=new Map(inventory.assets.map(asset=>[asset.videoId,asset]))
const evidenceUrl=value=>typeof value==='string'&&value.length<=300&&
 /^https:\/\/(?:github\.com\/andylitvinov-design\/books\/|docs\.google\.com\/document\/d\/)[A-Za-z0-9/_?=#&.%-]+$/.test(value)

async function editorial(config,actor,fn){
 requireUUID(actor?.id)
 // The caller must already pass requireAdminActor(), not a browser flag.
 return transaction(config,actor,async db=>{
  await db.query("SET LOCAL statement_timeout='4000ms'")
  await db.query("select set_config('hh.coach_emotion_admin','owner_verified',true),set_config('hh.coach_emotion_actor',$1,true)",[actor.id])
  return fn(db)
 })
}
export async function readCoachEmotionStudio(config,actor){
 return editorial(config,actor,async db=>{
  const [assets,reviews,mappings,releases,rollout,audit]=await Promise.all([
   db.query('select video_id,persona_id,block_id,revision,camera_group,sha256,metadata from app_private.hh_coach_reaction_video_assets order by persona_id,video_id limit 200'),
   db.query('select persona_id,source_id,owner_label,tags,status,intensity,source_url,review_version from app_private.hh_coach_video_artistic_reviews order by persona_id,source_id limit 300'),
   db.query('select * from app_private.hh_coach_emotion_video_mapping order by persona_id,reaction_id,camera_group limit 500'),
   db.query('select release_id,persona_id,camera_group,revision,status,document,document_sha256,created_at,updated_at from app_private.hh_coach_emotion_video_releases order by updated_at desc limit 100'),
   db.query('select persona_id,camera_group,release_id,enabled,revision,updated_at from app_private.hh_coach_emotion_video_rollout order by persona_id,camera_group'),
   // Audit actors stay private to storage; the screen needs only operations.
   db.query('select operation_id,action,release_id,revision,document_sha256,previous_release_id,created_at from app_private.hh_coach_emotion_video_audit order by created_at desc limit 50'),
  ])
  return {schema:EMOTION_VIDEO_SCHEMA,inventory,pilotCandidate:miraPilot,emotionDefinitions:COACH_EMOTION_DEFINITIONS,emotionPassports:COACH_EMOTION_PASSPORTS,sourceAssets:assets.rows,ownerReviews:reviews.rows,
   reactionMappings:mappings.rows,releases:releases.rows,rollout:rollout.rows,audit:audit.rows,
   runtimeEnabled:process.env.HH_COACH_EMOTION_VIDEO_ENABLED==='true'}
 })
}

function checkDocument(document,published=false){
 if(!document||Object.keys(document).some(key=>!['schema','releaseId','personaId','cameraGroup','anchors','assets','policy','acceptance'].includes(key)))fail('EMOTION_DOCUMENT_INVALID',400)
 const only=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>keys.includes(key))
 const anchorKeys=['id','code','frameHash','referenceSha256','poster','width','height','technicalApproved','artisticApproved']
 const assetKeys=['videoId','inventoryId','catalogVideoId','sourceSha256','sha256','src','width','height','duration','frames','fps','audioTracks',
  'startAnchorId','endAnchorId','startFrameHash','endFrameHash','emotionIds','intensity','motionType','libraryTier',
  'technicalApproved','artisticApproved','fullDecode','browserSequence','safeCutPoints','ownerConfirmationReceipt','duplicateReviewReceipt']
 if(!Array.isArray(document.anchors)||document.anchors.some(anchor=>!only(anchor,anchorKeys))||
   !Array.isArray(document.assets)||document.assets.some(asset=>!only(asset,assetKeys)||
    asset.safeCutPoints!==undefined&&(!Array.isArray(asset.safeCutPoints)||asset.safeCutPoints.some(cut=>!only(cut,['frame','anchorId','frameHash','verified']))))||
   document.acceptance!==undefined&&(!only(document.acceptance,['technicalReceipt','signedInReceipt','mobileSafariReceipt'])||
    Object.values(document.acceptance).some(value=>!evidenceUrl(value))))fail('EMOTION_DOCUMENT_INVALID',400)
 const errors=validateEmotionVideoDocument(document,{published})
 if(errors.length)fail('EMOTION_'+errors[0],400)
 for(const asset of document.assets){
  const source=sourceById.get(asset.inventoryId)
  if(!source||source.runtimeCharacterId!==document.personaId||source.libraryTier==='reserve'||
    source.libraryTier!==asset.libraryTier||source.cameraGroup&&source.cameraGroup!==document.cameraGroup||
    asset.catalogVideoId!==source.catalogVideoId||
    published&&source.sourceSha256&&asset.sourceSha256!==source.sourceSha256)fail('EMOTION_SOURCE_SCOPE',400)
  if(published&&(asset.emotionIds.some(code=>!source.emotionIds.includes(code)&&
      !(code==='E00'&&['RETURN','HOLD'].includes(asset.motionType)))||
    source.intensity!==null&&!['RETURN','HOLD'].includes(asset.motionType)&&asset.intensity!==source.intensity))
   fail('EMOTION_AUTHORED_ROLE_SCOPE',400)
  if(published&&source.acceptanceRequirements.includes('owner_character_confirmation')&&
    !evidenceUrl(asset.ownerConfirmationReceipt))fail('EMOTION_CHARACTER_REVIEW_REQUIRED')
  if(published&&source.acceptanceRequirements.includes('duplicate_resolution')&&
    !evidenceUrl(asset.duplicateReviewReceipt))fail('EMOTION_DUPLICATE_REVIEW_REQUIRED')
  if(published&&source.videoId==='merlin:MER-N02:v8'&&asset.sha256===source.sourceSha256)
   fail('EMOTION_REJECTED_SOURCE_UNREPAIRED')
 }
 if(published&&!evidenceUrl(document.acceptance?.technicalReceipt))fail('EMOTION_TECHNICAL_RECEIPT_REQUIRED')
 return document
}

/** One admin operation, one DB transaction, optimistic revision and idempotency.
 * No provider call, generated asset, source overwrite or environmental toggle. */
export async function changeCoachEmotionStudio(config,actor,input){
 if(!input||Object.keys(input).some(key=>!['action','operationId','releaseId','expectedRevision','expectedRolloutRevision','document'].includes(key))||
   !['create','save','publish','activate','rollback','disable'].includes(input.action)||!id(input.releaseId)||
   !Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0)fail('EMOTION_REQUEST_INVALID',400)
 requireUUID(input.operationId)
 const fingerprint=digest(input)
 if(['create','save'].includes(input.action)){
  checkDocument(input.document)
  if(input.document.releaseId!==input.releaseId)fail('EMOTION_RELEASE_IDENTITY',400)
 }
 return editorial(config,actor,async db=>{
  await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[input.operationId])
  const prior=(await db.query('select actor_id,request_sha256 from app_private.hh_coach_emotion_video_audit where operation_id=$1',[input.operationId])).rows[0]
  if(prior){if(prior.actor_id!==actor.id||prior.request_sha256!==fingerprint)fail('EMOTION_OPERATION_CONFLICT');return {saved:true,already:true}}
  let row=(await db.query('select * from app_private.hh_coach_emotion_video_releases where release_id=$1 for update',[input.releaseId])).rows[0]
  let previousReleaseId=null
  if(input.action==='create'){
   if(row||input.expectedRevision!==0)fail('EMOTION_REVISION_CONFLICT')
   const document=input.document
   row=(await db.query(`insert into app_private.hh_coach_emotion_video_releases
    (release_id,persona_id,camera_group,document,document_sha256) values($1,$2,$3,$4,$5) returning *`,
    [input.releaseId,document.personaId,document.cameraGroup,document,digest(document)])).rows[0]
  }else{
   if(!row||row.revision!==input.expectedRevision)fail('EMOTION_REVISION_CONFLICT')
   if(['save','publish'].includes(input.action)){
    if(row.status!=='draft')fail('EMOTION_RELEASE_IMMUTABLE')
    const document=input.action==='save'?input.document:checkDocument(row.document,true)
    if(document.personaId!==row.persona_id||document.cameraGroup!==row.camera_group)fail('EMOTION_RELEASE_IDENTITY',400)
    row=(await db.query(`update app_private.hh_coach_emotion_video_releases
     set document=$2,document_sha256=$3,status=$4,revision=revision+1,updated_at=now()
     where release_id=$1 returning *`,[row.release_id,document,digest(document),input.action==='publish'?'published':'draft'])).rows[0]
   }else{
    if(row.status!=='published')fail('EMOTION_NOT_PUBLISHED')
    if(!Number.isSafeInteger(input.expectedRolloutRevision)||input.expectedRolloutRevision<0)fail('EMOTION_REVISION_CONFLICT')
    // A missing pointer row cannot be locked with SELECT FOR UPDATE. Serialize
    // its first creation too, even when two different releases race to enable.
    await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[
     'coach-emotion-rollout:'+row.persona_id+':'+row.camera_group])
    const current=(await db.query('select * from app_private.hh_coach_emotion_video_rollout where persona_id=$1 and camera_group=$2 for update',[row.persona_id,row.camera_group])).rows[0]
    if((current?.revision||0)!==input.expectedRolloutRevision)fail('EMOTION_REVISION_CONFLICT')
    previousReleaseId=current?.release_id||null
    if(input.action!=='disable'){
     checkDocument(row.document,true)
     const accepted=row.document.acceptance
     // Mira may enter the existing verified-owner dogfood scope first.
     // A real signed-in/device receipt must come from this pilot, not be
     // fabricated as a prerequisite for starting it. Other people/personas
     // remain gated until the actual pilot and their own acceptance exist.
     if(row.persona_id!=='mira'){
      if(!evidenceUrl(accepted?.signedInReceipt)||!evidenceUrl(accepted?.mobileSafariReceipt))fail('EMOTION_PILOT_ACCEPTANCE_REQUIRED')
      const pilot=(await db.query(`select r.document from app_private.hh_coach_emotion_video_rollout p
       join app_private.hh_coach_emotion_video_releases r using(release_id)
       where p.persona_id='mira' and p.enabled and r.status='published' limit 1`)).rows[0]
      if(!evidenceUrl(pilot?.document?.acceptance?.signedInReceipt)||!evidenceUrl(pilot?.document?.acceptance?.mobileSafariReceipt))fail('EMOTION_MIRA_PILOT_REQUIRED')
     }
    }else if(!current||current.release_id!==row.release_id)fail('EMOTION_REVISION_CONFLICT')
    await db.query(`insert into app_private.hh_coach_emotion_video_rollout(persona_id,camera_group,release_id,enabled)
     values($1,$2,$3,$4) on conflict(persona_id,camera_group) do update set
     release_id=excluded.release_id,enabled=excluded.enabled,revision=hh_coach_emotion_video_rollout.revision+1,updated_at=now()`,
     [row.persona_id,row.camera_group,row.release_id,input.action!=='disable'])
   }
  }
  await db.query(`insert into app_private.hh_coach_emotion_video_audit
   (operation_id,actor_id,action,release_id,revision,request_sha256,document_sha256,previous_release_id)
   values($1,$2,$3,$4,$5,$6,$7,$8)`,[input.operationId,actor.id,input.action,row.release_id,row.revision,fingerprint,row.document_sha256,previousReleaseId])
  return {saved:true,releaseId:row.release_id,revision:row.revision,status:row.status}
 })
}

export async function readSessionEmotionVideo(config,actor,{personaId,sessionId,mode='coach',expiresAt},env=process.env){
 if(!config||!actor?.id||env.HH_COACH_EMOTION_VIDEO_ENABLED!=='true'||!EMOTION_PERSONAS.includes(personaId)||!id(sessionId)||
   !['friend','coach','therapist'].includes(mode)||!Number.isSafeInteger(expiresAt)||expiresAt<=Date.now())return null
 const enabled=(env.HH_COACH_EMOTION_VIDEO_PERSONAS||'mira').split(',').filter(x=>EMOTION_PERSONAS.includes(x))
 if(!enabled.includes(personaId))return null
 try{return await transaction(config,actor,async db=>{
  await db.query("SET LOCAL statement_timeout='800ms'")
  const row=(await db.query(`select r.document,r.revision from app_private.hh_coach_emotion_video_releases r
   join app_private.hh_coach_emotion_video_rollout p using(release_id)
   where r.persona_id=$1 and r.status='published' and p.enabled order by r.camera_group limit 1`,[personaId])).rows[0]
  if(!row)return null
  checkDocument(row.document,true)
  const accepted=row.document.acceptance
  const broadAccepted=evidenceUrl(accepted?.signedInReceipt)&&evidenceUrl(accepted?.mobileSafariReceipt)
  if(!broadAccepted&&(personaId!=='mira'||!practitionerEmailAllowed(actor)))return null
  const {schema,releaseId,cameraGroup,anchors,assets,policy}=row.document
  // Explicit projection keeps private source links, receipts and review notes
  // out of public/static bundles and out of all provider/model prompts.
  return {schema,releaseId,personaId,cameraGroup,revision:row.revision,status:'published',enabled:true,
   mode,sessionId,expiresAt:Math.min(expiresAt,Date.now()+7200000),rolloutStage:personaId==='mira'?'mira_pilot':'after_mira_pilot',
   anchors:anchors.map(({id,code,frameHash,referenceSha256,poster,width,height,technicalApproved,artisticApproved})=>
    ({id,code,frameHash,referenceSha256,poster,width,height,technicalApproved,artisticApproved})),
   assets:assets.map(({videoId,inventoryId,src,sha256,sourceSha256,width,height,duration,frames,fps,audioTracks,
    startAnchorId,endAnchorId,startFrameHash,endFrameHash,emotionIds,intensity,motionType,libraryTier,
    technicalApproved,artisticApproved,fullDecode,browserSequence,safeCutPoints})=>
    ({videoId,inventoryId,src,sha256,sourceSha256,width,height,duration,frames,fps,audioTracks,
     startAnchorId,endAnchorId,startFrameHash,endFrameHash,emotionIds,intensity,motionType,libraryTier,
     technicalApproved,artisticApproved,fullDecode,browserSequence,safeCutPoints})),policy}
 })}catch{return null}
}

/** Piggybacks on the existing verified session/turn response. This projection
 * is ephemeral and never enters shared memory, protocols or provider prompts. */
export async function withSessionEmotion(config,actor,result,{session=null,input={},entryKind=null,includeMedia=false}={},env=process.env){
 if(env.HH_COACH_EMOTION_VIDEO_ENABLED!=='true'||!session)return result
 if(session.closed||session.reviewed||session.phase==='ended')return {...result,emotionState:{enabled:false}}
 const sessionId=session.clientSessionId||session.id
 const personaId=session.personaId
 const mode=serverEmotionMode({entryKind,courseSessionId:input.courseSessionId})
 const expiresAt=session.deadlineAt||session.expiresAt||session.startedAt+7200000
 // Optional visual metadata must not hold a completed voice/text reply behind
 // a slow pool connection or editorial read. Video decoding is fully separate.
 let timer,media
 try{media=await Promise.race([
  readSessionEmotionVideo(config,actor,{personaId,sessionId,mode,expiresAt},env),
  new Promise(resolve=>{timer=setTimeout(()=>resolve(null),includeMedia?800:60);timer.unref?.()}),
 ])}finally{clearTimeout(timer)}
 if(!media)return {...result,emotionState:{enabled:false}}
 const sequence=session.turnCount??session.revision??0
 // Acquaintance Live already refreshes the server-owned snapshot after its
 // committed checkpoint. Reuse those complete turns; pending/interim input
 // is never an authoritative emotion. No new poll or provider request.
 const turns=entryKind==='acquaintance'&&Array.isArray(session.turns)?session.turns:[]
 const lastReply=turns.at(-1)?.role==='assistant'?turns.at(-1):null
 const lastClient=lastReply?[...turns.slice(0,-1)].reverse().find(turn=>turn.role==='user'):null
 const sourceInput=lastClient?{...input,message:lastClient.content}:input
 const sourceResult=lastReply?{...result,message:lastReply.content,stage:lastReply.stage||result.stage}:result
 const decision=session.pending?null:coachDirectorEmotion({personaId,sessionId,mode,sequence,input:sourceInput,result:sourceResult,availableEmotionIds:[...new Set(media.assets.flatMap(asset=>asset.emotionIds))]})
 return {...result,...(includeMedia?{emotionVideo:media}:{}),
  emotionState:{enabled:true,releaseId:media.releaseId,sessionId,...(decision?{decision}:{})}}
}
