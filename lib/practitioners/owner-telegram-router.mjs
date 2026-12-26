import {OWNER_GITHUB_CALLBACK,OWNER_GITHUB_PROMPT,publicOwnerGithubSummary} from './owner-telegram-github-intent.mjs';
// Private owner Telegram intake: decide the destination AFTER capture.
// Pure module: no database, model, webhook, or Telegram API credentials.
export const ROUTER_TTL_HOURS = 24;
export const OWNER_TASK_PROMPT='🤖 Задача Dots · Ответьте на это сообщение текстом, без личных данных. Затем выберите «Dots — в очередь». До выбора ничего не запускается.';
const OWNER = 'andytherapist';
const BOT = 'andydotbot';
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const CHOICE = new RegExp('^hh-route:([cad]):('+UUID+')$','i');
const TOKEN = /(?:\b\d{6,16}:[A-Za-z0-9_-]{25,}\b|\bsk-(?:or-v1-)?[A-Za-z0-9_-]{20,}\b|\bAIza[A-Za-z0-9_-]{25,}\b|\bnvapi-[A-Za-z0-9._-]{15,}\b)/i;
const PRIVATE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|\+?\d[\d() -]{9,}\d/i;
const SAFE_ID = /^[A-Za-z0-9_-]{20,512}$/;

export function parseOwnerRouterUpdate(update,now=Date.now()){
 if(!Number.isSafeInteger(update?.update_id)||update.update_id<0)return null;
 const q=update.callback_query;
 const m=q?.message||update.message;
 const from=q?.from||m?.from;
 const chat=m?.chat;
 if(chat?.type!=='private'||!Number.isSafeInteger(chat.id)||chat.id<=0||
  !Number.isSafeInteger(from?.id)||from.id!==chat.id||from.is_bot===true||
  String(from.username||'').toLowerCase()!==OWNER)return null;
 const common={updateId:update.update_id,chatId:String(chat.id),userId:String(from.id)};
 if(q){
  if(typeof q.id!=='string'||q.id.length>128||
    !((m?.from?.is_bot===true&&String(m.from.username||'').toLowerCase()===BOT)||
      (m?.date===0&&m?.from==null&&Number.isSafeInteger(m?.message_id))))return null;
  const publish=OWNER_GITHUB_CALLBACK.exec(String(q.data||''));
  if(publish)return {...common,action:'github_confirm',draftId:publish[1].toLowerCase(),callbackId:q.id};
  const chosen=CHOICE.exec(String(q.data||''));
  if(!chosen)return null;
  return {...common,action:'route',target:({c:'council',a:'commander',d:'dots'})[chosen[1].toLowerCase()],
   draftId:chosen[2].toLowerCase(),callbackId:q.id};
 }
 if(!Number.isSafeInteger(m?.date)||Math.abs(now-m.date*1000)>600000||
    !Number.isSafeInteger(m?.message_id)||m.message_id<=0)return null;
 // A ForceReply intended for /all, /audio, media or a customer must retain its
 // original handler. We never hijack existing owner bot conversations.
 const parent=m.reply_to_message;
 const taskReply=parent?.from?.is_bot===true&&String(parent.from.username||'').toLowerCase()===BOT&&
   parent.text===OWNER_TASK_PROMPT&&Number.isSafeInteger(parent.message_id)&&parent.message_id>0&&
   parent.message_id<m.message_id&&Number.isSafeInteger(parent.date)&&parent.date<=m.date&&m.date-parent.date<=600;
 const githubReply=parent?.from?.is_bot===true&&String(parent.from.username||'').toLowerCase()===BOT&&
   parent.text===OWNER_GITHUB_PROMPT&&Number.isSafeInteger(parent.message_id)&&parent.message_id>0&&
   parent.message_id<m.message_id&&Number.isSafeInteger(parent.date)&&parent.date<=m.date&&m.date-parent.date<=600;
 if(parent?.from?.is_bot===true&&!taskReply&&!githubReply)return null;
 const text=typeof m.text==='string'?m.text.trim():'';
 const explicitGithub=text.match(/^\/github(?:@Andydotbot)?\s+([\s\S]+)$/i);
 if(githubReply||explicitGithub){
  const summary=publicOwnerGithubSummary(explicitGithub?explicitGithub[1]:text);
  return {...common,...(summary?{action:'github_preview',kind:'text',payload:{purpose:'github_public_summary_v1',summary},sourceMessageId:m.message_id}:{action:'github_invalid'})};
 }
 if(/^\/github(?:@Andydotbot)?$/i.test(text))return {...common,action:'github_prompt'};
 if(text){
  if(/^\/dots_status(?:@Andydotbot)?$/i.test(text))return {...common,action:'dots_status'};
  if(/^\/task(?:@Andydotbot)?$/i.test(text))return {...common,action:'task_prompt'};
  if(/^\/(?:compose|prompt|question)(?:@Andydotbot)?$/i.test(text))
    return {...common,action:'help'};
  const explicit=text.match(/^\/(?:compose|prompt|task|question)(?:@Andydotbot)?\s+([\s\S]+)$/i);
  if(text.startsWith('/')&&!explicit)return null;
  const raw=explicit?explicit[1].trim():text;
  if(raw.length>2000)return {...common,action:'too_long'};
  if(raw.length<6)return {...common,action:'too_short'};
  if(TOKEN.test(raw)||PRIVATE.test(raw))return {...common,action:'sensitive'};
  const durableTask=taskReply||/^\/task(?:@Andydotbot)?\s/i.test(text);
  return {...common,action:'intake',kind:'text',payload:{text:raw},sourceMessageId:m.message_id,
   ...(durableTask?{durableTask:true}:{})};
 }
 if(taskReply)return null;
 const v=m.voice;
 if(!v)return null;
 if(!SAFE_ID.test(String(v.file_id||''))||
    !Number.isSafeInteger(v.file_size)||v.file_size<100||v.file_size>2000000||
    !Number.isSafeInteger(v.duration)||v.duration<1||v.duration>60)
   return null; // Unsupported or long audio keeps its existing private Materials handler.
 return {...common,action:'intake',kind:'voice',payload:{
  note:{fileId:v.file_id,bytes:v.file_size,seconds:v.duration,mime:'audio/ogg',locale:'ru'}
 },sourceMessageId:m.message_id};
}

// Explicit Dots actions only; generic chats, Council and voice remain
// untouched when the independent Dots queue runs without the AI Council.
export const ownerDotsOnlyEvent=e=>e?.action==='dots_status'||e?.action==='task_prompt'||
 (e?.action==='intake'&&e.kind==='text'&&e.durableTask===true)||
 (e?.action==='route'&&e.target==='dots');
export function ownerRouterButtons(draftId,{dotsReady=false,dotsOnly=false}={}){
 if(!new RegExp('^'+UUID+'$','i').test(String(draftId||'')))throw Error('INVALID_OWNER_ROUTER_DRAFT_ID');
 const rows=dotsOnly?[]:[[{text:'🧠 Совет ИИ',callback_data:'hh-route:c:'+draftId},
              {text:'🛠 Agent Commander',callback_data:'hh-route:a:'+draftId}]];
 if(dotsReady===true)rows.push([{text:'🤖 Dots — в очередь',callback_data:'hh-route:d:'+draftId}]);
 return {inline_keyboard:rows};
}
export function ownerRouterReceipt(kind,draftId,{dotsReady=false,dotsOnly=false}={}){
 return {text:kind==='voice'
  ?'Спасибо, голосовое сообщение принято. Кому отправить?\n\n🎙 Для Совета и Commander запись будет расшифрована через Google Gemini Free Tier. Google может использовать её по своей политике.'+(dotsReady===true?' Dots сохранит запись без расшифровки и не отправит письмо.':'')+' Не передавайте конфиденциальные сведения.'
  :dotsOnly?(dotsReady?'Сообщение принято. Подтвердите отправку в очередь Dots.':'Очередь Dots пока недоступна.'):'Спасибо, сообщение принято. Кому отправить?',
  reply_markup:ownerRouterButtons(draftId,{dotsReady,dotsOnly})};
}
export function ownerRouterTask(text){
 if(typeof text!=='string')return null;
 const value=text.trim();
 if(value.length<6||value.length>2000||TOKEN.test(value)||PRIVATE.test(value))return null;
 const first=(value.split(/\n|[.!?]\s/)[0]||'').replace(/\s+/g,' ').trim();
 const title=(first.length>=6?first:'Задача из Telegram: '+first).slice(0,140);
 const description=value.length>=10?value:'Задача из Telegram: '+value;
 // No implicit code execution. Only a manually assigned worker may implement.
 const code=/\b(fix|implement|refactor|deploy|bug|api|ci|pr)\b|(?:исправ|доработ|реализ|внедр|запрограмм|напиши код|обнови сайт|добавь функц|смерж)/iu.test(value);
 return {title,description,kind:code?'code_change':'product_spec',projectId:null,
  sourceRef:null,priority:65,autoAllowed:false};
}
