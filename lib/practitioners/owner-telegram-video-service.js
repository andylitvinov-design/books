import {ownerYoutubeExpectedChannel} from './owner-telegram-video-consent.js'
export {ownerYoutubeExpectedChannel,saveOwnerVideoYoutubeConsent} from './owner-telegram-video-consent.js'
import 'server-only'
import {randomUUID,randomBytes} from 'node:crypto'
import {createClient} from '@supabase/supabase-js'
import {transaction} from '../app/database.js'
import {seal,openSealed} from '../app/crypto.js'
import {PRACTITIONER_ID} from '../../data/app-services.js'
import {AppError} from '../assessments/contracts.js'
import {ownerVideoIdValid,ownerVideoMediaPath,ownerVideoCutPath,ownerVideoCutId,ownerVideoByteRange,VIDEO_DRAFT_MAX_BYTES} from './owner-telegram-video-playback.mjs'
import {telegramClientBotMode,telegramClientBotUsername} from '../app/client-telegram-policy.js'
import {resolvedOwnerTelegramEnv} from './telegram-owner-pairing.js'
import {parseOwnerVideoUpdate,ownerVideoStartMessage,ownerVideoRenderingMessage,ownerVideoPreviewButtons,ownerVideoTargetKeyboard,ownerVideoJobCallback,ownerVideoControlAllowed,
  videoTargetValid,videoTargetLabel,safeVideoParts,ownerVideoLimitReason,ownerVideoConfirmationButtons,ownerVideoPauseQuestion,ownerVideoVisibilityMenuButtons,ownerVideoVisibilityConfirmButtons,VIDEO_SESSION_MINUTES,VIDEO_RU_CHANNEL_ID,
  VIDEO_IMAGE_LIMIT,VIDEO_AUDIO_LIMIT,VIDEO_MAX_INPUT_BYTES,VIDEO_MAX_SECONDS} from './owner-telegram-video-model.mjs'
import {renderOwnerTelegramVideo,trimOwnerTelegramVideo,resolveOwnerVideoFfmpegPath} from './owner-telegram-video-render.mjs'
import {receiveOwnerTelegramVideoCrmFallback} from './owner-telegram-video-crm-fallback.mjs'
import {MAX_TRACK_PAUSE_SECONDS,pausedTrackSeconds} from './owner-telegram-track-pause.mjs'
import {renderOwnerTelegramStoryVideo,inspectStoryPlotCoverage} from './owner-telegram-story-render.mjs'
import {resolveTelegramStoryPlot} from '../mandala/telegram-story-plots.mjs'
import {requiredStoryRightsCredits,requiredStoryPhotoCredits,storyYoutubeDescription} from './owner-telegram-story-rights.mjs'
import {ownerVideoOauthConfig} from './owner-telegram-video-oauth-config.mjs'
import {ownerVideoMetadataMenuButtons,ownerVideoMetadataEditButtons,
 ownerVideoMetadataReplyPrompt} from './owner-telegram-video-metadata.mjs'
export {ownerVideoOauthConfigured} from './owner-telegram-video-oauth-config.mjs'

const TELEGRAM='https://api.telegram.org/bot'
const BUCKET='hh-owner-video-drafts'
const ENCRYPTION_CONTEXT={accountId:PRACTITIONER_ID,recordId:PRACTITIONER_ID,field:'telegram_video_oauth'}
function fail(code){throw Error(code)}
async function dbVideo(config,fn){
 return transaction(config,null,async db=>{
   await db.query("select set_config('hh.owner_video_manager','1',true)")
   return fn(db)
 },{server:true})
}
async function activeOwner(config,env,channel='practice'){
 if(env.VERCEL_ENV==='preview'||env.HH_OWNER_VIDEO_ENABLED!=='true')return null
 const mode=telegramClientBotMode(env)
 const effective=await resolvedOwnerTelegramEnv(config,env)
 // Verified Telegram user ID from practice pairing, never a CRM pilot guest.
 const chat=String(effective.HH_PRACTICE_TG_CHAT_ID||'')
 const token=channel==='crm'
   ?env.HH_CRM_MSG_TELEGRAM_ENABLED==='true'?env.HH_CRM_MSG_TELEGRAM_TOKEN:null
   :channel==='practice'&&mode==='shared_practice'?env.HH_PRACTICE_TG_BOT_TOKEN:null
 const username=channel==='crm'?String(env.HH_CRM_MSG_TELEGRAM_USERNAME||'').replace(/^@/,''):
   telegramClientBotUsername(env)
 if(!/^[1-9]\d{3,19}$/.test(chat)||!/^\d{6,16}:[A-Za-z0-9_-]{25,}$/.test(token||'')||
   !username)return null
 return {chat,token,username}
}
async function telegramCall(owner,method,payload,fetcher=fetch){
 const response=await fetcher(TELEGRAM+encodeURIComponent(owner.token)+'/'+method,{
   method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),
   cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)})
 if(!response.ok)fail('VIDEO_TELEGRAM_UNAVAILABLE')
 const data=await response.json().catch(()=>null)
 if(data?.ok!==true)fail('VIDEO_TELEGRAM_UNAVAILABLE')
 return data.result
}
async function ownerMessage(owner,text,buttons=null,fetcher=fetch){
 const result=await telegramCall(owner,'sendMessage',{
   chat_id:owner.chat,text,disable_web_page_preview:true,
   ...(buttons?{reply_markup:buttons}:{})
 },fetcher)
 if(String(result?.chat?.id)!==owner.chat||!Number.isSafeInteger(result.message_id))
   fail('VIDEO_TELEGRAM_WRONG_DESTINATION')
}
async function answerCallback(owner,id,text,fetcher=fetch){
 if(id)await telegramCall(owner,'answerCallbackQuery',{callback_query_id:id,
   text:String(text||'').slice(0,180),show_alert:false},fetcher).catch(()=>{})
}
async function ownerAudioCombineBusy(config){
 // Preserve a still-active multi-part Dot audio collection. Video must not
 // intercept subsequent audio until /done or /cancel finishes the audio job.
 return transaction(config,null,async db=>{
   await db.query("select set_config('hh.owner_audio_manager','1',true)")
   const {rows}=await db.query(
     "select exists(select 1 from app_private.telegram_owner_audio_combine "+
     "where practitioner_id=$1 and status in ('collecting','building') "+
     "and expires_at>now()) as active",[PRACTITIONER_ID])
   return rows[0]?.active===true
 },{server:true})
}
async function startJob(config,event){
 const mode=event.action==='story_start'?'story':'slideshow'
 const plot=mode==='story'?resolveTelegramStoryPlot(event.plotId):null
 if(mode==='story'&&!plot)return {state:'invalid_plot'}
 return dbVideo(config,async db=>{
  const found=(await db.query(
    'select job_id,state,last_update_id,items,expires_at,metadata_edit_state,youtube_target,video_mode,story_selection '+
    'from app_private.telegram_owner_video_jobs where practitioner_id=$1 for update',
    [PRACTITIONER_ID])).rows[0]
  if(found&&event.updateId<=Number(found.last_update_id))return {state:'stale'}
  if(['rendering','trimming','publishing','uncertain'].includes(found?.state)||
     ['applying','uncertain'].includes(found?.metadata_edit_state))
    return {state:'busy'}
  if(found?.state==='collecting'&&new Date(found.expires_at).getTime()>Date.now()){
    if(found.video_mode!==mode||
      mode==='story'&&found.story_selection?.plotId!==plot.id)
      return {state:'busy_other'}
    return {state:'active',id:found.job_id,target:found.youtube_target,
      mode:found.video_mode,counts:safeVideoParts(found.items)}
  }
  const id=randomUUID(),session=randomBytes(6).toString('hex')
  await db.query(
    'insert into app_private.telegram_owner_video_jobs '+
    '(practitioner_id,job_id,started_update_id,last_update_id,state,items,expires_at,'+
    'storage_path,video_bytes,youtube_video_id,error_code,youtube_target,'+
    'video_mode,story_session,story_revision,story_selection,story_taxonomy_version) '+
    "values($1,$2,$3,$3,'collecting','[]'::jsonb,now()+($4*interval '1 minute'),"+
    "null,null,null,null,$5,$6,$7,0,$8::jsonb,$9) "+
    "on conflict(practitioner_id) do update set job_id=excluded.job_id,state='collecting',"+
    'started_update_id=excluded.started_update_id,last_update_id=excluded.last_update_id,'+
    "items='[]'::jsonb,expires_at=excluded.expires_at,storage_path=null,video_bytes=null,"+
    'youtube_video_id=null,error_code=null,youtube_target=excluded.youtube_target,'+
    'video_mode=excluded.video_mode,story_session=excluded.story_session,'+
    "story_revision=0,story_selection=excluded.story_selection,"+
    "story_taxonomy_version=excluded.story_taxonomy_version,"+
    'source_seconds=0,trim_start_seconds=0,'+
    'youtube_title=null,youtube_description=null,metadata_edit_field=null,'+
    'metadata_edit_value=null,metadata_edit_nonce=null,metadata_edit_state=null,'+
    'metadata_edit_expires_at=null,processing_started_at=null,updated_at=now()',
    [PRACTITIONER_ID,id,event.updateId,VIDEO_SESSION_MINUTES,
     videoTargetValid(event.target)?event.target:null,mode,session,
      JSON.stringify(mode==='story'?{...event.selection,plotId:plot.id,targetAspect:'landscape'}:{}),
      plot?.taxonomyVersion||null])
  return {state:'started',id,mode,target:videoTargetValid(event.target)?event.target:null}
 })
}
function storyAspectButtons(jobId){
 return {inline_keyboard:[
  [{text:'📱 Вертикальное 9:16',callback_data:'hh-video:aspect:v:'+jobId},
   {text:'🖥 Горизонтальное 16:9',callback_data:'hh-video:aspect:h:'+jobId}],
  [{text:'✅ Собрать видео',callback_data:ownerVideoJobCallback('done',jobId)}],
  [{text:'✖ Отменить',callback_data:ownerVideoJobCallback('cancel',jobId)}]
 ]};
}
async function updateStoryAspect(config,event){
 if(!['portrait','landscape'].includes(event.aspect))return {state:'invalid'};
 if(!ownerVideoControlAllowed(event))return {state:'stale'};
 return dbVideo(config,async db=>{
  const row=(await db.query(
   'select job_id,state,video_mode,last_update_id,expires_at,story_selection '+
   'from app_private.telegram_owner_video_jobs where practitioner_id=$1 for update',
   [PRACTITIONER_ID])).rows[0];
  if(row&&event.jobId&&event.jobId!==row.job_id)return {state:'stale'};
  if(!row||row.video_mode!=='story'||
     row.state!=='collecting'||new Date(row.expires_at).getTime()<=Date.now())
    return {state:'inactive'};
  if(event.updateId<=Number(row.last_update_id))return {state:'stale'};
  if(!resolveTelegramStoryPlot(row.story_selection?.plotId))return {state:'invalid'};
  const updated=await db.query(
   "update app_private.telegram_owner_video_jobs set story_selection=jsonb_set("+
   "coalesce(story_selection,'{}'::jsonb),'{targetAspect}',to_jsonb($2::text),true),"+
   "last_update_id=greatest(last_update_id,$3),updated_at=now() "+
   "where practitioner_id=$1 and job_id=$4 and state='collecting' and last_update_id<$3 returning job_id",
   [PRACTITIONER_ID,event.aspect,event.updateId,row.job_id]);
  if(updated.rowCount!==1)return {state:'stale'};
  return {state:'selected',aspect:event.aspect,jobId:row.job_id};
 });
}

async function chooseJobTarget(config,event){
 if(!videoTargetValid(event.target))return {state:'invalid'}
 if(!ownerVideoControlAllowed(event))return {state:'stale'}
 return dbVideo(config,async db=>{
   const row=(await db.query(
     'select job_id,state,items,last_update_id,expires_at,youtube_target,video_mode,story_selection,trim_start_seconds '+
     'from app_private.telegram_owner_video_jobs where practitioner_id=$1 for update',
     [PRACTITIONER_ID])).rows[0]
   if(!row||!['collecting','preview'].includes(row.state)||
     row.state==='collecting'&&new Date(row.expires_at).getTime()<=Date.now())
     return {state:'inactive'}
   if(event.jobId&&row.job_id!==event.jobId)return {state:'stale'}
   if(event.updateId<=Number(row.last_update_id))return {state:'stale'}
   if(row.state==='preview'&&row.youtube_target!==null)
     return {state:'locked',target:row.youtube_target}
   if(row.youtube_target!==null&&Array.isArray(row.items)&&row.items.length&&row.youtube_target!==event.target)
     return {state:'locked',target:row.youtube_target}
   const saved=await db.query(
     'update app_private.telegram_owner_video_jobs set youtube_target=$2,last_update_id=$3,updated_at=now() '+
     'where practitioner_id=$1 and job_id=$4 and last_update_id<$3 returning job_id',
     [PRACTITIONER_ID,event.target,event.updateId,row.job_id])
   if(saved.rowCount!==1)return {state:'stale'}
   return {state:row.state==='preview'?'selected_saved':'selected',target:event.target,id:row.job_id,
     videoMode:row.video_mode,plotId:row.story_selection?.plotId||null,
     trimStartSeconds:Number(row.trim_start_seconds)||0}
 })
}
async function appendMedia(config,event){
 return dbVideo(config,async db=>{
   const row=(await db.query(
     'select state,items,started_update_id,last_update_id,expires_at,error_code,youtube_target,video_mode '+
     'from app_private.telegram_owner_video_jobs where practitioner_id=$1 for update',
     [PRACTITIONER_ID])).rows[0]
   if(!row||row.state!=='collecting'||new Date(row.expires_at).getTime()<=Date.now())
     return {state:'inactive'}
   if(!videoTargetValid(row.youtube_target))return {state:'choose',jobId:row.job_id}
   if(event.updateId<=Number(row.started_update_id))return {state:'stale'}
   // Photos belong to the original /video slideshow. Story mode currently
   // uses ONLY explicitly selected MP4s; never silently discard a photo.
   if(row.video_mode==='story'&&event.part?.kind==='photo')
     return {state:'story_photo_unsupported'}
   const items=Array.isArray(row.items)?row.items:[]
   if(items.some(p=>p.updateId===event.updateId))return {state:'stale'}
   const present=new Set(items.map(p=>p.uniqueId))
   if(present.has(event.part.uniqueId))return {state:'duplicate',totals:safeVideoParts(items)}
   // Reject an over-budget soundtrack at the input gate, BEFORE downloading,
   // transcoding or spending server resources; never silently discard audio.
   const accepted=safeVideoParts(items)
   if(row.video_mode==='story'&&event.part.kind==='audio'&&
     (!accepted||accepted.seconds+event.part.duration>1800))
     return {state:'story_duration_limit',maxSeconds:1800,
       acceptedSeconds:accepted?.seconds||0}
   const next=[...items,event.part]
   const totals=safeVideoParts(next)
   if(!totals){
     const reason=ownerVideoLimitReason(items,event.part)
     const code='VIDEO_LIMIT_'+reason.toUpperCase()
     if(row.error_code===code)return {state:'limit',totals:safeVideoParts(items),reason,notify:false}
     await db.query(
       "update app_private.telegram_owner_video_jobs set error_code=$2,updated_at=now() "+
       'where practitioner_id=$1',[PRACTITIONER_ID,code])
     return {state:'limit',totals:safeVideoParts(items),reason,notify:true}
   }
   await db.query(
     "update app_private.telegram_owner_video_jobs set items=$2::jsonb,"+
     "last_update_id=greatest(last_update_id,$3),expires_at=now()+($4*interval '1 minute'),updated_at=now(),error_code=null "+
     'where practitioner_id=$1',
     [PRACTITIONER_ID,JSON.stringify(next),event.updateId,VIDEO_SESSION_MINUTES])
   return {state:'added',totals}
 })
}
// The first Assemble tap shows a verified manifest. Rendering requires the
// owner's second tap containing the exact job ID and last accepted media update.
// A late photo/audio invalidates the old manifest instead of being cut out.
async function renderManifest(config,jobId=null){
 return dbVideo(config,async db=>{
   const row=(await db.query(
     'select job_id,state,items,last_update_id,expires_at,youtube_target,video_mode,story_selection '+
     'from app_private.telegram_owner_video_jobs where practitioner_id=$1',
     [PRACTITIONER_ID])).rows[0]
   if(!row)return {state:'missing'}
   if(jobId&&row.job_id!==jobId)return {state:'stale'}
   if(!['collecting','failed'].includes(row.state))return {state:row.state}
   if(!videoTargetValid(row.youtube_target))return {state:'choose',jobId:row.job_id}
   if(new Date(row.expires_at).getTime()<=Date.now())return {state:'expired'}
   const totals=safeVideoParts(row.items)
   if(!totals?.audios||(row.video_mode!=='story'&&!totals?.images))return {state:'few',totals}
   if(row.video_mode==='story'&&totals.seconds>1800)
     return {state:'story_duration_limit',totals}
   if(row.video_mode==='story'&&!resolveTelegramStoryPlot(row.story_selection?.plotId))
     return {state:'plot_missing',totals}
   return {state:'ready',totals,jobId:row.job_id,target:row.youtube_target,
     videoMode:row.video_mode,plotId:row.story_selection?.plotId||null,
     targetAspect:row.story_selection?.targetAspect==='portrait'?'portrait':'landscape',
     lastUpdateId:Number(row.last_update_id),itemCount:row.items.length}
 })
}
function manifestText(totals,videoMode='slideshow',plotId=null,targetAspect='landscape'){
 if(videoMode==='story'){
  const plot=resolveTelegramStoryPlot(plotId)
  return '📋 Проверь набор для сюжетного монтажа:\n'+
    '🎬 Сюжет: '+(plot?.label||'не выбран')+
    '\n📐 Формат: '+(targetAspect==='portrait'?'9:16 (вертикальный)':'16:9 (горизонтальный)')+
    '\n🎙 Аудио: '+totals.audios+'/'+VIDEO_AUDIO_LIMIT+
    '\n🎧 Общая длительность (предварительно): '+totals.seconds+' сек'+
    '\n📦 Файлы: '+(totals.bytes/1_000_000).toFixed(1)+' МБ.\n'+
    'После подтверждения проверю аудио, реальные MP4 или лицензированные фотографии. '+
    'Если источники не пройдут проверку, сборка остановится без публикации.'
 }
 return '📋 Проверь ПОЛНЫЙ набор перед сборкой:\n'+
   '📷 Фото: '+totals.images+'/'+VIDEO_IMAGE_LIMIT+
   '\n🎙 Аудио: '+totals.audios+'/'+VIDEO_AUDIO_LIMIT+
   '\n🎧 Весь звук: '+Math.floor(totals.seconds/60)+' мин '+(totals.seconds%60)+' сек'+
   '\n📦 Файлы: '+(totals.bytes/1_000_000).toFixed(1)+' МБ.'+
   '\n\nЕсли ты отправил больше файлов — НЕ подтверждай! Подожди их загрузки, нажми /video_status или снова /video_done.'+
   '\nЕсли числа верны — ответь на следующий вопрос о паузе между аудио. Кнопка ниже повторит вопрос.'
}
async function reserveRender(config,event){
 return dbVideo(config,async db=>{
   const row=(await db.query(
     'select job_id,state,items,started_update_id,last_update_id,expires_at,updated_at,youtube_target,video_mode,story_selection '+
     'from app_private.telegram_owner_video_jobs where practitioner_id=$1 for update',
     [PRACTITIONER_ID])).rows[0]
   if(!row||row.job_id!==event.jobId)return {state:'missing'}
   if(row.state==='preview'||row.state==='uploaded')return {state:row.state,jobId:row.job_id}
   if(row.state==='rendering'&&Date.now()-new Date(row.updated_at).getTime()<130000)
     return {state:'busy'}
   if(!['collecting','failed','rendering'].includes(row.state))return {state:'inactive'}
   if(!videoTargetValid(row.youtube_target))return {state:'choose',jobId:row.job_id}
   if(event.updateId<=Number(row.started_update_id))return {state:'stale'}
   // Telegram may deliver older update IDs after newer ones; high-water ID
   // can stay unchanged even as the accepted media count grows.
   if(event.itemsUpdateId!==Number(row.last_update_id)||
      event.itemCount!==row.items.length)return {state:'changed'}
   if(new Date(row.expires_at).getTime()<=Date.now())return {state:'expired'}
   const parts=Array.isArray(row.items)?[...row.items].sort((a,b)=>a.updateId-b.updateId):[]
   const totals=safeVideoParts(parts)
   if(!totals?.audios||(row.video_mode!=='story'&&!totals?.images))return {state:'few',totals}
   if(row.video_mode==='story'&&totals.seconds>1800)
     return {state:'story_duration_limit',totals}
   if(row.video_mode==='story'&&!resolveTelegramStoryPlot(row.story_selection?.plotId))
     return {state:'plot_missing',totals}
   if(row.video_mode==='story'&&event.action==='pause_answer')return {state:'stale'}
   if(row.video_mode!=='story'&&(!Number.isInteger(event.pauseSeconds)||event.pauseSeconds<0||
      event.pauseSeconds>MAX_TRACK_PAUSE_SECONDS))return {state:'gap_required'}
   const outputSeconds=row.video_mode==='story'?totals.seconds:
     pausedTrackSeconds(totals.seconds,totals.audios,event.pauseSeconds)
   if(outputSeconds===null||row.video_mode!=='story'&&outputSeconds>VIDEO_MAX_SECONDS)
     return {state:'gap_too_long',totals,jobId:row.job_id,
       lastUpdateId:Number(row.last_update_id),itemCount:row.items.length}
   const reserved=await db.query(
     "update app_private.telegram_owner_video_jobs set state='rendering',"+
     'last_update_id=$2,processing_started_at=now(),updated_at=now(),error_code=null,title=$3 '+
     'where practitioner_id=$1 returning processing_started_at',
     [PRACTITIONER_ID,event.updateId,
       (row.video_mode==='story'?'Видео по сюжету · ':'Видео · ')+
       (row.video_mode==='story'?row.story_selection.plotId+' · ':totals.images+' фото · ')+
       totals.audios+' аудио · '+outputSeconds+' сек'])
   return {state:'reserved',jobId:row.job_id,parts,
     totals:{...totals,totalSeconds:outputSeconds,pauseSeconds:row.video_mode==='story'?0:event.pauseSeconds},
     pauseSeconds:row.video_mode==='story'?0:event.pauseSeconds,target:row.youtube_target,
     videoMode:row.video_mode,plotId:row.story_selection?.plotId||null,
     targetAspect:row.story_selection?.targetAspect==='portrait'?'portrait':'landscape',
     startedAt:reserved.rows[0]?.processing_started_at}
 })
}
async function storageClient(config){
 if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(config.supabaseUrl||'')||
   !config.secretKey)fail('VIDEO_STORAGE_UNAVAILABLE')
 const client=createClient(config.supabaseUrl,config.secretKey,{
   auth:{persistSession:false,autoRefreshToken:false},
   global:{fetch:(input,init)=>{
     const url=new URL(typeof input==='string'?input:input.url||String(input))
     if(url.origin!==config.supabaseUrl)fail('VIDEO_STORAGE_ORIGIN')
     const headers=new Headers(init?.headers)
     if(config.secretKey.startsWith('sb_secret_')&&
       headers.get('authorization')==='Bearer '+config.secretKey)
       headers.delete('authorization')
     return fetch(input,{...init,headers,redirect:'error'})
   }}
 })
 const {data,error}=await client.storage.getBucket(BUCKET)
 if(error||data?.public!==false||Number(data.file_size_limit)<50_000_000||
   !data.allowed_mime_types?.includes('video/mp4'))fail('VIDEO_STORAGE_UNAVAILABLE')
 return client.storage.from(BUCKET)
}
async function videoPartBytes(owner,part,fetcher=fetch){
 const info=await telegramCall(owner,'getFile',{file_id:part.fileId},fetcher)
 if((info.file_size!==undefined&&Number(info.file_size)!==part.bytes)||
   typeof info?.file_path!=='string'||!/^[-_a-zA-Z0-9./]{1,240}$/.test(info.file_path)||
   info.file_path.split('/').some(p=>!p||p==='..'||p==='.'))
   fail('VIDEO_TELEGRAM_FILE_INVALID')
 const path=info.file_path.split('/').map(encodeURIComponent).join('/')
 const response=await fetcher('https://api.telegram.org/file/bot'+
   encodeURIComponent(owner.token)+'/'+path,{
     method:'GET',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)})
 if(!response.ok||Number(response.headers.get('content-length')||part.bytes)!==part.bytes)
   fail('VIDEO_TELEGRAM_DOWNLOAD_FAILED')
 const reader=response.body?.getReader()
 if(!reader)fail('VIDEO_TELEGRAM_DOWNLOAD_FAILED')
 const bytes=Buffer.alloc(part.bytes);let offset=0
 try{
   while(true){
     const {done,value}=await reader.read()
     if(done)break
     if(!(value instanceof Uint8Array)||offset+value.length>part.bytes){
       await reader.cancel().catch(()=>{});fail('VIDEO_TELEGRAM_DOWNLOAD_FAILED')
     }
     bytes.set(value,offset);offset+=value.length
   }
 }finally{reader.releaseLock()}
 if(offset!==part.bytes)fail('VIDEO_TELEGRAM_DOWNLOAD_FAILED')
 return bytes
}
async function sendOwnerPreview(owner,bytes,jobId,fetcher=fetch,manifest='',trimStartSeconds=0,
 target=null,renderQuality='slideshow'){
 const form=new FormData()
 form.set('chat_id',owner.chat)
 form.set('video',new Blob([bytes],{type:'video/mp4'}),renderQuality==='slideshow'?'holistic-house-slideshow.mp4':'holistic-house-story.mp4')
 form.set('supports_streaming','true')
 // Preserve true landscape dimensions even if first source photo is portrait.
 const compact=renderQuality==='compact_640x360_12fps'
 const hd=renderQuality==='hd_1280x720_24fps'
 const photoCompact=renderQuality==='photo_compact_640x360_2fps'
 const photoCinematic=renderQuality==='photo_cinematic_1280x720_12fps'
 const portrait=renderQuality==='photo_portrait_720x1280_12fps'
 const portraitCompact=renderQuality==='photo_portrait_compact_360x640_2fps'
 form.set('width',portraitCompact?'360':portrait?'720':compact||photoCompact?'640':hd||photoCinematic?'1280':'1920')
 form.set('height',portraitCompact?'640':portrait?'1280':compact||photoCompact?'360':hd||photoCinematic?'720':'1080')
 form.set('caption','🎬 Черновик · только для тебя. '+
   (trimStartSeconds?'✂️ Начинается с '+trimStartSeconds+'-й секунды оригинала. ':'')+
   manifest+(compact?'\nДлинный формат: MP4 640×360, 12 кадров/с. ':'')+
   (photoCompact?'\nФотоформат 640×360, 2 кадра/с; мягкое движение кадра. ':'')+
   '\nПроверь весь звук и '+(renderQuality==='slideshow'||photoCompact||photoCinematic||portrait||portraitCompact?'фотографии':'видеосцены')+
   '. Пока НЕ загружено на YouTube.')
 form.set('reply_markup',JSON.stringify(videoTargetValid(target)
    ?ownerVideoPreviewButtons(jobId,trimStartSeconds,target)
    :ownerVideoTargetKeyboard(jobId)))
 const response=await fetcher(TELEGRAM+encodeURIComponent(owner.token)+'/sendVideo',{
   method:'POST',body:form,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)})
 const result=await response.json().catch(()=>null)
 if(!response.ok||result?.ok!==true||String(result.result?.chat?.id)!==owner.chat||
   !Number.isSafeInteger(result.result?.message_id))
   fail('VIDEO_TELEGRAM_PREVIEW_UNCONFIRMED')
}
// The finished private MP4 and its delivery are distinct states.
// Reuse an existing private error_code; no migration or new access is needed.
async function markPreviewDelivery(config,jobId,confirmed){
 await dbVideo(config,async db=>{
   await db.query(
     "update app_private.telegram_owner_video_jobs set error_code=$3,updated_at=now() "+
     "where practitioner_id=$1 and job_id=$2 and state='preview'",
     [PRACTITIONER_ID,jobId,confirmed?null:'VIDEO_TELEGRAM_PREVIEW_UNCONFIRMED'])
 })
}
// A new explicit owner command resends only the saved private preview.
// Never render again or upload to YouTube while retrying Telegram delivery.
async function retrySavedPreview(config,owner,fetcher){
 let jobId=null
 try{
   const row=await dbVideo(config,async db=>(await db.query(
     'select job_id,storage_path,video_bytes,trim_start_seconds,youtube_target,video_mode,story_selection from app_private.telegram_owner_video_jobs '+
     "where practitioner_id=$1 and state='preview'",
     [PRACTITIONER_ID])).rows[0])
   if(!row?.storage_path||!row.video_bytes)fail('VIDEO_PREVIEW_NOT_READY')
   jobId=row.job_id
   const storage=await storageClient(config)
   const {data,error}=await storage.download(row.storage_path)
   if(error||!data||data.size!==Number(row.video_bytes))
     fail('VIDEO_STORAGE_READ_FAILED')
   const bytes=Buffer.from(await data.arrayBuffer())
   if(bytes.length!==Number(row.video_bytes))fail('VIDEO_STORAGE_READ_FAILED')
   await sendOwnerPreview(owner,bytes,jobId,fetcher,'',Number(row.trim_start_seconds),
     row.youtube_target,row.video_mode==='story'?row.story_selection?.renderQuality:'slideshow')
   await markPreviewDelivery(config,jobId,true).catch(()=>{})
 }catch{
   if(jobId)await markPreviewDelivery(config,jobId,false).catch(()=>{})
   await ownerMessage(owner,'⚠️ Telegram не подтвердил повторную доставку MP4. '+
     'Видео сохранено приватно: https://holistichouse.vercel.app/admin/materials . '+
     'YouTube не затронут. Попробуй /video_retry позже.',
     null,fetcher).catch(()=>{})
 }
}
async function finishRendered(config,batch,mp4,owner,fetcher){
 if(batch.videoMode==='story'){
  if(batch.renderedPhotoSources?.length)
    requiredStoryPhotoCredits(batch.renderedPhotoSources)
  else requiredStoryRightsCredits(batch.renderedSceneIds)
 }
 const path='telegram-slides/'+batch.jobId+'.mp4'
 const storage=await storageClient(config)
 const {data:existing,error:infoError}=await storage.info(path)
 if(!infoError){
   if(Number(existing?.size)!==mp4.length)fail('VIDEO_STORAGE_CONFLICT')
 }else if(String(infoError.statusCode||infoError.status||'')==='404'||
   /not found/i.test(String(infoError.message||''))){
   const {error}=await storage.upload(path,new Blob([mp4],{type:'video/mp4'}),{
     contentType:'video/mp4',upsert:false,cacheControl:'3600'})
   if(error)fail('VIDEO_STORAGE_UPLOAD_FAILED')
 }else fail('VIDEO_STORAGE_UNAVAILABLE')
 await dbVideo(config,async db=>{
   const result=await db.query(
     "update app_private.telegram_owner_video_jobs set state='preview',storage_path=$3,"+
     "video_bytes=$4,source_seconds=$5,trim_start_seconds=0,items='[]'::jsonb,"+
     "story_selection=case when $6='story' then "+
     "jsonb_set(jsonb_set(jsonb_set(story_selection,'{renderedSceneIds}',$7::jsonb,true),"+
     "'{renderQuality}',to_jsonb($8::text),true),"+
     "'{renderedPhotoSources}',$9::jsonb,true) "+
     "else story_selection end,error_code=null,updated_at=now() "+
     "where practitioner_id=$1 and job_id=$2 and state='rendering' returning job_id,title",
     [PRACTITIONER_ID,batch.jobId,path,mp4.length,batch.totals.totalSeconds??batch.totals.seconds,
      batch.videoMode||'slideshow',JSON.stringify(batch.renderedSceneIds||[]),
      batch.renderQuality||'hd_1280x720_24fps',JSON.stringify(batch.renderedPhotoSources||[])])
   if(result.rowCount!==1)fail('VIDEO_SESSION_CHANGED')
   // Persist only the final MP4. Clear Telegram input file IDs from the
   // active session; they must not become standalone cabinet materials.
   const saved=await db.query(
     'insert into app_private.telegram_owner_video_drafts '+
     '(id,practitioner_id,title,storage_path,video_bytes) values($1,$2,$3,$4,$5) '+
     'on conflict(id) do update set title=excluded.title '+
     'where app_private.telegram_owner_video_drafts.practitioner_id=excluded.practitioner_id '+
     'and app_private.telegram_owner_video_drafts.storage_path=excluded.storage_path '+
     'and app_private.telegram_owner_video_drafts.video_bytes=excluded.video_bytes returning id',
     [batch.jobId,PRACTITIONER_ID,result.rows[0].title,path,mp4.length])
   if(saved.rowCount!==1)fail('VIDEO_STORAGE_CONFLICT')
 })
 try{
   await sendOwnerPreview(owner,mp4,batch.jobId,fetcher,
     (batch.videoMode==='story'?'🎞 Сюжетное видео · ':'📷 '+batch.totals.images+' фото · ')+
     '🎙 '+batch.totals.audios+' аудио · 🎧 '+(batch.totals.totalSeconds??batch.totals.seconds)+' сек.',
     0,batch.target,batch.renderQuality||'slideshow')
   await markPreviewDelivery(config,batch.jobId,true).catch(()=>{})
 }catch{
   await markPreviewDelivery(config,batch.jobId,false).catch(()=>{})
   await ownerMessage(owner,'✅ MP4 сохранён приватно, но Telegram не подтвердил доставку. '+
     'Открой https://holistichouse.vercel.app/admin/materials или нажми «Повторить MP4». '+
     'YouTube не затронут.',
     {inline_keyboard:[[{text:'🔁 Повторить MP4',callback_data:'hh-video:retry'}]]},fetcher).catch(()=>{})
 }
}
async function ownerStorySupabasePhotoCandidates(config,plotId){
 return dbVideo(config,async db=>{
   const found=await db.query(
     'select c.scene_no,c.priority,c.photo_id,c.image_url,c.source_page_url,'+
     'c.creator_name,c.license_url,c.asset_url_check_status,'+
     'p.tags,p.source_width,p.source_height,p.quality_score '+
     'from public.hh_video_story_photo_candidates_v1($1::text,null::integer) c '+
     'join public.hh_video_photo_catalog_v1 p on p.photo_id=c.photo_id '+
     "where p.active and p.editorial_status='approved' "+
     "and p.rights_status='pexels_free' and p.source_metadata_status='verified' "+
     "and p.asset_url_check_status='verified' "+
     "and p.tags @> ARRAY['media:photo']::text[] "+
     'and exists(select 1 from public.hh_video_story_photo_scenarios_v1 s '+
     'where s.scenario_slug=public.hh_video_photo_story_key_v1($1::text) '+
     "and s.active and s.fallback_mode='auto_when_mp4_missing') "+
     'order by c.scene_no,c.priority desc,p.quality_score desc,p.photo_id limit 8',
     [plotId]);
   return found.rows;
 });
}

/**
 * Owner-only four authored beats: five image candidates per output orientation.
 * All URLs and copyright metadata are server-sourced under Supabase RLS.
 */
async function ownerStoryV3SceneCandidates(config,plotId,targetAspect){
 if(!/^[a-z0-9_-]+-p[1-6]$/.test(plotId||'')||
  !['portrait','landscape'].includes(targetAspect))return [];
 return dbVideo(config,async db=>{
  const r=await db.query(
   'select c.plot_id,c.scene_no,c.slot,c.asset_id,c.origin_key,'+
   'c.match_score,c.match_kind,c.editorial_review,'+
   'a.source_kind,a.image_url,a.source_page_url,a.creator_name,'+
   'a.license_code,a.license_url,a.native_width,a.native_height,'+
   'a.orientation,a.quality_score,a.asset_status '+
   'from public.hh_video_plot_scene_choices_v3 c '+
   'join public.hh_video_photo_catalog_unified_v2 a on a.asset_id=c.asset_id '+
   "where c.plot_id=$1 and c.target_aspect=$2 "+
   "and c.editorial_review in ('suggested','reviewed') "+
   "and a.asset_status in ('metadata_verified','physically_verified') "+
   'order by c.scene_no,c.slot limit 20',
   [plotId,targetAspect]);
  return r.rows;
 });
}

async function buildVideo(config,batch,owner,fetcher){
 try{
   const {default:ffmpegPath}=await import('ffmpeg-static')
   const executable=await resolveOwnerVideoFfmpegPath(ffmpegPath)
   let mp4
   if(batch.videoMode==='story'){
     const v3Candidates=await ownerStoryV3SceneCandidates(
       config,batch.plotId,batch.targetAspect||'landscape').catch(()=>[])
     const photoCandidates=await ownerStorySupabasePhotoCandidates(
       config,batch.plotId).catch(()=>[])
     const rendered=await renderOwnerTelegramStoryVideo(batch.parts,{
       plotId:batch.plotId,executable,targetAspect:batch.targetAspect||'landscape',
       v3Candidates,photoCandidates,
       fetchPart:part=>videoPartBytes(owner,part,fetcher),
     })
     mp4=rendered.mp4
     batch.renderedSceneIds=rendered.renderedSceneIds
     batch.renderedPhotoSources=rendered.renderedPhotoSources||[]
     batch.renderQuality=rendered.renderQuality
     batch.totals={...batch.totals,seconds:Math.round(rendered.durationMs/1000)}
   }else{
     mp4=await renderOwnerTelegramVideo(batch.parts,{
       executable,fetchPart:part=>videoPartBytes(owner,part,fetcher),
       pauseSeconds:batch.pauseSeconds,
     })
   }
   await finishRendered(config,batch,mp4,owner,fetcher)
 }catch(error){
   const code=/^VIDEO_[A-Z_]+$/.test(error?.message||'')?error.message:'VIDEO_RENDER_FAILED'
   await dbVideo(config,async db=>{
     await db.query("update app_private.telegram_owner_video_jobs set state='failed',"+
       'error_code=$3,updated_at=now() where practitioner_id=$1 and job_id=$2 and state=\'rendering\'',
       [PRACTITIONER_ID,batch.jobId,code])
   }).catch(()=>{})
   const guidance=code==='VIDEO_STORY_EXCEEDS_SAFE_SERVER_BUDGET'||
     code==='VIDEO_STORY_AUDIO_DURATION_INVALID'
     ?'⚠️ Для сюжетного MP4 поддерживается до 30 минут звука. '+
       'Запись не обрезана, видео не опубликовано и XP не списаны.'
     :code==='VIDEO_STORY_COMPACT_OUTPUT_TOO_LARGE'
     ?'⚠️ Видео превысило лимит 50 МБ. Сократи аудиотрек. '+
       'Никакой публикации и списания XP не произошло.'
     :code==='VIDEO_STORY_SERVER_TIME_BUDGET_EXCEEDED'
     ?'⚠️ На текущем сервере закончился лимит времени монтажа. '+
       'Исходники не изменены, YouTube не затронут. Проверь /video_status.'
     :code==='VIDEO_STORY_UNIQUE_SCENES_INSUFFICIENT'||
       code==='VIDEO_STORY_NON_LOOPING_SOURCE_COVERAGE_INSUFFICIENT'
     ?'⚠️ Для длинного аудио недостаточно уникальных подтверждённых MP4. '+
       'Повторы не используются. Выбери более короткий аудиотрек, '+
       'другой сюжет /video_story или собственные кадры через /video. '+
       'Аудио не обрезано, YouTube не затронут и XP не списаны.'
     :code.startsWith('VIDEO_STORY_PHOTO_')
     ?'⚠️ Не удалось загрузить или проверить фотографию для сюжета. '+
       'Монтаж не завершён, YouTube не затронут. Можно использовать /video со своими фото.'
     :code==='VIDEO_STORY_VERIFIED_SCENE_COVERAGE_INSUFFICIENT'
     ?'⚠️ Выбранному сюжету пока не хватает подтверждённых видеосцен. '+
       'Аудиозапись не обрезана и YouTube не затронут. '+
       'Выбери другой сюжет через /video_story или используй /video.'
     :code==='VIDEO_RENDERER_UNAVAILABLE'
     ?'⚠️ Сборка не завершилась из-за серверного видеорендерера. '+
       'С твоими фото и аудио всё в порядке — они остались в Telegram. '+
       'Не пересылай их повторно: после исправления сервера нажми «Собрать видео» ещё раз.'
     :'⚠️ Сборка не завершилась. Фото и аудио сохранены в Telegram. '+
       'Попробуй «Собрать видео» ещё раз. Если ошибка повторяется, проверь статус в кабинете.'
   await ownerMessage(owner,guidance,null,fetcher).catch(()=>{})
 }
}
const videoDraftUrl=id=>'/api/admin/telegram-video/drafts/'+id+'/file'

// Owner-only metadata. The currently selected cut is an immutable MP4 in private
// Storage, separate from the original drafts list; do not accidentally hand off
// the original when the owner approved a trimmed preview.
export async function listOwnerTelegramVideoDrafts(config){
 const {rows,job}=await dbVideo(config,async db=>{
   const rows=(await db.query(
     'select id,title,video_bytes,created_at from app_private.telegram_owner_video_drafts '+
     'where practitioner_id=$1 order by created_at desc limit 30',[PRACTITIONER_ID])).rows
   const job=(await db.query(
     'select job_id,state,title,storage_path,video_bytes,trim_start_seconds,updated_at '+
     'from app_private.telegram_owner_video_jobs where practitioner_id=$1',
     [PRACTITIONER_ID])).rows[0]
   return {rows,job}
 })
 const cutId=job?.state==='preview'&&Number(job.trim_start_seconds)>0
   ?ownerVideoCutId(job.job_id,job.storage_path):null
 const bytes=Number(job?.video_bytes)
 const selected=cutId&&Number.isSafeInteger(bytes)&&bytes>=1024&&
   bytes<=VIDEO_DRAFT_MAX_BYTES?{
     id:job.job_id,title:job.title,bytes,
     trimStartSeconds:Number(job.trim_start_seconds),
     createdAt:job.updated_at,
     previewUrl:videoDraftUrl(job.job_id)+'?cut='+cutId,
   }:null
 return {files:rows.map(row=>({id:row.id,title:row.title,bytes:Number(row.video_bytes),
   createdAt:row.created_at,previewUrl:videoDraftUrl(row.id)})),selected}
}

// GET/HEAD/Range always require owner admin auth at the route wrapper.
// The optional cut selector is an immutable UUID, not a storage path or a
// public signed URL. A cut is readable only while it is the exact selected
// current preview version; a later cut makes stale links return 404.
export async function getOwnerTelegramVideoDraftFile(config,id,request){
 if(!ownerVideoIdValid(id))throw new AppError('VIDEO_DRAFT_NOT_FOUND',404)
 const url=new URL(request.url)
 let path,bytes,trimStartSeconds=0
 if(url.searchParams.has('cut')){
   const cutId=url.searchParams.get('cut')
   const expected=ownerVideoCutPath(id,cutId)
   if(!expected)throw new AppError('VIDEO_DRAFT_NOT_FOUND',404)
   const row=await dbVideo(config,async db=>(await db.query(
     'select state,storage_path,video_bytes,trim_start_seconds '+
     'from app_private.telegram_owner_video_jobs where job_id=$1 and practitioner_id=$2',
     [id,PRACTITIONER_ID])).rows[0])
   if(row?.state!=='preview'||row.storage_path!==expected||
     !Number.isSafeInteger(Number(row.trim_start_seconds))||
     Number(row.trim_start_seconds)<1)
     throw new AppError('VIDEO_DRAFT_NOT_FOUND',404)
   path=expected
   bytes=Number(row.video_bytes)
   trimStartSeconds=Number(row.trim_start_seconds)
 }else{
   const row=await dbVideo(config,async db=>(await db.query(
     'select storage_path,video_bytes from app_private.telegram_owner_video_drafts '+
     'where id=$1 and practitioner_id=$2',[id,PRACTITIONER_ID])).rows[0])
   if(!row)throw new AppError('VIDEO_DRAFT_NOT_FOUND',404)
   path=ownerVideoMediaPath(id)
   if(row.storage_path!==path)throw new AppError('VIDEO_DRAFT_NOT_FOUND',404)
   bytes=Number(row.video_bytes)
 }
 if(!path||!Number.isSafeInteger(bytes)||bytes<1024||
   bytes>VIDEO_DRAFT_MAX_BYTES)throw new AppError('VIDEO_DRAFT_NOT_FOUND',404)
 const range=ownerVideoByteRange(request.headers.get('range'),bytes)
 const downloading=url.searchParams.get('download')==='1'
 const filename=trimStartSeconds
   ?'holistic-house-cut-'+trimStartSeconds+'s.mp4':'holistic-house-video.mp4'
 const headers={'Cache-Control':'private, no-store, max-age=0, must-revalidate',
   'Content-Type':'video/mp4',
   'Content-Disposition':(downloading?'attachment':'inline')+'; filename="'+filename+'"',
   'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff',
   'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer',
   'X-Robots-Tag':'noindex, nofollow, noarchive'}
 if(!range)return new Response(null,{status:416,headers:{
   ...headers,'Content-Range':'bytes */'+bytes,'Content-Length':'0'}})
 headers['Content-Length']=String(range.end-range.start+1)
 if(range.status===206)
   headers['Content-Range']='bytes '+range.start+'-'+range.end+'/'+bytes
 if(request.method==='HEAD')return new Response(null,{status:range.status,headers})
 const storage=await storageClient(config)
 const {data,error}=await storage.download(path)
 if(error||!data||data.size!==bytes)fail('VIDEO_STORAGE_UNAVAILABLE')
 // Vercel limits buffered function responses to 4.5 MB. Stream the
 // owner-verified private Blob slice instead of sending a 12–50 MB Uint8Array.
 // No signed/public Storage URL or credential is exposed to the browser.
 const part=data.slice(range.start,range.end+1,'video/mp4')
 if(part.size!==range.end-range.start+1)fail('VIDEO_STORAGE_UNAVAILABLE')
 return new Response(part.stream(),{status:range.status,headers})
}

const oauthConfig=ownerVideoOauthConfig
// The RU seal and SQL contract must remain byte-for-byte compatible with
// already stored Russian refresh grants and existing production regression tests.
const ENCRYPTION_CONTEXT_EN={...ENCRYPTION_CONTEXT,field:'telegram_video_oauth_en'}
async function ownerVideoGrant(config,target='ru'){
 if(target!=='ru'&&target!=='en')fail('VIDEO_YOUTUBE_INVALID_TARGET')
 const row=await dbVideo(config,async db=>(await db.query(
   'select channel_id,token_ciphertext from app_private.telegram_owner_video_oauth '+
   (target==='ru'?"where practitioner_id=$1 and target='ru'":
     "where practitioner_id=$1 and target='en'"),
   [PRACTITIONER_ID])).rows[0])
 if(!row)return null
 if(row.channel_id!==await ownerYoutubeExpectedChannel(target))return null
 const unlocked=target==='ru'
   ?openSealed(row.token_ciphertext,ENCRYPTION_CONTEXT,config)
   :openSealed(row.token_ciphertext,ENCRYPTION_CONTEXT_EN,config)
 return typeof unlocked?.refreshToken==='string'?{...unlocked,channelId:row.channel_id}:null
}
async function ownerVideoRefresh(config,target='ru'){
 return (await ownerVideoGrant(config,target))?.refreshToken||null
}
export async function ownerVideoVisibilityConnected(config,env=process.env,target='ru'){
 if(!oauthConfig(env))return false
 try{return (await ownerVideoGrant(config,target))?.visibility===true}catch{return false}
}
export async function ownerRuYoutubeVisibilityAccessToken(config,fetcher=fetch,env=process.env){
 const oauth=oauthConfig(env),grant=oauth?await ownerVideoGrant(config,'ru'):null
 if(!oauth||grant?.visibility!==true)
   fail('VIDEO_YOUTUBE_VISIBILITY_CONSENT_REQUIRED')
 const {refreshYoutubeAccess}=await import('./owner-telegram-video-youtube.mjs')
 return refreshYoutubeAccess(grant.refreshToken,oauth,fetcher)
}
// Reuse the owner's existing sealed RU YouTube grant for owner-approved
// media elsewhere in the site. Never return this token from an HTTP route.
export async function ownerRuYoutubeAccessToken(config,fetcher=fetch,env=process.env){
 const oauth=oauthConfig(env),refresh=oauth?await ownerVideoRefresh(config,'ru'):null
 if(!oauth||!refresh)fail('VIDEO_YOUTUBE_NOT_CONNECTED')
 const {refreshYoutubeAccess}=await import('./owner-telegram-video-youtube.mjs')
 return refreshYoutubeAccess(refresh,oauth,fetcher)
}
export async function ownerEnYoutubeAccessToken(config,fetcher=fetch,env=process.env){
 const oauth=oauthConfig(env),grant=oauth?await ownerVideoGrant(config,'en'):null
 if(!oauth||!grant)fail('VIDEO_YOUTUBE_EN_NOT_CONNECTED')
 const {refreshYoutubeAccess,verifyYoutubeEnOwner}=
   await import('./owner-telegram-video-youtube.mjs')
 const token=await refreshYoutubeAccess(grant.refreshToken,oauth,fetcher)
 await verifyYoutubeEnOwner(token,grant.channelId,fetcher)
 return {token,channelId:grant.channelId}
}
export async function ownerVideoYoutubeConnected(config,env=process.env,target='ru'){
 if(!oauthConfig(env))return false
 try{return Boolean(await ownerVideoRefresh(config,target))}catch{return false}
}

function cutHelpText(){
 return '✂️ Посмотри приватный черновик и выбери секунду, с которой оставить видео.\n'+
   'Например: /video_cut 75 (начнётся с 1:15) или /video_cut 01:15.\n'+
   'Чтобы вернуть оригинал: /video_cut 0.\n'+
   'После обрезки бот пришлёт НОВЫЙ приватный MP4. Проверь его и только после этого нажми публикацию на YouTube.\n'+
   'Никакой автоматической загрузки нет.'
}
async function reserveCut(config,event){
 return dbVideo(config,async db=>{
   const row=(await db.query(
     'select job_id,state,title,storage_path,video_bytes,source_seconds,trim_start_seconds,last_update_id,updated_at,youtube_target '+
     'from app_private.telegram_owner_video_jobs where practitioner_id=$1 for update',
     [PRACTITIONER_ID])).rows[0]
   if(!row||event.jobId&&event.jobId!==row.job_id)return {state:'missing'}
   // Telegram can retry/deliver older text updates after a newer cut/reset.
   // Only the latest owner command may change the selected preview version.
   if(event.updateId<=Number(row.last_update_id))return {state:'stale'}
   // Vercel background jobs have a hard 300s ceiling. Allow recovery only
   // after that ceiling plus a safety margin; a live cut cannot race recovery.
   if(row.state==='trimming'&&Date.now()-new Date(row.updated_at).getTime()>360000){
     await db.query(
       "update app_private.telegram_owner_video_jobs set state='preview',"+
       "error_code='VIDEO_TRIM_INTERRUPTED',updated_at=now() "+
       "where practitioner_id=$1 and job_id=$2 and state='trimming'",
       [PRACTITIONER_ID,row.job_id])
     row.state='preview'
   }
   // A previous "Не публиковать" canceled publication, not the MP4.
   // Only a NEW explicit /video_cut instruction may reopen the draft.
   const restoring=row.state==='cancelled'&&Boolean(row.storage_path)&&
     Boolean(row.video_bytes)
   if(row.state!=='preview'&&!restoring)return {state:row.state}
    if(!videoTargetValid(row.youtube_target))return {state:'choose',jobId:row.job_id}
   const original=(await db.query(
     'select storage_path,video_bytes from app_private.telegram_owner_video_drafts '+
     'where id=$1 and practitioner_id=$2',
     [row.job_id,PRACTITIONER_ID])).rows[0]
   if(!original||original.storage_path!==ownerVideoMediaPath(row.job_id)||
     !Number.isSafeInteger(Number(original.video_bytes)))
     return {state:'missing'}
   const duration=Number(row.source_seconds)||
     Number(String(row.title||'').match(/· (\d{1,4}) сек$/)?.[1]||0)
   const start=event.trimStartSeconds
   if(!Number.isSafeInteger(start)||start<0||start>=VIDEO_MAX_SECONDS)
     return {state:'range',duration}
   if(start===0){
     await db.query(
       "update app_private.telegram_owner_video_jobs set storage_path=$3,video_bytes=$4,"+
       "trim_start_seconds=0,state='preview',error_code=null,"+
       "last_update_id=greatest(last_update_id,$5),updated_at=now() "+
       "where practitioner_id=$1 and job_id=$2 and state in ('preview','cancelled')",
       [PRACTITIONER_ID,row.job_id,original.storage_path,Number(original.video_bytes),event.updateId])
     return {state:'reset',jobId:row.job_id,oldPath:row.storage_path,target:row.youtube_target}
   }
   if(duration<=start+1)return {state:'range',duration}
   if(row.state==='preview'&&start===Number(row.trim_start_seconds)&&
     row.storage_path!==original.storage_path){
     await db.query(
       'update app_private.telegram_owner_video_jobs '+
       'set last_update_id=greatest(last_update_id,$3),updated_at=now() '+
       "where practitioner_id=$1 and job_id=$2 and state='preview'",
       [PRACTITIONER_ID,row.job_id,event.updateId])
     return {state:'same',jobId:row.job_id,start,target:row.youtube_target}
   }
   await db.query(
     "update app_private.telegram_owner_video_jobs set state='trimming',"+
     "processing_started_at=now(),error_code=null,"+
     "last_update_id=greatest(last_update_id,$3),updated_at=now() "+
     "where practitioner_id=$1 and job_id=$2 and state in ('preview','cancelled')",
     [PRACTITIONER_ID,row.job_id,event.updateId])
   return {state:'reserved',jobId:row.job_id,start,target:row.youtube_target,
     originalPath:original.storage_path,originalBytes:Number(original.video_bytes),
     oldPath:row.storage_path,oldStart:Number(row.trim_start_seconds)}
 })
}
async function cutVideo(config,batch,owner,fetcher){
 let nextPath=null
 try{
   const storage=await storageClient(config)
   const {data,error}=await storage.download(batch.originalPath)
   if(error||!data||data.size!==batch.originalBytes)fail('VIDEO_STORAGE_READ_FAILED')
   const original=Buffer.from(await data.arrayBuffer())
   if(original.length!==batch.originalBytes)fail('VIDEO_STORAGE_READ_FAILED')
   const {default:ffmpegPath}=await import('ffmpeg-static')
   const executable=await resolveOwnerVideoFfmpegPath(ffmpegPath)
   const trimmed=await trimOwnerTelegramVideo(original,{startSeconds:batch.start,executable})
   // Unique path avoids old Telegram previews being silently overwritten.
   // The canonical original remains available in owner-only /admin/materials.
   nextPath='telegram-slides/'+batch.jobId+'-cut-'+randomUUID()+'.mp4'
   const {error:uploadError}=await storage.upload(nextPath,
     new Blob([trimmed],{type:'video/mp4'}),{
       contentType:'video/mp4',upsert:false,cacheControl:'3600'})
   if(uploadError)fail('VIDEO_STORAGE_UPLOAD_FAILED')
   const updated=await dbVideo(config,async db=>db.query(
     "update app_private.telegram_owner_video_jobs set state='preview',"+
     "storage_path=$3,video_bytes=$4,trim_start_seconds=$5,error_code=null,updated_at=now() "+
     "where practitioner_id=$1 and job_id=$2 and state='trimming'",
     [PRACTITIONER_ID,batch.jobId,nextPath,trimmed.length,batch.start]))
   if(updated.rowCount!==1)fail('VIDEO_SESSION_CHANGED')
   if(batch.oldPath!==batch.originalPath&&batch.oldPath!==nextPath&&
     /^telegram-slides\/[0-9a-f-]{36}-cut-[0-9a-f-]{36}\.mp4$/.test(batch.oldPath))
     await storage.remove([batch.oldPath]).catch(()=>{})
   try{
     await sendOwnerPreview(owner,trimmed,batch.jobId,fetcher,
       '✂️ Начало удалено: '+batch.start+' сек.',batch.start,batch.target)
     await markPreviewDelivery(config,batch.jobId,true).catch(()=>{})
   }catch{
     await markPreviewDelivery(config,batch.jobId,false).catch(()=>{})
     await ownerMessage(owner,'✅ Обрезанный MP4 сохранён приватно, но Telegram не подтвердил доставку. '+
       'Нажми /video_retry; YouTube не затронут.',null,fetcher).catch(()=>{})
   }
 }catch(error){
   const code=/^VIDEO_[A-Z_]+$/.test(error?.message||'')?error.message:'VIDEO_TRIM_FAILED'
   await dbVideo(config,async db=>db.query(
     "update app_private.telegram_owner_video_jobs set state='preview',error_code=$3,updated_at=now() "+
     "where practitioner_id=$1 and job_id=$2 and state='trimming'",
     [PRACTITIONER_ID,batch.jobId,code])).catch(()=>{})
   // A failed DB acknowledgement can follow a committed reference update.
   // A missing/failed readback cannot prove this uniquely named cut is unused.
   // Retain it on failure; reconciliation, not this catch, must prove orphanhood.
   await ownerMessage(owner,'⚠️ Не удалось подтвердить результат обрезки. '+
     'Текущий приватный черновик мог обновиться. '+
     'Проверь /video_status и просмотри актуальный черновик перед повторной обрезкой или подтверждением публикации.',null,fetcher).catch(()=>{})
 }
}

async function reservePublish(config,event){
 return dbVideo(config,async db=>{
   const row=(await db.query(
     'select job_id,state,storage_path,video_bytes,youtube_video_id,trim_start_seconds,youtube_target,'+
     'youtube_title,youtube_description,video_mode,story_selection from app_private.telegram_owner_video_jobs '+
     'where practitioner_id=$1 for update',
     [PRACTITIONER_ID])).rows[0]
   if(!row||row.job_id!==event.jobId)return {state:'missing'}
   if(!videoTargetValid(event.target)||row.youtube_target!==event.target)return {state:'wrong_target',target:row.youtube_target}
   if(row.state==='uploaded')return {state:'uploaded',videoId:row.youtube_video_id,target:row.youtube_target}
   if(row.state==='uncertain')return {state:'uncertain',videoId:row.youtube_video_id,target:row.youtube_target}
   if(row.state!=='preview'||!row.storage_path||!row.video_bytes)
     return {state:'inactive'}
   // Old Telegram buttons never approve a newly trimmed version (or vice versa).
   if(event.trimStartSeconds!==Number(row.trim_start_seconds))
     return {state:'changed',trimStartSeconds:Number(row.trim_start_seconds)}
   let publishDescription=null
   if(row.video_mode==='story'){
     try{
       publishDescription=storyYoutubeDescription(row.youtube_description,
         row.story_selection?.renderedSceneIds,
         row.story_selection?.renderedPhotoSources)
     }catch(error){
       return {state:String(error?.message||'').includes('DESCRIPTION_TOO_LONG')
         ?'story_description_too_long':'story_attribution_missing'}
     }
   }
   await db.query(
     "update app_private.telegram_owner_video_jobs set state='publishing',"+
     'updated_at=now(),processing_started_at=now() where practitioner_id=$1 and job_id=$2',
     [PRACTITIONER_ID,event.jobId])
   return {state:'reserved',jobId:row.job_id,path:row.storage_path,
     bytes:Number(row.video_bytes),trimStartSeconds:Number(row.trim_start_seconds),target:row.youtube_target,
     youtubeTitle:row.youtube_title||null,youtubeDescription:row.youtube_description,publishDescription}
 })
}
async function updatePublish(config,jobId,state,{videoId=null,code=null}={}){
 await dbVideo(config,async db=>{
   const updated=await db.query(
     'update app_private.telegram_owner_video_jobs set state=$3,'+
     'youtube_video_id=coalesce($4,youtube_video_id),error_code=$5,updated_at=now() '+
     'where practitioner_id=$1 and job_id=$2 and state in (\'publishing\',\'uncertain\')',
     [PRACTITIONER_ID,jobId,state,videoId,code])
   if(updated.rowCount!==1)fail('VIDEO_SESSION_CHANGED')
 })
}
async function publishVideo(config,batch,owner,fetcher){
 let begun=false,knownVideoId=null
 try{
   const grant=await ownerVideoGrant(config,batch.target)
   const google=oauthConfig()
   if(!grant||!google)fail('VIDEO_YOUTUBE_NOT_CONNECTED')
   const storage=await storageClient(config)
   const {data,error}=await storage.download(batch.path)
   if(error||!data||data.size!==batch.bytes)fail('VIDEO_STORAGE_READ_FAILED')
   const mp4=Buffer.from(await data.arrayBuffer())
   if(mp4.length!==batch.bytes)fail('VIDEO_STORAGE_READ_FAILED')
   const {refreshYoutubeAccess,uploadUnlistedTarget}=
     await import('./owner-telegram-video-youtube.mjs')
   const token=await refreshYoutubeAccess(grant.refreshToken,google,fetcher)
   const title=batch.youtubeTitle||((batch.target==='en'?'Telegram video':'Видео из Telegram')+
     ' · '+new Date().toISOString().slice(0,10))
   const description=batch.publishDescription??(batch.youtubeDescription??'Авторские фотографии и аудио · Holistic House')
   const result=await uploadUnlistedTarget(mp4,token,{
     fetcher,title,description,target:batch.target,channelId:grant.channelId,
     onBeginUpload:async()=>{
       begun=true
       await updatePublish(config,batch.jobId,'uncertain',{code:'UPLOAD_IN_PROGRESS'})
     },
     onUploaded:async videoId=>{
       knownVideoId=videoId
       await updatePublish(config,batch.jobId,'uncertain',{videoId,code:'READBACK_PENDING'})
     }
   })
   await updatePublish(config,batch.jobId,'uploaded',{videoId:result.id})
   // Record the exact destination and channel; write failures never retry an upload.
   try{
     const {getYoutubeHistoryStore}=await import('../youtube/upload-history-store.js')
     await getYoutubeHistoryStore()?.save({
       target:batch.target,channelId:grant.channelId,videoId:result.id,
       title:result.title||title,requestedVisibility:'unlisted',privacyStatus:'unlisted'
     })
   }catch{/* The exact private job is authoritative; never create a duplicate upload. */}
   const label=videoTargetLabel(batch.target)
   const channelLabel=batch.target==='en'?'@aatapro':'@shamanic_academy'
   await ownerMessage(owner,'✅ Загружено на '+label+' ('+channelLabel+') и обработано с доступом «По ссылке» (Unlisted):\n'+
     'https://www.youtube.com/watch?v='+result.id+
     '\n\nПроверь воспроизведение в YouTube Studio.',
     batch.target==='ru'?{inline_keyboard:[
       [{text:'✏️ Название / описание',callback_data:'hh-video:me:'+batch.jobId}],
       [{text:'🌐 Изменить доступ · Для всех / По ссылке',
         callback_data:'hh-video:vis:'+batch.jobId}]
     ]}:null,fetcher)
 }catch(error){
   const code=/^VIDEO_[A-Z_]+$/.test(error?.message||'')?error.message:'VIDEO_YOUTUBE_FAILED'
   if(!begun)await updatePublish(config,batch.jobId,'preview',{code}).catch(()=>{})
   await ownerMessage(owner,begun
     ?knownVideoId
       ?'⏳ YouTube получил видео и вернул ID, но ещё не подтвердил обработку. '+
         'Повторной загрузки не будет. Адрес существующей записи:\n'+
         'https://www.youtube.com/watch?v='+knownVideoId+
         '\nНажми /video_status для чтения статуса.'
       :'⚠️ Исход отправки в YouTube неизвестен: подтверждённый ID не получен. '+
         'Повторная загрузка заблокирована. Проверь YouTube Studio.'
     :'⚠️ '+videoTargetLabel(batch.target)+' не подключён или не подтвердил нужный канал. MP4 остался приватным. '+
       'Подключение: https://holistichouse.vercel.app/api/admin/telegram-video/youtube/start?target='+batch.target,
     begun?{inline_keyboard:[[{text:'🔎 Проверить обработку · без перезагрузки',
       callback_data:'hh-video:status'}]]}:null,fetcher).catch(()=>{})
 }
}
async function verifyUncertain(config,id,target='ru',owner,fetcher,{silentPending=false}={}){
 // READ-ONLY Google check of a previously uploaded ID, never a new POST/PUT.
 // A DB compare-and-set prevents duplicate success messages from cron and Dot.
 try{
   const grant=await ownerVideoGrant(config,target),google=oauthConfig()
   if(!grant||!google)fail('VIDEO_YOUTUBE_NOT_CONNECTED')
   const {refreshYoutubeAccess,verifyUploadedTarget}=
     await import('./owner-telegram-video-youtube.mjs')
   const token=await refreshYoutubeAccess(grant.refreshToken,google,fetcher)
   const data=await verifyUploadedTarget(id,token,{target,channelId:grant.channelId,fetcher})
   const job=await dbVideo(config,async db=>(await db.query(
     "update app_private.telegram_owner_video_jobs set state='uploaded',error_code=null,"+
     "updated_at=now() where practitioner_id=$1 and youtube_video_id=$2 and youtube_target=$3 and state='uncertain' returning job_id",
     [PRACTITIONER_ID,id,target])).rows[0])
   if(!job)return {state:'already_reconciled'}
   try{
     const {getYoutubeHistoryStore}=await import('../youtube/upload-history-store.js')
     await getYoutubeHistoryStore()?.save({
       target,channelId:grant.channelId,videoId:data.id,
       title:data.title||'Видео из Telegram',requestedVisibility:'unlisted',
       privacyStatus:'unlisted'
     })
   }catch{/* DB is the authoritative verified receipt; never retry uploads. */}
   await ownerMessage(owner,'✅ YouTube подтвердил обработку · '+videoTargetLabel(target)+' · «По ссылке».\n'+
     'https://www.youtube.com/watch?v='+data.id+
     '\nРолик повторно не отправлялся.',{
       inline_keyboard:[
         [{text:'✏️ Название / описание',callback_data:'hh-video:me:'+job.job_id}],
         [{text:'🌐 Изменить доступ · Для всех / По ссылке',
           callback_data:'hh-video:vis:'+job.job_id}]
       ]
     },fetcher).catch(()=>{})
   return {state:'uploaded',videoId:data.id}
 }catch{
   if(!silentPending)await ownerMessage(owner,
     '⏳ YouTube ещё не подтвердил обработку видео с известным ID. '+
     'Повторная отправка заблокирована. Проверь /video_status позднее; '+
     'можно открыть запись: https://www.youtube.com/watch?v='+id,
     {inline_keyboard:[[{text:'🔎 Проверить обработку · без перезагрузки',
       callback_data:'hh-video:status'}]]},fetcher).catch(()=>{})
   return {state:'pending'}
 }
}

// Used only inside an already CRON_SECRET-authorized existing daily server
// maintenance. One current owner video, one read-only Google ID reconciliation,
// no client media, no new upload and no extra scheduled Vercel function.
export async function reconcilePendingOwnerYoutubeVideo(config,{
 env=process.env,fetcher=fetch
}={}){
 if(env.VERCEL_ENV==='preview'||env.HH_OWNER_VIDEO_ENABLED!=='true')
   return {state:'disabled'}
 const row=await dbVideo(config,async db=>(await db.query(
   'select youtube_video_id,youtube_target,state,updated_at from app_private.telegram_owner_video_jobs '+
   'where practitioner_id=$1',[PRACTITIONER_ID])).rows[0])
 // Do not race the original in-flight YouTube processing poll. The daily
 // fallback applies only to older pending provider receipts.
 const lastChange=new Date(row?.updated_at||0).getTime()
 if(row?.state!=='uncertain'||!row.youtube_video_id||
   !Number.isFinite(lastChange)||Date.now()-lastChange<180000)
   return {state:'nothing_pending'}
 const owner=await activeOwner(config,env,'practice')
 if(!owner)return {state:'owner_unavailable'}
 return verifyUncertain(config,row.youtube_video_id,row.youtube_target||'ru',owner,fetcher,{silentPending:true})
}

// Only the exact most recent Dot upload can be edited from its owner chat.
// In particular, no caller may supply arbitrary YouTube IDs or access another
// master's library/consented submission via the Telegram visibility buttons.
async function selectedDotYoutubeVideo(config,jobId=null){
 return dbVideo(config,async db=>{
   const row=(await db.query(
     'select job_id,state,youtube_video_id,youtube_target from app_private.telegram_owner_video_jobs '+
     'where practitioner_id=$1',[PRACTITIONER_ID])).rows[0]
   return row?.state==='uploaded'&&row.youtube_video_id&&row.youtube_target==='ru'&&
     (!jobId||row.job_id===jobId)?row:null
 })
}
async function dotYoutubeVisibility(config,owner,row,fetcher){
 const {ownerRuYoutubeVisibility}=await import('./owner-telegram-video-visibility.mjs')
 const token=await ownerRuYoutubeAccessToken(config,fetcher)
 const details=await ownerRuYoutubeVisibility(row.youtube_video_id,token,fetcher)
 if(details.privacyStatus==='private'){
   await ownerMessage(owner,'🔒 Google сообщает, что видео Private. '+
     'Для его публикации проверьте ограничения в YouTube Studio. '+
     'Автоматически доступ не меняю.',null,fetcher)
   return
 }
 await ownerMessage(owner,'🎬 '+(details.title||'Видео')+
   '\nРусский канал @shamanic_academy'+
   '\nТекущий доступ: '+(details.privacyStatus==='public'?'🌐 Для всех (Public)':'🔗 По ссылке (Unlisted)')+
   '\nhttps://www.youtube.com/watch?v='+details.id+
   '\nДругие видео и мастерские материалы не затрагиваются.',
   ownerVideoVisibilityMenuButtons(row.job_id,details.privacyStatus),fetcher)
}
async function applyDotVisibility(config,owner,row,target,fetcher){
 try{
   const token=await ownerRuYoutubeVisibilityAccessToken(config,fetcher)
   const {changeOwnerRuYoutubeVisibility}=await import('./owner-telegram-video-visibility.mjs')
   const done=await changeOwnerRuYoutubeVisibility(row.youtube_video_id,token,target,fetcher)
   // Reconcile the existing owner uploader's display status only after a
   // genuine Google processed/current-privacy readback. Redis failures cannot
   // undo a confirmed YouTube status and must never trigger a second API PUT.
   try{
     const {getYoutubeHistoryStore}=await import('../youtube/upload-history-store.js')
     await getYoutubeHistoryStore()?.updateVerifiedPrivacy(done.id,done.privacyStatus)
   }catch{/* YouTube readback remains authoritative. */}
   await ownerMessage(owner,'✅ YouTube подтвердил статус существующего ролика: '+
     (done.privacyStatus==='public'?'🌐 Для всех (Public)':'🔗 По ссылке (Unlisted)')+
     '\nhttps://www.youtube.com/watch?v='+done.id+
     '\nПовторной загрузки видео не было.',
     ownerVideoVisibilityMenuButtons(row.job_id,done.privacyStatus),fetcher)
 }catch(error){
   const scope=error?.message==='VIDEO_YOUTUBE_VISIBILITY_CONSENT_REQUIRED'
   const blocked=error?.message==='VIDEO_YOUTUBE_VISIBILITY_BLOCKED'
   await ownerMessage(owner,scope?
     '🔐 Google требует отдельное разрешение на изменение видимости. '+
     'Откройте https://holistichouse.vercel.app/api/admin/telegram-video/youtube/start?visibility=1 '+
     'и разрешите доступ. Существующий ролик НЕ изменён.':
     blocked?'⚠️ YouTube запретил менять публичность этого видео. '+
       'Проверьте ограничения канала и ролика в https://studio.youtube.com/ . '+
       'Автоматически повторять операцию не буду.':
     '⚠️ YouTube пока не подтвердил изменение доступа. Не повторяю запись наугад. '+
     'Проверьте /video_visibility или YouTube Studio; видео не загружаю повторно.',
     null,fetcher).catch(()=>{})
 }
}

export async function receiveOwnerTelegramVideoWebhook(config,update,{
 env=process.env,fetcher=fetch,now=Date.now(),channel='practice'
}={}){
 // Each caller verifies its own Telegram webhook secret before reaching here.
 // Owner videos are created only in the shared-practice Dot bot. Legacy
 // owner commands on the signed CRM bot get a link to Dot, not another job.
 // Never expose this on dedicated customer bots or arbitrary webhooks.
 if(channel==='crm')return receiveOwnerTelegramVideoCrmFallback(config,update,{env,fetcher,now})
 if(channel!=='practice'||telegramClientBotMode(env)!=='shared_practice')return {handled:false}
 // Fast-path other bot commands and ordinary customer text with no database reads.
 if(env.VERCEL_ENV==='preview'||env.HH_OWNER_VIDEO_ENABLED!=='true')return {handled:false}
 const username=telegramClientBotUsername(env)
 const event=parseOwnerVideoUpdate(update,{now,botUsername:username})
 if(!event)return {handled:false}
 const owner=await activeOwner(config,env,'practice')
 if(!owner||event.chatId!==owner.chat||event.userId!==owner.chat)return {handled:false}
 if(event.callbackId)await answerCallback(owner,event.callbackId,'Принято',fetcher)
 if(event.action==='story_start'){
   if(await ownerAudioCombineBusy(config)){
     await ownerMessage(owner,'Сначала заверши текущую сборку аудио через /done или /cancel.',null,fetcher)
     return {handled:true}
   }
   const active=await dbVideo(config,async db=>(await db.query(
     'select state,expires_at from app_private.telegram_owner_video_jobs '+
     'where practitioner_id=$1',[PRACTITIONER_ID])).rows[0])
   if(active?.state==='collecting'&&new Date(active.expires_at).getTime()>Date.now()){
     await ownerMessage(owner,'🎬 Другая видеосборка уже открыта. '+ 
       'Сначала заверши /video_done либо отмени /video_cancel.',null,fetcher)
     return {handled:true}
   }
   const {beginOwnerStorySelection}=await import('./owner-telegram-story-selection.js')
   const result=await beginOwnerStorySelection(config)
   await ownerMessage(owner,'🎬 Видео по сюжету · шаг 1/5. Выбери категорию. Это выбор сюжета, монтаж ещё не запущен.',result.picker.reply_markup,fetcher)
   return {handled:true}
 }
 if(event.action==='story_choice'){
   const {applyOwnerStoryChoice}=await import('./owner-telegram-story-selection.js')
   const result=await applyOwnerStoryChoice(config,event.storyCallback)
   if(result.state==='selected'){
     const names={subcategory:'подкатегорию',topic:'тему',scenario:'сценарий',plot:'сюжет'}
     await ownerMessage(owner,'🎬 Следующий шаг: выбери '+(names[result.step]||'вариант')+'.',result.picker.reply_markup,fetcher)
   }else if(result.state==='complete'){
     const plot=resolveTelegramStoryPlot(result.selection.plotId)
     const coverage=plot?inspectStoryPlotCoverage(plot.id):null
     if(!coverage?.readyForPlanning){
       await ownerMessage(owner,'⏳ Для сюжета не найдено четырёх пригодных MP4 или одобренных фотографий. '+
         'Монтаж не запущен. Попробуй другой сюжет /video_story или свои фото в /video.',null,fetcher)
       return {handled:true}
     }
     const job=await startJob(config,{...event,action:'story_start',
       plotId:plot.id,selection:result.selection})
     if(job.state==='started'||job.state==='active')
       await ownerMessage(owner,'✅ Сюжет: «'+plot.label+'». '+ 
         (coverage.plannedSource==='licensed_still_photos'
           ?'📷 Найдены четыре тематические фотографии. Сделаю плавный символический монтаж; буквальных событий сюжета на этих фото нет. '
           :'🎞 Видеосцены подбираются символически, а не как дословная киносъёмка. ')+ 
         'Выбери канал, затем пришли аудио OGG/MP3/M4A/WAV (до 30 минут). '+ 
         'После загрузки нажми /video_done; публикация только с твоего разрешения.',
         ownerVideoTargetKeyboard(job.id),fetcher)
     else await ownerMessage(owner,'⚠️ Другая сборка ещё активна. '+ 
       'Проверь /video_status, при необходимости отмени /video_cancel и начни заново.',
       null,fetcher)
   }else{
     await ownerMessage(owner,'Кнопка устарела или выбор недоступен. Начни заново: /video_story.',null,fetcher)
   }
   return {handled:true}
 }
 if(event.action==='story_aspect'){
   const set=await updateStoryAspect(config,event);
   await ownerMessage(owner,
     set.state==='selected'
       ?'📐 Формат ролика: '+(set.aspect==='portrait'?'вертикальный 9:16':'горизонтальный 16:9')+
         '. Этот формат будет применён при сборке MP4. Отправь аудио и нажми /video_done.'
       :set.state==='stale'
         ?'⚠️ Устаревшая кнопка формата. Проверь /video_status.'
         :'⚠️ Не найдена активная сюжетная сборка. Начни /video_story.',
     set.state==='selected'?storyAspectButtons(set.jobId):null,fetcher).catch(()=>{});
   return {handled:true};
 }
 if(event.action==='start'){
   if(channel==='practice'&&await ownerAudioCombineBusy(config)){
     await ownerMessage(owner,'🎧 Сейчас открыта сборка нескольких аудио. '+
       'Сначала заверши её кнопкой «Готово · объединить» (/done) '+
       'или отмени через /cancel. Затем нажми /video. '+
       'Файлы текущей аудиосборки не изменены.',null,fetcher)
     return {handled:true}
   }
   const result=await startJob(config,event)
   const intro=ownerVideoStartMessage(result.target,result.id)
   await ownerMessage(owner,result.state==='started'?intro.text:
     result.state==='active'?'🎬 Сборка уже открыта. Назначение: '+(videoTargetValid(result.target)?videoTargetLabel(result.target):'ещё не выбрано')+'. '+(videoTargetValid(result.target)?'Добавляй фотографии и аудио; затем нажми «Собрать видео».':'Сначала выбери YouTube ниже.'):
     result.state==='busy'?'🎬 Предыдущий видеоролик ещё обрабатывается.':'Уже обработано.',
     result.state==='started'||result.state==='active'?intro.reply_markup:null,fetcher)
   return {handled:true}
 }
  if(event.action==='choose'){
   const result=await chooseJobTarget(config,event)
   if(result.state==='selected_saved'){
     await ownerMessage(owner,'🎬 Назначение готового MP4: '+videoTargetLabel(result.target)+
       '. Тот же приватный ролик готов к отдельному подтверждению публикации.',
       ownerVideoPreviewButtons(result.id,result.trimStartSeconds,result.target),fetcher).catch(()=>{})
     return {handled:true}
   }
   if(result.state==='selected'){
     if(result.videoMode==='story'){
       const plot=resolveTelegramStoryPlot(result.plotId)
       await ownerMessage(owner,'🎬 Сюжет: '+(plot?.label||'выбран')+'. '+ 
         'Отправь 1–15 аудиозаписей общей длительностью до 30 минут, '+ 
         'затем нажми /video_done. Фотографии сюда не добавляются.\nВыбери формат видео:',
         storyAspectButtons(result.id),fetcher)
       return {handled:true}
     }
   }
   const intro=ownerVideoStartMessage(result.target,result.id)
   await ownerMessage(owner,result.state==='selected'?intro.text:
     result.state==='locked'?'⚠️ Назначение уже закреплено за принятыми файлами: '+
       (videoTargetValid(result.target)?videoTargetLabel(result.target):'не выбрано')+
       '. Для смены канала отмени сборку и начни /video.'
     :result.state==='stale'?'Эта кнопка относится к старой сессии. Нажми /video и выбери канал заново.'
     :'Активная сборка не найдена. Нажми /video.',
     result.state==='selected'?intro.reply_markup:null,fetcher).catch(()=>{})
   return {handled:true}
 }
if(event.action==='queue'){
   // Owner-private bot only: show counts and a link to the authenticated
   // review UI, never auto-publish a third-party video from a Telegram click.
   try{
     const {listOwnerYoutubeCandidates}=await import('../youtube/owner-publication-service.js')
     const queue=await listOwnerYoutubeCandidates(config)
     const waiting=queue.requests.filter(row=>row.sourceType==='practitioner_presentation'&&
       row.state==='requested').length
     await ownerMessage(owner,'📺 Очередь Holistic House → русский YouTube:\n'+
       'Мои готовые видео: '+queue.materials.length+
       '\nЗаявки мастеров: '+waiting+
       '\nПубликуются только отдельно просмотренные и одобренные ролики. '+
       'Оригинальные MP4 остаются на сайте.',
       {inline_keyboard:[[{text:'🎬 Открыть очередь и проверить ролики',
         url:'https://holistichouse.vercel.app/admin/youtube-upload'}]]},
       fetcher)
   }catch{
     await ownerMessage(owner,'Очередь YouTube временно недоступна. Открой: '+
       'https://holistichouse.vercel.app/admin/youtube-upload',null,fetcher).catch(()=>{})
   }
   return {handled:true}
 }
 if(['metadata_menu','metadata_help','metadata_set','metadata_apply','metadata_cancel'].includes(event.action)){
   const metadata=await import('./owner-telegram-video-metadata-service.js')
   if(event.action==='metadata_set'){
     const result=await metadata.stageOwnerDotMetadata(config,{
       field:event.metadataField,raw:event.metadataValue,updateId:event.updateId,
       jobId:event.jobId||null})
     if(result.state==='saved_private'){
       await ownerMessage(owner,'✅ '+(result.field==='title'?'Название':'Описание')+
         ' сохранено в приватном черновике для ЭТОГО видео.\n'+
         (result.value||'(без описания)')+
         '\nНа YouTube пока ничего не менялось. После просмотра нажми публикацию.',
         ownerVideoMetadataMenuButtons(result.jobId),fetcher)
     }else if(result.state==='pending'){
       await ownerMessage(owner,'✏️ Проверь новое '+
         (result.field==='title'?'название':'описание')+' для существующего видео:\n'+
         (result.value||'(очистить описание)')+
         '\n\nИзменится только это поле у уже загруженного ролика на русском канале.'+
         ' Нажми «Подтвердить», если это точно твой текст.',
         ownerVideoMetadataEditButtons(result.jobId,result.nonce),fetcher)
     }else{
       const text=result.state==='invalid'
         ?'⚠️ Название: 1–100 символов, описание: до 3000 символов/4800 байт. '+
          'Символы < и > недопустимы. Для очистки описания: /video_description -.'
         :result.state==='story_description_too_long'
           ?'⚠️ Описание вместе с титрами CC BY слишком длинное. Сократи текст.'
         :result.state==='story_attribution_missing'
           ?'⚠️ Не подтверждены исходники MP4. Правка описания заблокирована.'
         :result.state==='metadata_uncertain'
           ?'⚠️ Предыдущая правка ещё проверяется в YouTube. '+
             'Новая запись заблокирована, чтобы не потерять её результат. '+
             'Команда /video_edit читает текущее состояние.'
           :'Для изменения нужен актуальный видеочерновик или уже загруженное видео Dot. '+
             'Посмотри /video_status.'
       await ownerMessage(owner,text,null,fetcher).catch(()=>{})
     }
     return {handled:true}
   }
   if(event.action==='metadata_apply'){
     if(!await ownerVideoVisibilityConnected(config,env)){
       await ownerMessage(owner,'🔐 Google ещё не предоставил право редактировать '+
         'название/описание. Однократно открой '+
         'https://holistichouse.vercel.app/api/admin/telegram-video/youtube/start?visibility=1 '+
         'После подтверждения повтори новую команду /video_title или /video_description. '+
         'Текущее видео не изменилось.',null,fetcher).catch(()=>{})
       return {handled:true}
     }
     const batch=await metadata.reserveOwnerDotMetadata(config,{
       jobId:event.jobId,nonce:event.metadataNonce})
     if(batch.state!=='reserved'){
       await ownerMessage(owner,'Это старое или уже использованное подтверждение. '+
         'Напиши /video_edit, чтобы проверить актуальную версию.',null,fetcher).catch(()=>{})
       return {handled:true}
     }
     await ownerMessage(owner,'⏳ Изменяю только '+(batch.field==='title'?'название':'описание')+
       ' существующего видео. Другие поля и доступ к ролику сохраняются.',
       null,fetcher).catch(()=>{})
     return {handled:true,background:async()=>{
       const done=await metadata.applyOwnerDotMetadata(config,batch,{fetcher})
       if(done.state==='applied'){
         try{
           if(done.field==='title'){
             const {updateOwnerYoutubeHistoryTitle}=await import(
               '../youtube/owner-youtube-history-title.mjs')
             await updateOwnerYoutubeHistoryTitle(done.videoId,done.value)
           }
         }catch{/* Google readback remains authoritative. */}
         await ownerMessage(owner,'✅ YouTube подтвердил новое '+
           (done.field==='title'?'название':'описание')+' для существующего видео:\n'+
           (done.value||'(описание очищено)')+
           '\nhttps://www.youtube.com/watch?v='+done.videoId+
           '\nВидео повторно не загружалось.',
           null,fetcher).catch(()=>{})
       }else if(done.state==='consent_required'){
         await ownerMessage(owner,'🔐 Google не подтвердил право редактировать видео. '+
           'Используй https://holistichouse.vercel.app/api/admin/telegram-video/youtube/start?visibility=1 '+
           'После согласия повтори команду /video_title или /video_description '+
           'и подтверди её. Видео не изменилось.',null,fetcher).catch(()=>{})
       }else await ownerMessage(owner,'⚠️ YouTube не подтвердил итог правки. '+
         'Повторный запрос редактирования не отправляю. '+
         'Используй /video_edit для безопасной проверки статуса или YouTube Studio.',
         null,fetcher).catch(()=>{})
     }}
   }
   if(event.action==='metadata_cancel'){
     const result=await metadata.cancelOwnerDotMetadata(config,{
       jobId:event.jobId,nonce:event.metadataNonce})
     await ownerMessage(owner,result.state==='cancelled'
       ?'✖ Изменение отменено. Название и описание в YouTube не затронуты.'
       :'Эта кнопка от старой или уже подтверждённой правки. Проверка: /video_edit.',
       null,fetcher).catch(()=>{})
     return {handled:true}
   }
   const row=await metadata.ownerDotMetadataState(config,event.jobId||null)
   if(!row||!['collecting','preview','uploaded'].includes(row.state)){
     await ownerMessage(owner,'Для правки нужен текущий черновик или уже загруженный '+
       'на YouTube ролик. Проверь /video_status.',null,fetcher).catch(()=>{})
     return {handled:true}
   }
   if(row.metadata_edit_state==='uncertain'&&row.state==='uploaded'){
     const result=await metadata.verifyUncertainOwnerDotMetadata(config,{fetcher})
     await ownerMessage(owner,result.state==='applied'
       ?'✅ Google подтвердил предыдущую правку. Новая отправка не выполнялась.'
       :'⏳ Предыдущая правка имеет неопределённый исход. Проверь YouTube Studio; '+
         'не повторяй PUT и не создавай новый ролик.',
       null,fetcher).catch(()=>{})
     if(result.state!=='applied')return {handled:true}
   }
   if(event.action==='metadata_help'){
     const prompt=ownerVideoMetadataReplyPrompt(row.job_id,
       event.metadataField==='description'?'description':'title')
     await ownerMessage(owner,prompt.text,prompt.reply_markup,fetcher).catch(()=>{})
     return {handled:true}
   }
   let currentTitle=row.youtube_title||'не задано'
   let currentDescription=row.youtube_description||'не задано'
   if(row.state==='uploaded'&&row.youtube_video_id){
     try{
       const token=await ownerRuYoutubeAccessToken(config,fetcher)
       const {ownerRuYoutubeMetadata}=await import('./owner-telegram-video-visibility.mjs')
       const provider=await ownerRuYoutubeMetadata(row.youtube_video_id,token,fetcher)
       currentTitle=provider.title||currentTitle
       currentDescription=provider.description||'(пусто)'
     }catch{
       await ownerMessage(owner,'Не удалось прочитать метаданные YouTube. '+
         'Видео не изменено. Повтори /video_edit.',null,fetcher).catch(()=>{})
       return {handled:true}
     }
   }
   const descriptionView=currentDescription.length>1000
     ?currentDescription.slice(0,1000)+'… (сокращённый просмотр)':currentDescription
   await ownerMessage(owner,'🎬 '+(row.state==='uploaded'?'YouTube-видео':'Приватный черновик')+
     '\n✏️ Название: '+currentTitle+
     '\n📝 Описание: '+descriptionView+
     '\n\nНажми кнопку, затем введи новое название или описание командой. '+
     (row.state==='uploaded'?'Изменение на YouTube потребует отдельного подтверждения.':
       'Публикация на YouTube останется отдельным действием.'),
     ownerVideoMetadataMenuButtons(row.job_id),fetcher)
   return {handled:true}
 }
 if(['visibility_menu','visibility_choice','visibility_apply'].includes(event.action)){
   const row=await selectedDotYoutubeVideo(config,event.jobId||null)
   if(!row){
     await ownerMessage(owner,'⏳ Для изменения доступа нужен уже обработанный '+
       'ролик из текущей сборки Dot. Проверь /video_status. '+
       'Чужие видео не меняются.',null,fetcher).catch(()=>{})
     return {handled:true}
   }
   if(event.action==='visibility_menu'){
     try{await dotYoutubeVisibility(config,owner,row,fetcher)}
     catch{
       await ownerMessage(owner,'Не удалось проверить видимость на YouTube. '+
         'Статус не изменён. Проверь позже /video_visibility.',null,fetcher).catch(()=>{})
     }
     return {handled:true}
   }
   if(!['public','unlisted'].includes(event.target))return {handled:true}
   if(event.action==='visibility_choice'){
     if(!await ownerVideoVisibilityConnected(config,env)){
       await ownerMessage(owner,'🔐 Для переключения Public / Unlisted '+
         'Google требует однократное расширение разрешения. '+
         'Подключите: https://holistichouse.vercel.app/api/admin/telegram-video/youtube/start?visibility=1 '+
         'После согласия вернитесь и нажмите /video_visibility. '+
         'Пока видео остаётся без изменений.',null,fetcher).catch(()=>{})
       return {handled:true}
     }
     await ownerMessage(owner,event.target==='public'
       ?'⚠️ Подтверждение: сделать ЭТО видео общедоступным (Public)? '+
         'Оно станет видимым в YouTube, возможен показ в поиске и рекомендациях. '+
         'Никаких приватных данных клиентов в нём быть не должно. '+
         'Другие ролики не меняются.'
       :'Подтвердить возврат ЭТОГО видео в доступ «По ссылке» (Unlisted)? '+
         'Те, у кого есть ссылка, по-прежнему смогут его смотреть.',
       ownerVideoVisibilityConfirmButtons(row.job_id,event.target),fetcher)
     return {handled:true}
   }
   if(!await ownerVideoVisibilityConnected(config,env)){
     await ownerMessage(owner,'Google не подтверждал право менять видимость. '+
       'Подключите: https://holistichouse.vercel.app/api/admin/telegram-video/youtube/start?visibility=1',
       null,fetcher).catch(()=>{})
     return {handled:true}
   }
   await ownerMessage(owner,'⏳ Проверяю Google и меняю доступ только для '+
     'https://www.youtube.com/watch?v='+row.youtube_video_id+
     '. Сообщу подтверждённый статус.',null,fetcher).catch(()=>{})
   return {handled:true,background:()=>applyDotVisibility(config,owner,row,event.target,fetcher)}
 }
 if(event.action==='status'){
   const row=await dbVideo(config,async db=>(await db.query(
     'select job_id,state,items,expires_at,error_code,video_bytes,title,processing_started_at,trim_start_seconds,youtube_video_id,youtube_target,video_mode,story_selection from app_private.telegram_owner_video_jobs '+
     'where practitioner_id=$1',[PRACTITIONER_ID])).rows[0])
   const collecting=row?.state==='collecting'&&new Date(row.expires_at).getTime()>Date.now()
   const totals=collecting?safeVideoParts(row.items):null
   const rendering=row?.state==='rendering'?safeVideoParts(row.items):null
   // A known YouTube ID from a previous upload must only be READ back.
   if(row?.state==='uncertain'&&row.youtube_video_id){
     await ownerMessage(owner,
       '🔎 Проверяю существующее YouTube-видео '+
       'https://www.youtube.com/watch?v='+row.youtube_video_id+
       '. Новую загрузку не создаю.',null,fetcher).catch(()=>{})
     return {handled:true,background:()=>verifyUncertain(
       config,row.youtube_video_id,row.youtube_target,owner,fetcher)}
   }
   if(row?.state==='uploaded'&&row.youtube_video_id){
     if(row.youtube_target==='en'){
       await ownerMessage(owner,'✅ English YouTube: https://www.youtube.com/watch?v='+row.youtube_video_id,null,fetcher).catch(()=>{})
       return {handled:true}
     }
     try{await dotYoutubeVisibility(config,owner,row,fetcher)}
     catch{await ownerMessage(owner,'✅ YouTube ID уже сохранён. '+
       'https://www.youtube.com/watch?v='+row.youtube_video_id+
       '\nПроверить видимость: /video_visibility. '+
       'Новая загрузка не выполнялась.',null,fetcher).catch(()=>{})}
     return {handled:true}
   }
   if(row?.state==='uncertain'){
     await ownerMessage(owner,
       '⚠️ Предыдущая отправка в YouTube имеет неизвестный исход и ещё не имеет ID. '+
       'Повторная загрузка запрещена. Проверь https://studio.youtube.com/ .',
       null,fetcher).catch(()=>{})
     return {handled:true}
   }
   const ready=row?.state==='preview'
   const cancelledDraft=row?.state==='cancelled'&&Boolean(row.video_bytes)
   const readyButtons=videoTargetValid(row?.youtube_target)?{inline_keyboard:[
     [{text:'🔁 Повторить доставку MP4',callback_data:'hh-video:retry'}],
     ...((ready||cancelledDraft)?[[{text:'✂️ Обрезать начало',callback_data:'hh-video:cut:'+row.job_id}]]:[]),
     [{text:'📁 Мои приватные видео',url:'https://holistichouse.vercel.app/admin/materials'}]]}:ownerVideoTargetKeyboard(row?.job_id)
   await ownerMessage(owner,totals&&row.video_mode==='story'
     ?'🎬 Сюжет: '+(resolveTelegramStoryPlot(row.story_selection?.plotId)?.label||'выбран')+
       '\\n🎙 Аудио: '+totals.audios+' · '+totals.seconds+
       ' сек\\n📐 Формат: '+(row.story_selection?.targetAspect==='portrait'?'9:16':'16:9')+
       '\\nПосле загрузки нажми /video_done.'
     :totals
     ?'📷 Фото: '+totals.images+'/'+VIDEO_IMAGE_LIMIT+
       '\n🎙 Аудио: '+totals.audios+'/'+VIDEO_AUDIO_LIMIT+
       '\n🎧 Звук: '+totals.seconds+'/'+VIDEO_MAX_SECONDS+' сек'+
       '\n📦 Исходники: '+(totals.bytes/1_000_000).toFixed(1)+'/'+(VIDEO_MAX_INPUT_BYTES/1_000_000)+' МБ'+
       '\nФайлы можно чередовать. Нажми «Собрать видео», когда готово.'
     :ready
       ?(row.error_code==='VIDEO_TELEGRAM_PREVIEW_UNCONFIRMED'
         ?'⚠️ MP4 готов, но Telegram не подтвердил его доставку.'
         :'✅ MP4 уже собран и сохранён приватно.')+
         '\n'+String(row.title||'Видео').slice(0,100)+
         '\nРазмер: '+(Number(row.video_bytes)/1_000_000).toFixed(1)+' МБ.'+
         (row.trim_start_seconds?'\n✂️ Начало: с '+row.trim_start_seconds+'-й секунды.':'')+
         '\nНажми «Повторить доставку MP4» либо открой видео в кабинете. YouTube не затронут.'
       :cancelledDraft?'✖ Публикация отменена, но оригинальный MP4 сохранён приватно. '+
         'Для возврата черновика: /video_cut 0; для обрезки: /video_cut 75. '+
         'YouTube не затронут.'
       :row?.state==='trimming'?'✂️ Обрезаю начало и готовлю новый приватный MP4. YouTube не затронут. Проверка: /video_status.'
       :row?.state==='rendering'?(rendering?ownerVideoRenderingMessage(rendering,row.processing_started_at)
         :'⏳ Собираю MP4. Повторно нажимать не нужно. После сборки видео придёт сюда.')
       :row?.state==='failed'?'⚠️ Предыдущая сборка не завершилась. Файлы сохранены для /video_done; либо начни новую: /video.'
       :'Активной видеосборки нет. Отправь /video, чтобы начать.',
     totals?ownerVideoStartMessage(row.youtube_target,row.job_id).reply_markup:(ready||cancelledDraft)?readyButtons:null,fetcher).catch(()=>{})
   return {handled:true}
 }
 if(event.action==='media'||event.action==='reject'){
   if(event.action==='reject'){
     const active=await dbVideo(config,async db=>(await db.query(
       "select state from app_private.telegram_owner_video_jobs where practitioner_id=$1",
       [PRACTITIONER_ID])).rows[0])
     if(active?.state!=='collecting')return {handled:false}
     await ownerMessage(owner,'⚠️ Файл не подходит: JPEG/PNG/WebP или OGG/MP3/M4A/WAV, '+
       'до 5 МБ за фото и 15 МБ за аудио, продолжительность каждой записи до 30 минут.',null,fetcher)
     return {handled:true}
   }
   const result=await appendMedia(config,event)
   if(result.state==='inactive')return {handled:false}
   if(result.state==='choose'){
     await ownerMessage(owner,'⚠️ Пока не выбран канал. Файл НЕ добавлен. '+ 
       'Выбери RU/EN и отправь аудио снова.',
       ownerVideoTargetKeyboard(result.jobId),fetcher)
     return {handled:true}
   }
   if(result.state==='story_duration_limit'){
     await ownerMessage(owner,'⚠️ Для сюжетного MP4 доступно до 1800 секунд '+ 
       'аудио. Этот новый аудиофайл НЕ добавлен: в наборе уже '+ 
       result.acceptedSeconds+' сек. Исходник не обрезан; YouTube не затронут. '+ 
       'Для длинной дорожки используй обычный режим /video с фотографией.',
       null,fetcher)
     return {handled:true}
   }
   if(result.state==='story_photo_unsupported'){
     await ownerMessage(owner,'📷 Для сюжета фотографии автоматически подбираются из проверенной библиотеки. '+ 
       'Это фото не добавлено. Для собственного фото воспользуйся /video.',
       null,fetcher)
     return {handled:true}
   }
   // Silence per-file receipts: Telegram uploads are accepted in the
   // locked session, but the owner needs only the original instructions
   // and the final assembled MP4. Report limit/errors, not every file.
   if(result.state==='limit'&&result.notify){
     const reasons={
       photos:'достигнут лимит 15 фото',audios:'достигнут лимит 15 аудио',
       bytes:'общий размер больше 90 МБ',seconds:'общая длительность больше 30 минут',
       invalid:'неподходящий формат или данные файла'
     }
     const totals=result.totals
     await ownerMessage(owner,'⚠️ Этот файл НЕ добавлен в будущий MP4: '+
       (reasons[result.reason]||reasons.invalid)+'.\n'+
       (totals?'Сейчас принято 📷 '+totals.images+'/'+VIDEO_IMAGE_LIMIT+
         ', 🎙 '+totals.audios+'/'+VIDEO_AUDIO_LIMIT+
         ', звук '+totals.seconds+' сек, размер '+(totals.bytes/1_000_000).toFixed(1)+' МБ.\n':'')+
       'Остальные файлы остаются в текущем наборе. Проверь /video_status.',
       null,fetcher).catch(()=>{})
   }
   return {handled:true}
 }
 if(event.action==='done'){
   if(!ownerVideoControlAllowed(event)){
     await ownerMessage(owner,'⚠️ Кнопка относится к старому интерфейсу. Нажми /video_done для текущего набора.',null,fetcher).catch(()=>{})
     return {handled:true}
   }
   const manifest=await renderManifest(config,event.jobId||null)
   if(manifest.state==='choose'){
     await ownerMessage(owner,'Сначала выбери канал для этого набора файлов.',ownerVideoTargetKeyboard(manifest.jobId),fetcher).catch(()=>{})
     return {handled:true}
   }
   if(manifest.state==='plot_missing'){
     await ownerMessage(owner,'Сюжет не выбран. Начни /video_story и выбери доступные кадры.',
       null,fetcher)
     return {handled:true}
   }
   if(manifest.state==='ready'){
     await ownerMessage(owner,manifestText(manifest.totals,manifest.videoMode,manifest.plotId,manifest.targetAspect),
       ownerVideoConfirmationButtons(manifest.jobId,manifest.lastUpdateId,manifest.itemCount),fetcher).catch(()=>{})
     return {handled:true}
   }
   const notes={
     missing:'Новая сборка: /video',
     stale:'⚠️ Это кнопка другой сборки. Проверь /video_status и нажми /video_done для текущего набора.',
     few:'Для сюжетного монтажа нужен аудиотрек; для фото-слайдшоу ещё и фото. Проверь /video_status.',
     story_duration_limit:'⚠️ Сюжетное видео ограничено 1800 сек. Новый трек не обрабатывается и не обрезается. Используй /video с фото для длинного аудио.',
     busy:'Сборка уже выполняется, проверь /video_status.',
     expired:'Сборка истекла. Начни заново: /video',
     preview:'Приватный MP4 уже сохранён. Повторная доставка: /video_retry.',
     uploaded:'Видео уже загружено на YouTube; дубликат не создаю.',
     trimming:'✂️ Сейчас готовится обрезанный черновик. Проверь /video_status.'
   }
   await ownerMessage(owner,notes[manifest.state]||'Проверь /video_status.',
     null,fetcher).catch(()=>{})
   return {handled:true}
 }
 if(event.action==='confirm'){
   const fresh=await renderManifest(config)
   if(fresh.videoMode!=='story'){
   if(fresh.state==='ready'&&fresh.jobId===event.jobId&&
      fresh.lastUpdateId===event.itemsUpdateId&&fresh.itemCount===event.itemCount){
     const question=ownerVideoPauseQuestion(fresh.jobId,fresh.lastUpdateId,
       fresh.itemCount,fresh.totals)
     await ownerMessage(owner,question.text,question.reply_markup,fetcher).catch(()=>{})
   }else await ownerMessage(owner,'⚠️ Это старая кнопка. Нажми /video_done для свежего набора и паузы.',
     null,fetcher).catch(()=>{})
   return {handled:true}
   }
 }
 if(event.action==='pause_answer'){
   if(event.pauseSeconds===null){
     await ownerMessage(owner,'⚠️ Укажи целое число секунд 0–30. Ответь на вопрос о паузе или повтори /video_done.',
       null,fetcher).catch(()=>{})
     return {handled:true}
   }
 }
 if(event.action==='confirm'||event.action==='pause_answer'){
   const batch=await reserveRender(config,event)
   if(batch.state==='choose'){
     await ownerMessage(owner,'Сначала выбери канал для этой сборки.',ownerVideoTargetKeyboard(event.jobId),fetcher).catch(()=>{})
     return {handled:true}
   }
   if(batch.state==='plot_missing'){
     await ownerMessage(owner,'Выбор сюжета не найден. Начни /video_story.',
       null,fetcher)
     return {handled:true}
   }
   if(batch.state==='changed'){
     const fresh=await renderManifest(config)
     await ownerMessage(owner,fresh.state==='ready'
       ?'⚠️ Пока ты подтверждал, пришли дополнительные файлы. Старый набор неактуален.\n'+
         manifestText(fresh.totals,fresh.videoMode,fresh.plotId,fresh.targetAspect)
       :'⚠️ Набор изменился. Проверь /video_status.',
       fresh.state==='ready'
         ?ownerVideoConfirmationButtons(fresh.jobId,fresh.lastUpdateId,fresh.itemCount):null,fetcher).catch(()=>{})
     if(fresh.state==='ready'&&fresh.videoMode!=='story'){
       const question=ownerVideoPauseQuestion(fresh.jobId,fresh.lastUpdateId,
         fresh.itemCount,fresh.totals)
       await ownerMessage(owner,question.text,question.reply_markup,fetcher).catch(()=>{})
     }
     return {handled:true}
   }
   if(batch.state==='gap_too_long'){
     const question=ownerVideoPauseQuestion(batch.jobId,batch.lastUpdateId,
       batch.itemCount,batch.totals)
     await ownerMessage(owner,'⚠️ Пауза слишком длинная для ограничения 30 минут.\n'+
       question.text,question.reply_markup,fetcher).catch(()=>{})
     return {handled:true}
   }
   if(batch.state==='reserved'){
     // Only the owner's explicit confirmation of this precise item version
     // starts FFmpeg. Never render an unreviewed partial set.
     await ownerMessage(owner,ownerVideoRenderingMessage(batch.totals,batch.startedAt),
       null,fetcher).catch(()=>{})
     return {handled:true,background:()=>buildVideo(config,batch,owner,fetcher)}
   }
   const notes={
     missing:'Это подтверждение от другой сборки. Проверь /video_status.',
     few:'Нужно минимум 1 аудио; для обычного видео также нужна фотография.',
     story_duration_limit:'⚠️ Сюжетный MP4 может содержать максимум 1800 сек. Аудио не обрезано, публикации нет.',
     busy:'Сборка уже в работе.',
     expired:'Сборка истекла. Начни заново: /video',
     preview:'MP4 уже сохранён. Повторная отправка: /video_retry.',
     uploaded:'Видео уже загружено; дубликат не создаю.',
     stale:'Старая команда. Проверь /video_status.',
     gap_required:'Укажи секунды паузы в ответ на /video_done.'
   }
   await ownerMessage(owner,notes[batch.state]||'Проверь /video_status.',
     null,fetcher).catch(()=>{})
   return {handled:true}
 }

 if(event.action==='cut_help'){
   const draft=await dbVideo(config,async db=>(await db.query(
     'select job_id,state from app_private.telegram_owner_video_jobs where practitioner_id=$1',
     [PRACTITIONER_ID])).rows[0])
   await ownerMessage(owner,draft?.job_id===event.jobId&&
     ['preview','cancelled'].includes(draft.state)
     ?cutHelpText():'Это кнопка старого черновика. Открой актуальное видео: /video_status.',
     null,fetcher).catch(()=>{})
   return {handled:true}
 }
 if(event.action==='cut'){
   if(event.trimStartSeconds===null){
     await ownerMessage(owner,cutHelpText(),null,fetcher).catch(()=>{})
     return {handled:true}
   }
   const batch=await reserveCut(config,event)
   if(batch.state==='reserved'){
     await ownerMessage(owner,'✂️ Обрезаю оригинал с '+batch.start+
       '-й секунды. Пришлю новый приватный MP4 для проверки. '+
       'На YouTube пока ничего не загружается.',null,fetcher).catch(()=>{})
     return {handled:true,background:()=>cutVideo(config,batch,owner,fetcher)}
   }
   if(batch.state==='reset'||batch.state==='same'){
     if(batch.state==='reset'&&batch.oldPath&&
       /^telegram-slides\/[0-9a-f-]{36}-cut-[0-9a-f-]{36}\.mp4$/.test(batch.oldPath)){
       const storage=await storageClient(config).catch(()=>null)
       if(storage)await storage.remove([batch.oldPath]).catch(()=>{})
     }
     await ownerMessage(owner,batch.state==='reset'
       ?'✅ Вернул исходное видео без обрезки. Полный черновик остался в чате; /video_retry пришлёт его ещё раз.'
       :'✅ Этот вариант уже готов. Пересмотреть: /video_retry.',
       ownerVideoPreviewButtons(batch.jobId,batch.state==='same'?batch.start:0,batch.target),fetcher).catch(()=>{})
     return {handled:true}
   }
   await ownerMessage(owner,batch.state==='range'
     ?'⚠️ Выбери секунду до конца ролика (звук примерно '+batch.duration+
       ' сек). Пример: /video_cut 75.'
     :batch.state==='trimming'?'✂️ Обрезка уже идёт. Проверка: /video_status.'
     :batch.state==='stale'?'⚠️ Это старая команда. Последняя версия сохранена: /video_status.'
     :batch.state==='uploaded'||batch.state==='uncertain'||batch.state==='publishing'
       ?'Видео уже отправляется или загружено. Изменить публикацию нельзя.'
     :'Для обрезки нужен готовый приватный черновик. Проверка: /video_status.',
     null,fetcher).catch(()=>{})
   return {handled:true}
 }

 if(event.action==='retry'){
   await retrySavedPreview(config,owner,fetcher)
   return {handled:true}
 }
 if(event.action==='cancel'){
   if(!ownerVideoControlAllowed(event)){
     await ownerMessage(owner,'⚠️ Старая кнопка отмены не затрагивает текущую сборку. Для отмены текущей используй /video_cancel.',null,fetcher).catch(()=>{})
     return {handled:true}
   }
   const changed=await dbVideo(config,async db=>(await db.query(
     "update app_private.telegram_owner_video_jobs set state='cancelled',last_update_id=$3,updated_at=now() "+
     "where practitioner_id=$1 and ($2::uuid is null or job_id=$2::uuid) and last_update_id<$3 "+
     "and state in ('collecting','preview') returning job_id",
     [PRACTITIONER_ID,event.jobId||null,event.updateId])).rows[0])
   await ownerMessage(owner,changed?'✖ Сборка отменена. На YouTube ничего не отправлено.':
     'Эта сборка уже завершена, изменилась или обрабатывается; текущая сборка не отменена.',null,fetcher).catch(()=>{})
   return {handled:true}
 }
 if(event.action==='publish'){
   if(!videoTargetValid(event.target)){
      await ownerMessage(owner,'Выбери канал публикации для этого приватного MP4.',ownerVideoTargetKeyboard(event.jobId),fetcher).catch(()=>{})
      return {handled:true}
    }
    if(!oauthConfig(env)||!await ownerVideoYoutubeConnected(config,env,event.target)){
     await ownerMessage(owner,'🔐 Для '+videoTargetLabel(event.target)+' нужна отдельная авторизация Google. Подключи канал здесь: '+
       'https://holistichouse.vercel.app/api/admin/telegram-video/youtube/start?target='+event.target+' . '+
       'Черновик пока сохранён приватно и не опубликован.',null,fetcher).catch(()=>{})
     return {handled:true}
   }
   const batch=await reservePublish(config,event)
   if(batch.state==='wrong_target'){
     await ownerMessage(owner,'⚠️ Кнопка не соответствует сохранённому назначению: '+
       (videoTargetValid(batch.target)?videoTargetLabel(batch.target):'не выбрано')+'. Используй актуальный preview.',null,fetcher).catch(()=>{})
     return {handled:true}
   }
   if(batch.state==='story_attribution_missing'||batch.state==='story_description_too_long'){
     await ownerMessage(owner,batch.state==='story_description_too_long'
       ?'⚠️ Описание и обязательные титры CC BY слишком длинные. Сократи текст через /video_description.'
       :'⚠️ Авторство исходных MP4 не подтверждено. Публикация остановлена; черновик сохранён.',
       null,fetcher)
     return {handled:true}
   }
   if(batch.state==='reserved'){
     await ownerMessage(owner,'⏫ Подтверждение принято. Загружаю только на '+
       videoTargetLabel(event.target)+' с доступом «По ссылке».',null,fetcher).catch(()=>{})
     return {handled:true,background:()=>publishVideo(config,batch,owner,fetcher)}
   }
   if(batch.state==='uncertain'&&batch.videoId)
     return {handled:true,background:()=>verifyUncertain(config,batch.videoId,batch.target,owner,fetcher)}
   await ownerMessage(owner,batch.state==='uploaded'
     ?'Видео уже загружено: https://www.youtube.com/watch?v='+batch.videoId
     :batch.state==='uncertain'?'⚠️ Исход предыдущей загрузки неизвестен. '+
       'Проверь https://studio.youtube.com/ , повторная загрузка заблокирована.'
     :batch.state==='changed'?'⚠️ Эта кнопка относится к предыдущей версии видео. '+
       'Открой актуальный обрезанный черновик через /video_retry и подтверждай только его.'
     :'Нет готового черновика для публикации.',null,fetcher).catch(()=>{})
   return {handled:true}
 }
 return {handled:false}
}
