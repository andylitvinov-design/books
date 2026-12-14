'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {deepFollowupId,newDeepFollowup,deepFollowupTransition,deepFollowupDraft,readDeepFollowup} from '@/lib/app/deep-assigned-practice.mjs'
import css from './daybook-assigned-express-practice.module.css'
const words={
 en:{title:'Your practice after this session',reference:'Your saved reminder',privacy:'Optional private reflection, not treatment or a voice session. Do not follow a reminder that feels unsafe. You may rest or stop.',open:'Open practice',loading:'Checking saved practice…',error:'Could not verify the saved practice.',retry:'Retry',reload:'Reload saved practice',saving:'Saving…',ready:'I feel comfortable trying a gentle practice now.',start:'Start practice',decline:'Not now',before:'Tension before (optional)',after:'Tension after (optional)',none:'Not recorded',next:'Next',back:'Back',stop:'Stop',finish:'Save result',feedback:'Feedback (optional)',useful:'Useful',neutral:'Neutral',uncomfortable:'Uncomfortable',comment:'Private note (optional)',completed:'Practice saved',stopped:'Practice stopped',declined:'Practice declined',repeat:'Repeat practice',edit:'Edit feedback',cancel:'Cancel',hold:'Do not repeat this practice automatically after stopping or discomfort.',steps:['Choose a comfortable position. You can leave your eyes open.','Look at your saved reminder. Consider one gentle, manageable option, or simply rest. Nothing needs to be performed.','Return your attention to the surroundings. Notice whether you wish to stop. No particular result is required.']},
 ru:{title:'Ваша практика после сессии',reference:'Ваша сохранённая подсказка',privacy:'Добровольная личная рефлексия, не лечение и не голосовая сессия. Не выполняйте подсказку, если она кажется небезопасной. Можно отдыхать или остановиться.',open:'Открыть практику',loading:'Проверяем сохранённую практику…',error:'Не удалось подтвердить сохранённую практику.',retry:'Повторить',reload:'Проверить сохранённую запись',saving:'Сохраняем…',ready:'Мне комфортно сейчас попробовать мягкую практику.',start:'Начать практику',decline:'Не сейчас',before:'Напряжение до (необязательно)',after:'Напряжение после (необязательно)',none:'Не записано',next:'Далее',back:'Назад',stop:'Остановиться',finish:'Сохранить результат',feedback:'Обратная связь (необязательно)',useful:'Полезно',neutral:'Нейтрально',uncomfortable:'Некомфортно',comment:'Личная заметка (необязательно)',completed:'Практика сохранена',stopped:'Практика остановлена',declined:'Практика отклонена',repeat:'Повторить практику',edit:'Изменить отклик',cancel:'Отмена',hold:'После остановки или дискомфорта не повторяйте эту практику автоматически.',steps:['Устройтесь удобно. Можно оставить глаза открытыми.','Посмотрите на сохранённую подсказку. Выберите один мягкий, посильный вариант или просто отдохните. Ничего выполнять не обязательно.','Верните внимание к окружающему пространству. Заметьте, хочется ли остановиться. Не нужно добиваться определённого результата.']},
 es:{title:'Tu práctica después de esta sesión',reference:'Tu recordatorio guardado',privacy:'Reflexión privada opcional, no tratamiento ni sesión de voz. No sigas un recordatorio que parezca inseguro. Puedes descansar o parar.',open:'Abrir práctica',loading:'Comprobando la práctica guardada…',error:'No se pudo verificar la práctica guardada.',retry:'Reintentar',reload:'Volver a comprobar',saving:'Guardando…',ready:'Me siento a gusto para probar una práctica suave ahora.',start:'Iniciar práctica',decline:'Ahora no',before:'Tensión antes (opcional)',after:'Tensión después (opcional)',none:'Sin registrar',next:'Siguiente',back:'Atrás',stop:'Detener',finish:'Guardar resultado',feedback:'Opinión (opcional)',useful:'Útil',neutral:'Neutral',uncomfortable:'Incómoda',comment:'Nota privada (opcional)',completed:'Práctica guardada',stopped:'Práctica detenida',declined:'Práctica rechazada',repeat:'Repetir práctica',edit:'Editar opinión',cancel:'Cancelar',hold:'No repitas automáticamente esta práctica después de parar o sentir incomodidad.',steps:['Adopta una postura cómoda. Puedes mantener los ojos abiertos.','Mira tu recordatorio guardado. Considera una opción suave y manejable o simplemente descansa. No tienes que hacer nada.','Vuelve a prestar atención al entorno. Nota si prefieres detenerte. No necesitas lograr un resultado concreto.']}
}
function Rating({label,value,set,t,disabled}){
 return <label>{label}<select value={value===null?'':String(value)} disabled={disabled} onChange={e=>set(e.target.value===''?null:Number(e.target.value))}><option value="">{t.none}</option>{Array.from({length:11},(_,i)=><option value={i} key={i}>{i}</option>)}</select></label>
}
export default function DeepAssignedPractice({accountId,locale,offer}){
 const [open,setOpen]=useState(false),t=words[locale]||words.en
 if(!accountId||!offer)return null
 return <section className={css.card} data-deep-assigned-practice><h4>{t.title}</h4>
  <button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{t.open}</button>
  {open&&<Followup key={accountId+':'+offer.scope.runId+':'+offer.scope.sourceId+':'+offer.scope.sourceRevision} accountId={accountId} locale={locale} offer={offer}/>}
 </section>
}
function Followup({accountId,locale,offer}){
 const t=words[locale]||words.en,scope=offer.scope,lang=Object.hasOwn(words,locale)?locale:'en'
 const [view,setView]=useState({phase:'loading'}),[reload,setReload]=useState(0),[ready,setReady]=useState(false),[before,setBefore]=useState(null),[after,setAfter]=useState(null),[feedback,setFeedback]=useState(null),[comment,setComment]=useState(''),[editing,setEditing]=useState(false)
 const live=useRef(null),pending=useRef(null),busy=useRef(false)
 useEffect(()=>{
  const controller=new AbortController(),token={controller,saver:createJournalSaver(appFetch,accountId)}
  live.current=token;pending.current=null;busy.current=false;setReady(false);setEditing(false);setBefore(null);setAfter(null);setFeedback(null);setComment('');setView({phase:'loading'})
  ;(async()=>{try{
   const id=await deepFollowupId(accountId,scope);if(live.current!==token)return
   let entry=null
   try{const value=await appFetch('daybook-journal?id='+encodeURIComponent(id),undefined,'GET',{accountId,signal:controller.signal});if(!value?.entry)throw Error('READ');entry=value.entry}catch(e){if(e.status!==404||e.code!=='NOT_FOUND')throw e}
   if(live.current!==token)return
   const record=entry?readDeepFollowup(entry,id,scope):newDeepFollowup(scope)
   if(!record)throw Error('BINDING')
   const last=record.runs.at(-1);setBefore(last?.before??null);setView({phase:'ready',id,entry,record})
  }catch{if(live.current===token)setView({phase:'error'})}})()
  return()=>{if(live.current===token)live.current=null;controller.abort();token.saver.discard();pending.current=null;busy.current=false}
 },[accountId,scope.runId,scope.sourceId,scope.sourceRevision,reload])
 async function persist(action){
  const token=live.current
  if(!token||busy.current||!view.record)return
  try{
   if(!pending.current){
    const record=deepFollowupTransition(view.record,action,{id:crypto.randomUUID(),now:new Date().toISOString()})
    if(!record)return
    const timezone=view.entry?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone
    pending.current=deepFollowupDraft({id:view.id,revision:view.entry?.revision||0,record,locale:view.entry?.locale||lang,timezone,localDay:view.entry?.localDay||localJournalDay(new Date().toISOString(),timezone)})
   }
   busy.current=true;setView(v=>({...v,phase:'saving'}))
   const entry=await token.saver.save(pending.current);if(live.current!==token)return
   const record=readDeepFollowup(entry,view.id,scope);if(!record)throw Error('READBACK')
   pending.current=null;setView({phase:'ready',id:view.id,entry,record});setEditing(false);setReady(false)
   if(record.runs.at(-1)?.id!==view.record.runs.at(-1)?.id){setBefore(null);setAfter(null);setFeedback(null);setComment('')}
  }catch{if(live.current===token)setView(v=>({...v,phase:pending.current?'failed':'error'}))}
  finally{if(live.current===token)busy.current=false}
 }
 const record=view.record,last=record?.runs.at(-1),locked=view.phase!=='ready'
 const canStart=record?.decision==='pending'||(last?.status==='completed'&&!record.safetyHold&&record.runs.length<12)
 const feedbackForm=<><Rating label={t.after} value={after} set={setAfter} t={t} disabled={locked}/><label>{t.feedback}<select disabled={locked} value={feedback||''} onChange={e=>setFeedback(e.target.value||null)}><option value="">{t.none}</option>{['useful','neutral','uncomfortable'].map(v=><option key={v} value={v}>{t[v]}</option>)}</select></label><label>{t.comment}<textarea maxLength={800} disabled={locked} value={comment} onChange={e=>setComment(e.target.value)}/></label></>
 return <div className={css.player}>
  <p><strong>{t.reference}</strong> · {offer.reminder}</p><small>{t.privacy}</small>
  {view.phase==='loading'&&<p role="status">{t.loading}</p>}
  {view.phase==='saving'&&<p role="status">{t.saving}</p>}
  {['error','failed'].includes(view.phase)&&<><p role="alert">{t.error}</p>{view.phase==='failed'&&<button type="button" onClick={()=>void persist({type:'retry'})}>{t.retry}</button>}<button type="button" onClick={()=>setReload(n=>n+1)}>{t.reload}</button></>}
  {canStart&&!editing&&<><label><input type="checkbox" disabled={locked} checked={ready} onChange={e=>setReady(e.target.checked)}/>{t.ready}</label><div className={css.actions}><button type="button" disabled={locked||!ready} onClick={()=>void persist({type:'start',ready})}>{last?t.repeat:t.start}</button>{!last&&<button type="button" disabled={locked} onClick={()=>void persist({type:'decline'})}>{t.decline}</button>}</div></>}
  {record?.decision==='declined'&&<p>{t.declined}</p>}
  {last?.status==='in_progress'&&<><progress value={last.step} max={4}/>
   {last.step===0?<Rating label={t.before} value={before} set={setBefore} t={t} disabled={locked}/>:last.step<=3?<p className={css.instruction}>{t.steps[last.step-1]}</p>:feedbackForm}
   {last.step>0&&<button type="button" disabled={locked} onClick={()=>void persist({type:'back'})}>{t.back}</button>}
   <div className={css.actions}>{last.step<4?<button type="button" disabled={locked} onClick={()=>void persist({type:'advance',before})}>{t.next}</button>:<button type="button" disabled={locked} onClick={()=>void persist({type:'finish',after,feedback,comment})}>{t.finish}</button>}<button type="button" disabled={locked} onClick={()=>void persist({type:'stop'})}>{t.stop}</button></div>
  </>}
  {last&&last.status!=='in_progress'&&<><p role="status">{t[last.status]} · {t.before}: {last.before??'—'} · {t.after}: {last.after??'—'}{last.feedback?' · '+t[last.feedback]:''}</p>{record.safetyHold&&<small>{t.hold}</small>}
   {editing?<>{feedbackForm}<div className={css.actions}><button type="button" disabled={locked} onClick={()=>void persist({type:'correct-feedback',after,feedback,comment})}>{t.finish}</button><button type="button" disabled={locked} onClick={()=>setEditing(false)}>{t.cancel}</button></div></>:<button type="button" disabled={locked} onClick={()=>{setAfter(last.after);setFeedback(last.feedback);setComment(last.comment);setEditing(true)}}>{t.edit}</button>}
  </>}
 </div>
}
