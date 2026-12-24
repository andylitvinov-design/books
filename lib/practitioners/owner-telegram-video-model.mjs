// Owner-only Telegram photo+voice slideshow. Never route client media to this handler.
import {parseTrackPauseSeconds,MAX_TRACK_PAUSE_SECONDS}
  from './owner-telegram-track-pause.mjs'
export const VIDEO_IMAGE_LIMIT=15
export const VIDEO_AUDIO_LIMIT=15
export const VIDEO_MAX_INPUT_BYTES=90_000_000
export const VIDEO_MAX_SECONDS=1800
export const VIDEO_SESSION_MINUTES=30
// An integer second offset, never a YouTube publish authorization by itself.
export function parseVideoCutSeconds(raw){
 const value=String(raw||'').trim()
 let seconds=null
 if(/^(0|[1-9][0-9]{0,3})$/.test(value))seconds=Number(value)
 else if(/^\d{1,2}:[0-5]\d$/.test(value)){
   const [m,s]=value.split(':').map(Number);seconds=m*60+s
 }else if(/^\d{1,2}:[0-5]\d:[0-5]\d$/.test(value)){
   const [h,m,s]=value.split(':').map(Number);seconds=h*3600+m*60+s
 }
 return Number.isSafeInteger(seconds)&&seconds>=0&&seconds<VIDEO_MAX_SECONDS?seconds:null
}
export const VIDEO_RU_CHANNEL_ID='UCjWq6NHZTQkUr3bC3WbXXcw'
export const VIDEO_EN_CHANNEL_HANDLE='@aatapro'
export const videoTargetValid=target=>target==='ru'||target==='en'
export const videoTargetLabel=target=>target==='en'?'🇬🇧 English YouTube':'🇷🇺 Русский YouTube'
const FILE_ID=/^[A-Za-z0-9_-]{5,512}$/
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const MIME={
  'image/jpeg':'jpg','image/png':'png','image/webp':'webp',
  'audio/ogg':'ogg','audio/opus':'ogg','audio/mpeg':'mp3',
  'audio/mp4':'m4a','audio/x-m4a':'m4a','audio/wav':'wav','audio/x-wav':'wav'
}
const IMAGE_EXT={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'}
const AUDIO_EXT={ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav'}
function privateEvent(update,now){
 const message=update?.callback_query?.message||update?.message
 const from=update?.callback_query?.from||message?.from
 const chat=message?.chat
 if(!Number.isSafeInteger(update?.update_id)||update.update_id<0||
    !Number.isSafeInteger(chat?.id)||chat.id<=0||chat.type!=='private'||
    !Number.isSafeInteger(from?.id)||from.id!==chat.id||from.is_bot===true)return null
 if(!update.callback_query&&(!Number.isSafeInteger(message?.date)||
    Math.abs(now-message.date*1000)>600000))return null
 return {updateId:update.update_id,chatId:String(chat.id),userId:String(from.id),
   callbackId:update.callback_query?.id||null,message}
}
function media(message){
 let file,kind,mime
 if(Array.isArray(message.photo)&&message.photo.length){
   file=[...message.photo].filter(f=>Number.isSafeInteger(f?.file_size)&&f.file_size>=128&&f.file_size<=5_000_000)
     .sort((a,b)=>b.file_size-a.file_size)[0]
   kind='photo';mime='image/jpeg'
 }else if(message.voice||message.audio){
   file=message.voice||message.audio
   kind='audio';mime=message.voice?'audio/ogg':String(file.mime_type||'').toLowerCase()
 }else if(message.document){
   file=message.document
   const filename=String(file.file_name||'').split('.').at(-1).toLowerCase()
   const explicit=String(file.mime_type||'').toLowerCase()
   mime=explicit==='application/octet-stream'?(IMAGE_EXT[filename]||AUDIO_EXT[filename]):explicit
   kind=mime?.startsWith('image/')?'photo':'audio'
 }else return null
 const ext=MIME[mime]
 if(!ext||(kind==='photo'&&!mime.startsWith('image/'))||
   (kind==='audio'&&!mime.startsWith('audio/')))return {action:'reject',reason:'format'}
 if(!file||!Number.isSafeInteger(file.file_size)||file.file_size<128||
   file.file_size>(kind==='photo'?5_000_000:15_000_000)||
   !Number.isSafeInteger(message.message_id)||message.message_id<=0)
   return {action:'reject',reason:'size'}
 if(!FILE_ID.test(file.file_id||'')||!FILE_ID.test(file.file_unique_id||''))return {action:'reject',reason:'format'}
 const duration=kind==='audio'?Number(file.duration):0
 if(kind==='audio'&&(!Number.isInteger(duration)||duration<1||duration>VIDEO_MAX_SECONDS))
   return {action:'reject',reason:'duration'}
 return {action:'media',part:{kind,fileId:file.file_id,uniqueId:file.file_unique_id,
   mime:mime==='audio/opus'?'audio/ogg':mime==='audio/x-m4a'?'audio/mp4':
     mime==='audio/x-wav'?'audio/wav':mime,
   ext,bytes:file.file_size,duration,updateId:0,messageId:message.message_id}}
}
export function parseOwnerVideoUpdate(update,{now=Date.now(),botUsername}={}){
 const base=privateEvent(update,now)
 if(!base||!botUsername||!/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(botUsername))return null
 if(base.callbackId){
   const q=update.callback_query
   if(typeof q.id!=='string'||q.id.length>128||q.message?.from?.is_bot!==true||
     String(q.message.from.username||'').toLowerCase()!==botUsername.toLowerCase())return null
   if(typeof q.data==='string'&&/^hh-story:[a-f0-9]{12}:[0-9a-z]{1,4}:[0-4]:[0-3]$/.test(q.data))
     return {...base,action:'story_choice',storyCallback:q.data}
   const boundControl=String(q.data||'').match(/^hh-video:(done|cancel):([0-9a-f-]{36})$/)
   if(boundControl&&UUID.test(boundControl[2]))
     return {...base,action:boundControl[1],jobId:boundControl[2]}
   const action=({'hh-video:start':'start','hh-video:done':'done',
     'hh-video:cancel':'cancel','hh-video:retry':'retry','hh-video:status':'status'})[q.data]
   if(action)return {...base,action}
   const aspect=String(q.data||'').match(/^hh-video:aspect:([vh]):([0-9a-f-]{36})$/)
   if(aspect&&UUID.test(aspect[2]))
     return {...base,action:'story_aspect',aspect:aspect[1]==='v'?'portrait':'landscape',jobId:aspect[2]}
   const choice=String(q.data||'').match(/^hh-video:target:(ru|en)(?::([0-9a-f-]{36}))?$/)
    if(choice&&(!choice[2]||UUID.test(choice[2])))
      return {...base,action:'choose',target:choice[1],jobId:choice[2]||null}
    const typed=String(q.data||'').match(/^hh-video:publish:(ru|en):([0-9a-f-]{36})(?::([0-9a-z]{1,3}))?$/)
    if(typed&&UUID.test(typed[2])){
      const trimStartSeconds=typed[3]?Number.parseInt(typed[3],36):0
      return trimStartSeconds<VIDEO_MAX_SECONDS
        ?{...base,action:'publish',target:typed[1],jobId:typed[2],trimStartSeconds}:null
    }
    const visibilityMenu=String(q.data||'').match(/^hh-video:vis:([0-9a-f-]{36})$/)
   if(visibilityMenu&&UUID.test(visibilityMenu[1]))
     return {...base,action:'visibility_menu',jobId:visibilityMenu[1]}
   const visChoice=String(q.data||'').match(/^hh-video:v:([0-9a-f-]{36}):([pu])$/)
   if(visChoice&&UUID.test(visChoice[1]))
     return {...base,action:'visibility_choice',jobId:visChoice[1],
       target:visChoice[2]==='p'?'public':'unlisted'}
   const visApply=String(q.data||'').match(/^hh-video:vc:([0-9a-f-]{36}):([pu])$/)
   if(visApply&&UUID.test(visApply[1]))
     return {...base,action:'visibility_apply',jobId:visApply[1],
       target:visApply[2]==='p'?'public':'unlisted'}
   // A metadata callback is bound to a precise current owner job and
   // one-time 56-bit edit nonce; never carries arbitrary text or video IDs.
   const edit=String(q.data||'').match(/^hh-video:m([ax]):([0-9a-f-]{36}):([0-9a-f]{14})$/)
   if(edit&&UUID.test(edit[2]))return {...base,
     action:edit[1]==='a'?'metadata_apply':'metadata_cancel',
     jobId:edit[2],metadataNonce:edit[3]}
   const metaMenu=String(q.data||'').match(/^hh-video:m([etd]):([0-9a-f-]{36})$/)
   if(metaMenu&&UUID.test(metaMenu[2]))return {...base,
     action:metaMenu[1]==='e'?'metadata_menu':'metadata_help',
     jobId:metaMenu[2],metadataField:metaMenu[1]==='t'?'title':'description'}
   const confirmed=String(q.data||'').match(/^hh-video:c:([0-9a-f-]{36}):([0-9a-z]{1,11}):([0-9a-z]{1,2})$/)
   if(confirmed&&UUID.test(confirmed[1])){
     const itemsUpdateId=Number.parseInt(confirmed[2],36)
     const itemCount=Number.parseInt(confirmed[3],36)
     if(Number.isSafeInteger(itemsUpdateId)&&itemsUpdateId>=0&&
       Number.isSafeInteger(itemCount)&&itemCount>=1&&
       itemCount<=VIDEO_IMAGE_LIMIT+VIDEO_AUDIO_LIMIT)
       return {...base,action:'confirm',jobId:confirmed[1],itemsUpdateId,itemCount}
   }
   const cut=String(q.data||'').match(/^hh-video:cut:([0-9a-f-]{36})$/)
   if(cut&&UUID.test(cut[1]))return {...base,action:'cut_help',jobId:cut[1]}
   const id=String(q.data||'').match(/^hh-video:publish:([0-9a-f-]{36})(?::([0-9a-z]{1,3}))?$/)
   if(!id||!UUID.test(id[1]))return null
   const trimStartSeconds=id[2]?Number.parseInt(id[2],36):0
   return trimStartSeconds<VIDEO_MAX_SECONDS?
     {...base,action:'publish',target:'ru',jobId:id[1],trimStartSeconds}:null
 }
 const text=String(base.message.text||'').trim()
 // Telegram ForceReply to an exact bot-authored prompt accepts plain text.
 // A reply to an old job cannot change the next video (checked again in DB).
 const reply=base.message.reply_to_message
 const sameOwnerBot=reply?.from?.is_bot===true&&
   String(reply.from.username||'').toLowerCase()===botUsername.toLowerCase()&&
   reply.chat?.type==='private'&&reply.chat?.id===base.message.chat.id
 const pauseMarker=sameOwnerBot
   ?String(reply.text||'').match(/\[hh-video:gap:([0-9a-f-]{36}):([0-9a-z]{1,11}):([0-9a-z]{1,2})\]$/)
   :null
 if(pauseMarker&&UUID.test(pauseMarker[1])){
   const itemsUpdateId=Number.parseInt(pauseMarker[2],36)
   const itemCount=Number.parseInt(pauseMarker[3],36)
   if(!Number.isSafeInteger(itemsUpdateId)||itemsUpdateId<0||
     !Number.isSafeInteger(itemCount)||itemCount<1||
     itemCount>VIDEO_IMAGE_LIMIT+VIDEO_AUDIO_LIMIT)return null
   return {...base,action:'pause_answer',jobId:pauseMarker[1],
     itemsUpdateId,itemCount,pauseSeconds:parseTrackPauseSeconds(text)}
 }
 const replyMarker=sameOwnerBot
   ?String(reply.text||'').match(/\[hh-video:(title|description):([0-9a-f-]{36})\]$/)
   :null
 if(replyMarker&&UUID.test(replyMarker[2])&&text&&!text.startsWith('/'))
   return {...base,action:'metadata_set',metadataField:replyMarker[1],
     metadataValue:text,jobId:replyMarker[2]}
 const format=text.match(/^\/video_format(?:@([A-Za-z0-9_]+))?\s+(vertical|horizontal|portrait|landscape|9:16|16:9)$/i)
 if(format){
   if(format[1]&&format[1].toLowerCase()!==botUsername.toLowerCase())return null
   return {...base,action:'story_aspect',aspect:
     ['vertical','portrait','9:16'].includes(format[2].toLowerCase())?'portrait':'landscape'}
 }
 const storyCommand=text.match(/^\/video_story(?:@([A-Za-z0-9_]+))?$/i)
 if(storyCommand&&(!storyCommand[1]||storyCommand[1].toLowerCase()===botUsername.toLowerCase()))
   return {...base,action:'story_start'}
 const deepStart=text.match(/^\/start(?:@([A-Za-z0-9_]+))?\s+(video|video_story)$/i)
 if(deepStart&&(!deepStart[1]||deepStart[1].toLowerCase()===botUsername.toLowerCase()))
   return {...base,action:deepStart[2].toLowerCase()==='video_story'?'story_start':'start'}
 const trim=text.match(/^\/video_cut(?:@([A-Za-z0-9_]+))?(?:\s+(\S+))?$/i)
 if(trim){
   if(trim[1]&&trim[1].toLowerCase()!==botUsername.toLowerCase())return null
   return {...base,action:'cut',trimStartSeconds:parseVideoCutSeconds(trim[2])}
 }
 const editText=text.match(/^\/video_(title|description)(?:@([A-Za-z0-9_]+))?(?:\s+([\s\S]*))?$/i)
 if(editText){
   if(editText[2]&&editText[2].toLowerCase()!==botUsername.toLowerCase())return null
   return {...base,action:editText[3]?'metadata_set':'metadata_help',
     metadataField:editText[1].toLowerCase(),metadataValue:editText[3]||null}
 }
 const match=text.match(/^\/(video|video_ru|video_en|video_done|video_retry|video_cancel|video_status|video_queue|video_visibility|video_edit)(?:@([A-Za-z0-9_]+))?$/i)
 if(match){
   if(match[2]&&match[2].toLowerCase()!==botUsername.toLowerCase())return null
   const key=match[1].toLowerCase()
    return {...base,action:({'video':'start','video_ru':'start','video_en':'start','video_done':'done','video_retry':'retry','video_cancel':'cancel','video_status':'status','video_queue':'queue','video_visibility':'visibility_menu','video_edit':'metadata_menu'})[key],target:key==='video_ru'?'ru':key==='video_en'?'en':null}
 }
 const found=media(base.message)
 if(!found)return null
 if(found.part)found.part.updateId=base.updateId
 return {...base,...found}
}
export function safeVideoParts(items){
 if(!Array.isArray(items)||items.length>VIDEO_IMAGE_LIMIT+VIDEO_AUDIO_LIMIT)return null
 const seen=new Set();let images=0,audios=0,bytes=0,seconds=0
 for(const p of items){
   if(!p||!['photo','audio'].includes(p.kind)||!FILE_ID.test(p.fileId||'')||
     !FILE_ID.test(p.uniqueId||'')||seen.has(p.updateId)||
     !Number.isSafeInteger(p.updateId)||p.updateId<0||
     !Number.isSafeInteger(p.bytes)||p.bytes<128||
     p.bytes>(p.kind==='photo'?5_000_000:15_000_000)||
     !MIME[p.mime]||!['jpg','png','webp','ogg','mp3','m4a','wav'].includes(p.ext)||
     !Number.isInteger(p.duration)||p.duration<0||p.duration>VIDEO_MAX_SECONDS)return null
   if(p.kind==='photo'&&!p.mime.startsWith('image/'))return null
   if(p.kind==='audio'&&(!p.mime.startsWith('audio/')||p.duration===0))return null
   seen.add(p.updateId);bytes+=p.bytes;seconds+=p.duration
   if(p.kind==='photo')images++;else audios++
 }
 return images<=VIDEO_IMAGE_LIMIT&&audios<=VIDEO_AUDIO_LIMIT&&
   bytes<=VIDEO_MAX_INPUT_BYTES&&seconds<=VIDEO_MAX_SECONDS
   ?{images,audios,bytes,seconds}:null
}
// The 15+15 item limit is separate from bounded source bytes and total soundtrack time.
export function ownerVideoLimitReason(items,part){
 const sums=safeVideoParts(items)
 if(!sums||!part)return 'invalid'
 if(part.kind==='photo'&&sums.images>=VIDEO_IMAGE_LIMIT)return 'photos'
 if(part.kind==='audio'&&sums.audios>=VIDEO_AUDIO_LIMIT)return 'audios'
 if(sums.bytes+part.bytes>VIDEO_MAX_INPUT_BYTES)return 'bytes'
 if(sums.seconds+part.duration>VIDEO_MAX_SECONDS)return 'seconds'
 return 'invalid'
}
// A high-water update ID alone cannot detect late, lower-ID Telegram updates.
// Include the accepted *item count* so every newly accepted source invalidates
// a previously displayed manifest, regardless of provider delivery order.
export function ownerVideoJobCallback(action,jobId=null){
 if(!['done','cancel'].includes(action))throw Error('INVALID_VIDEO_CONTROL')
 return 'hh-video:'+action+(UUID.test(jobId||'')?':'+jobId:'')
}
export function ownerVideoControlAllowed(event){
 return Boolean(event&&!event.callbackId||event?.callbackId&&UUID.test(event.jobId||''))
}
export function ownerVideoConfirmationButtons(jobId,lastUpdateId,itemCount){
 if(!UUID.test(jobId)||!Number.isSafeInteger(lastUpdateId)||lastUpdateId<0||
   !Number.isInteger(itemCount)||itemCount<1||
   itemCount>VIDEO_IMAGE_LIMIT+VIDEO_AUDIO_LIMIT)
   throw Error('INVALID_VIDEO_JOB')
 const action='hh-video:c:'+jobId+':'+lastUpdateId.toString(36)+
   ':'+itemCount.toString(36)
 if(action.length>64)throw Error('VIDEO_CALLBACK_OVERFLOW')
 return {inline_keyboard:[
   [{text:'✅ Собрать весь проверенный набор',callback_data:action}],
   [{text:'➕ Ещё загружаю файлы · проверить позже',callback_data:'hh-video:status'}],
   [{text:'✖ Отменить',callback_data:ownerVideoJobCallback('cancel',jobId)}]
 ]}
}
export function ownerVideoPauseQuestion(jobId,lastUpdateId,itemCount,totals){
 ownerVideoConfirmationButtons(jobId,lastUpdateId,itemCount)
 if(!totals||!Number.isInteger(totals.audios)||totals.audios<1||
    !Number.isInteger(totals.seconds)||totals.seconds<1)
   throw Error('INVALID_VIDEO_GAP_PROMPT')
 const maxGap=totals.audios>1
   ?Math.min(MAX_TRACK_PAUSE_SECONDS,
     Math.floor((VIDEO_MAX_SECONDS-totals.seconds)/(totals.audios-1)))
   :MAX_TRACK_PAUSE_SECONDS
 return {
   text:'⏱ Сколько секунд паузы между аудиозаписями?\n'+
     '📷 '+totals.images+' фото · 🎙 '+totals.audios+
     ' аудио · '+totals.seconds+' сек исходного звука.\n'+
     'Ответь одним целым числом 0–'+Math.max(0,maxGap)+
     '. 0 — без пауз; 3 — три секунды.\n'+
     '[hh-video:gap:'+jobId+':'+lastUpdateId.toString(36)+':'+itemCount.toString(36)+']',
   reply_markup:{force_reply:true,input_field_placeholder:'0–30 секунд'}
 }
}
// Visible owner-only receipt for a successfully reserved video render.
// Use a fixed timezone: Vercel runs in UTC, while the owner's Dot chat is in Toronto.
export function ownerVideoRenderingMessage(totals,startedAt){
 const date=startedAt?new Date(startedAt):null
 const time=date&&Number.isFinite(date.getTime())
   ?new Intl.DateTimeFormat('ru-RU',{timeZone:'America/Toronto',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date)
   :null
 return '⏳ Сборка видео началась'+(time?' в '+time+' (Торонто)':'')+'.\n'+
   '📷 '+totals.images+' фото · 🎙 '+totals.audios+' аудио · 🎧 '+(totals.totalSeconds||totals.seconds)+' сек звука'+
   (totals.pauseSeconds?'; пауза '+totals.pauseSeconds+' сек между треками':'')+'.\n'+
   'Готовый приватный MP4 пришлю сюда. На YouTube ничего не загружаю.\n'+
   'Проверить статус: /video_status'
}

export function ownerVideoTargetKeyboard(jobId=null){
 const suffix=jobId&&UUID.test(jobId)?':'+jobId:''
 return {inline_keyboard:[
   [{text:'🇷🇺 Русский YouTube',callback_data:'hh-video:target:ru'+suffix}],
   [{text:'🇬🇧 English YouTube',callback_data:'hh-video:target:en'+suffix}],
   [{text:'✖ Отмена',callback_data:ownerVideoJobCallback('cancel',jobId)}]
 ]}
}
export function ownerVideoStartMessage(target=null,jobId=null){
 const selected=videoTargetValid(target)
 const intro=selected
   ?'🎬 Назначение: '+videoTargetLabel(target)+'\n\n'+
     '1. Отправь фотографии и аудио в нужном порядке — можно чередовать.\n'+
     '2. Нажми «Собрать видео» (/video_done), затем ответь, сколько секунд паузы между аудио: бот пришлёт приватный MP4 для проверки.\n'+
     '3. Проверь ролик и отдельно подтверди публикацию «По ссылке» (Unlisted) в выбранный канал.\n'+
     '4. После проверки YouTube бот пришлёт ссылку сюда.\n\n'
   :'🎬 Фото + аудио → YouTube\n\n'+
     'Сначала выбери канал: Русский или English YouTube.\n'+
     'Принимаю 1–15 фотографий и 1–15 аудиофайлов; затем нажми «Собрать видео» (/video_done) и укажи паузу в секундах — сначала пришлю приватный MP4 для проверки.\n\n'
 const tail='Перед публикацией можно обрезать начало и изменить название/описание.\n'+
   'До 90 МБ исходников и 30 минут звука на весь ролик. Сборка действует 30 минут.\n'+
   'Не отправляй личные записи клиентов.'
 return {text:intro+tail,reply_markup:selected?{inline_keyboard:[
   [{text:'🎬 Собрать видео',callback_data:ownerVideoJobCallback('done',jobId)},
    {text:'✖ Отмена',callback_data:ownerVideoJobCallback('cancel',jobId)}],
   [{text:'📷🎙 Проверить набор',callback_data:'hh-video:status'}]
 ]}:{inline_keyboard:[
   ...ownerVideoTargetKeyboard(jobId).inline_keyboard,
   [{text:'📷🎙 Проверить набор',callback_data:'hh-video:status'}]
 ]}}
}
export function ownerVideoPreviewButtons(id,trimStartSeconds=0,target='ru'){
 if(!UUID.test(id)||!Number.isInteger(trimStartSeconds)||
   trimStartSeconds<0||trimStartSeconds>=VIDEO_MAX_SECONDS||!videoTargetValid(target))
   throw Error('INVALID_VIDEO_JOB')
 const publish='hh-video:publish:'+(target==='ru'&&!trimStartSeconds?'':target+':')+id+
   (trimStartSeconds?':'+trimStartSeconds.toString(36):'')
 if(publish.length>64)throw Error('VIDEO_CALLBACK_OVERFLOW')
 return {inline_keyboard:[
   [{text:'✂️ Обрезать начало',callback_data:'hh-video:cut:'+id}],
   [{text:trimStartSeconds?'✅ На YouTube · обрезанный ролик':'▶️ Опубликовать: '+videoTargetLabel(target)+' · по ссылке',
     callback_data:publish}],
   [{text:'✏️ Название и описание ролика',callback_data:'hh-video:me:'+id}],
   [{text:'📁 Видео мастеров → мой YouTube',
     url:'https://holistichouse.vercel.app/admin/youtube-upload'}],
   [{text:'✖ Не публиковать',callback_data:ownerVideoJobCallback('cancel',id)}]
 ]}
}


// Only the owner of the exact latest, previously uploaded Dot video receives
// this menu. A button alone is never permission to make it Public.
export function ownerVideoVisibilityMenuButtons(jobId,current='unlisted'){
 if(!UUID.test(jobId)||!['public','unlisted'].includes(current))
   throw Error('INVALID_VIDEO_JOB')
 const target=current==='public'?'unlisted':'public'
 const choice='hh-video:v:'+jobId+':'+(target==='public'?'p':'u')
 if(choice.length>64)throw Error('VIDEO_CALLBACK_OVERFLOW')
 return {inline_keyboard:[
   [{text:target==='public'?'🌐 Для всех (Public) · открыть видео':
     '🔗 Вернуть доступ по ссылке (Unlisted)',callback_data:choice}],
   [{text:'🔄 Проверить статус без изменения',callback_data:'hh-video:status'}]
 ]}
}
export function ownerVideoVisibilityConfirmButtons(jobId,target){
 if(!UUID.test(jobId)||!['public','unlisted'].includes(target))
   throw Error('INVALID_VIDEO_JOB')
 const confirmation='hh-video:vc:'+jobId+':'+(target==='public'?'p':'u')
 if(confirmation.length>64)throw Error('VIDEO_CALLBACK_OVERFLOW')
 return {inline_keyboard:[
   [{text:target==='public'?'✅ Подтверждаю · ОТКРЫТЬ ДЛЯ ВСЕХ':
     '✅ Подтверждаю · ТОЛЬКО ПО ССЫЛКЕ',callback_data:confirmation}],
   [{text:'✖ Не менять доступ',callback_data:'hh-video:status'}]
 ]}
}
