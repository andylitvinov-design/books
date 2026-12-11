// Exact replay of a reviewed first-party form, NOT a live speech transcript,
// provider receipt, clinical result or a verified course completion.
import {SAFE_PLACE_ID,SAFE_PLACE_RELEASE,safePlaceScenario,safePlaceFieldValue} from './dreams-safe-place.mjs'
export const SAFE_PLACE_REVIEW_VERSION='hh-coach-thematic-transcript-review-v2'
const locales=['ru','en','es']
export const safePlaceReviewCopy={
 ru:{intro:'Безопасное место · самостоятельная практика, не голосовой диалог.',new:'Новая сессия',yes:'Да',no:'Нет, только возвращение',orientation:'Я вернулся(ась) вниманием в настоящее',finish:'Да, готов(а) завершить',confirm:'Подтвердить ответ',skip:'Пропустить',skipped:'Пропущено',stop:'Остановить имагинацию',thanks:'Спасибо за практику!'},
 en:{intro:'Safe Place · self-guided practice, not a live conversation.',new:'New session',yes:'Yes',no:'No, return to the present',orientation:'My attention is back in the present',finish:'Yes, I am ready to finish',confirm:'Confirm answer',skip:'Skip',skipped:'Skipped',stop:'Stop imagery',thanks:'Thank you for the practice!'},
 es:{intro:'El lugar seguro · práctica autónoma, sin conversación en vivo.',new:'Sesión nueva',yes:'Sí',no:'No, volver al presente',orientation:'Mi atención ha vuelto al presente',finish:'Sí, deseo terminar',confirm:'Confirmar respuesta',skip:'Omitir',skipped:'Omitido',stop:'Detener la imaginación',thanks:'¡Gracias por la práctica!'}
}
const choices=(id,t)=>({continuity:[t.new],practice_consent:[t.yes,t.no],orientation:[t.orientation],ready_to_finish:[t.finish]})[id]
const imagery=new Set(['image','explore','boundaries','body','rest','anchor'])
const assistant=content=>({role:'assistant',content,mode:'offline'})
const user=content=>({role:'user',content})
const matches=(row,role,content)=>row?.role===role&&row.content===content&&(role==='assistant'?row.mode==='offline'&&row.interrupted!==true:row.interim!==true&&row.unanswered!==true)
const invalid=()=>{throw Error('MY_COACH_PROTOCOL_INVALID')}
const ordered=s=>s.stages.flatMap(st=>s.fields.filter(f=>(f.id==='practice_consent'?'request':f.stage)===st.id).sort((a,b)=>(a.id==='practice_consent'?1:0)-(b.id==='practice_consent'?1:0)))
export function safePlaceBlueprint(locale){
 const s=safePlaceScenario(locale);if(!s)return null
 const checkpoints=ordered(s).map(f=>({id:f.id,label:f.label,question:f.label,kind:f.kind==='rating'?'rating':f.id==='practice_consent'?'consent':'text',progressStage:f.id==='practice_consent'?'request':f.stage,scenarioVersion:SAFE_PLACE_RELEASE,priority:'optional',...(imagery.has(f.stage)?{requiresConsent:'practice_consent'}:{})}))
 return {id:SAFE_PLACE_ID,version:SAFE_PLACE_RELEASE,durationSeconds:1800,mode:'therapy',checkpoints,additionalCheckpoints:checkpoints,stages:s.stages.map(st=>({id:st.id,label:st.title,start:st.start/60,end:st.end/60,instruction:st.guide,fields:checkpoints.filter(f=>f.progressStage===st.id).map(f=>f.id)}))}
}
export const SAFE_PLACE_ARCHIVE_TOPIC=Object.freeze({id:SAFE_PLACE_ID,title:Object.fromEntries(locales.map(l=>[l,safePlaceScenario(l).title])),description:Object.fromEntries(locales.map(l=>[l,safePlaceScenario(l).description]))})
export function safePlaceReviewedTurns(locale,values,reviewed,{stopped=false}={}){
 const s=safePlaceScenario(locale),t=safePlaceReviewCopy[locale]
 if(!s||!values||!reviewed||reviewed.orientation!==true||reviewed.ready_to_finish!==true||values.orientation!==t.orientation||values.ready_to_finish!==t.finish)invalid()
 const turns=[assistant(t.intro)]
 for(const f of ordered(s)){
  if(f.id==='orientation'&&stopped)turns.push(user(t.stop))
  if(reviewed[f.id]!==true)continue
  const value=values[f.id],options=choices(f.id,t)
  if(options){if(!options.includes(value))invalid();turns.push(assistant(f.label),user(value));continue}
  if(value===''){turns.push(assistant(f.label),user(t.skip),assistant(t.skipped));continue}
  if(safePlaceFieldValue(f,value)!==value)invalid()
  turns.push(assistant(f.label),user(value),assistant(f.label+' — '+value),user(t.confirm))
 }
 turns.push(assistant(t.thanks))
 if(!deriveSafePlaceReview(turns,locale))invalid()
 return turns
}
export function deriveSafePlaceReview(turns,locale){
 if(!Array.isArray(turns)||turns.length>100)return null
 const lang=locale??locales.find(l=>matches(turns[0],'assistant',safePlaceReviewCopy[l].intro))
 const s=safePlaceScenario(lang),t=safePlaceReviewCopy[lang];if(!s||!matches(turns[0],'assistant',t.intro)||!matches(turns.at(-1),'assistant',t.thanks))return null
 const fields=ordered(s),events=[];let previous=-1,consent=false,oriented=false,ready=false,stopped=false,i=1
 while(i<turns.length-1){
  if(matches(turns[i],'user',t.stop)){if(stopped||oriented||ready)return null;stopped=true;i++;continue}
  const index=fields.findIndex(f=>matches(turns[i],'assistant',f.label))
  if(index<=previous||index<0)return null
  const f=fields[index],q=i,quote=turns[i+1]?.content,options=choices(f.id,t)
  if(!matches(turns[i+1],'user',quote)||typeof quote!=='string'||imagery.has(f.stage)&&(!consent||stopped))return null
  previous=index
  let e
  if(options){
   if(!options.includes(quote))return null
   if(f.id==='practice_consent')consent=quote===t.yes
   if(f.id==='orientation')oriented=true
   if(f.id==='ready_to_finish'){if(!oriented)return null;ready=true}
   e={status:'confirmed',quote,turnIndex:i+1,binding:{questionTurnIndex:q,confirmationTurnIndex:i+1}};i+=2
  }else if(quote===t.skip&&matches(turns[i+2],'assistant',t.skipped)){
   e={status:'skipped_by_client',quote:'',turnIndex:null,binding:{questionTurnIndex:q,skipTurnIndex:i+1}};i+=3
  }else{
   if(safePlaceFieldValue(f,quote)!==quote||!matches(turns[i+2],'assistant',f.label+' — '+quote)||!matches(turns[i+3],'user',t.confirm))return null
   e={status:'confirmed',quote,turnIndex:i+1,binding:{questionTurnIndex:q,confirmationTurnIndex:i+3}};i+=4
  }
  events.push({fieldId:f.id,...e,revision:events.length+1})
 }
 if(i!==turns.length-1||!oriented||!ready||events[0]?.fieldId!=='continuity')return null
 return {version:SAFE_PLACE_REVIEW_VERSION,courseSessionId:SAFE_PLACE_ID,events}
}
const equal=(a,b)=>a===b||(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k])))
export function normalizeSafePlaceReview(value,turns,locale){
 const expected=deriveSafePlaceReview(turns,locale)
 if(!expected||!equal(value,expected))invalid()
 return expected
}
export function safePlaceArchiveProtocol({id,personaId,locale,startedAt,completedAt,durationSeconds,values,reviewed,stopped}){
 const turns=safePlaceReviewedTurns(locale,values,reviewed,{stopped})
 return {id,personaId,locale,courseSessionId:SAFE_PLACE_ID,courseScenarioVersion:SAFE_PLACE_RELEASE,turnLayout:'chronological',startedAt,completedAt,durationSeconds,turns,courseFieldReview:deriveSafePlaceReview(turns,locale)}
}
