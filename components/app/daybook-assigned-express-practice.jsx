'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {EXPRESS_PRACTICE_MAX_RUNS,expressPracticeOffer,expressPracticeView,expressPracticeId,newExpressPractice,expressPracticeTransition,expressPracticeDraft,readExpressPractice} from '@/lib/app/intelligent-daybook-express.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import css from './daybook-assigned-express-practice.module.css'
import AssignedPracticePacer from './assigned-practice-pacer'
import AssignedPracticeHistory from './assigned-practice-history'
const copy={
 en:{title:'Your suggested practice',reason:'You chose to return to this method after your last reviewed session.',variant:'Your selected option',start:'Start practice',decline:'Not now',loading:'Checking saved practice…',error:'Could not verify the practice. Your progress is not marked saved.',retry:'Retry save',reload:'Check saved practice',before:'Tension before (optional)',after:'Tension after (optional)',none:'Not recorded',next:'Next',stop:'Stop practice',finish:'Save result',feedback:'Was it useful? (optional)',useful:'Useful',neutral:'Neutral',uncomfortable:'Uncomfortable',comment:'Private note (optional)',completed:'Practice saved',stopped:'Practice stopped',declined:'Practice declined',repeat:'Repeat practice',history:'Practice history',saving:'Saving and verifying…',minutes:'about 3 min',session:'Session',privacy:'Optional self-guided practice. No voice model receives these results. Voice-session progress is separate.',resume:'Your saved step',review:'Review before your next session',step:'Step',back:'Back'},
 ru:{title:'Рекомендация для вас',reason:'На последней проверенной сессии вы выбрали вернуться к этой методике.',variant:'Ваш выбранный вариант',start:'Начать практику',decline:'Не сейчас',loading:'Проверяем сохранённую практику…',error:'Не удалось подтвердить запись. Прогресс не отмечен сохранённым.',retry:'Повторить сохранение',reload:'Проверить запись',before:'Напряжение до (необязательно)',after:'Напряжение после (необязательно)',none:'Не записано',next:'Далее',stop:'Остановить практику',finish:'Сохранить результат',feedback:'Было ли полезно? (необязательно)',useful:'Полезно',neutral:'Нейтрально',uncomfortable:'Некомфортно',comment:'Личная заметка (необязательно)',completed:'Практика сохранена',stopped:'Практика остановлена',declined:'Практика отклонена',repeat:'Повторить практику',history:'История практик',saving:'Сохраняем и проверяем…',minutes:'около 3 мин',session:'Сессия',privacy:'Добровольная самостоятельная практика. Результаты не передаются голосовой модели. Прогресс сессий учитывается отдельно.',resume:'Ваш сохранённый шаг',review:'К следующей сессии',step:'Шаг',back:'Назад'},
 es:{title:'Tu práctica sugerida',reason:'Elegiste volver a este método tras tu última sesión revisada.',variant:'Tu opción elegida',start:'Iniciar práctica',decline:'Ahora no',loading:'Comprobando práctica guardada…',error:'No se pudo verificar la práctica. El progreso no se marca como guardado.',retry:'Reintentar guardado',reload:'Comprobar práctica',before:'Tensión antes (opcional)',after:'Tensión después (opcional)',none:'Sin registrar',next:'Siguiente',stop:'Detener práctica',finish:'Guardar resultado',feedback:'¿Fue útil? (opcional)',useful:'Útil',neutral:'Neutral',uncomfortable:'Incómoda',comment:'Nota privada (opcional)',completed:'Práctica guardada',stopped:'Práctica detenida',declined:'Práctica rechazada',repeat:'Repetir práctica',history:'Historial de prácticas',saving:'Guardando y verificando…',minutes:'unos 3 min',session:'Sesión',privacy:'Práctica autónoma opcional. Estos resultados no se envían al modelo de voz. El progreso de voz es independiente.',resume:'Tu paso guardado',review:'Antes de tu próxima sesión',step:'Paso',back:'Atrás'}
}
function Rating({label,value,onChange,none,disabled}){
 return <label>{label}<select disabled={disabled} value={value===null?'':String(value)} onChange={e=>onChange(e.target.value===''?null:Number(e.target.value))}><option value="">{none}</option>{Array.from({length:11},(_,i)=><option key={i} value={i}>{i}</option>)}</select></label>
}
export default function DaybookAssignedExpressPractice({accountId,locale,progress,onSaved}){
 const offer=expressPracticeOffer(progress)
 if(!accountId||progress?.complete!==true)return null
 return <>{offer&&<Assigned key={accountId+':'+offer.sourceId+':'+offer.sourceRevision} accountId={accountId} locale={locale} offer={offer} onSaved={onSaved}/>}<AssignedPracticeHistory key={accountId} accountId={accountId} locale={locale}/></>
}
function Assigned({accountId,locale,offer,onSaved}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang],practice=expressPracticeView(offer,lang)
 const [view,setView]=useState({phase:'loading'}),[reload,setReload]=useState(0),[before,setBefore]=useState(null),[after,setAfter]=useState(null),[feedback,setFeedback]=useState(null),[comment,setComment]=useState('')
 const live=useRef(null),pending=useRef(null),busy=useRef(false),pacer=useRef(null)
 useEffect(()=>{
  const controller=new AbortController(),token={controller,saver:createJournalSaver(appFetch,accountId)};live.current=token;pending.current=null;busy.current=false
  setView({phase:'loading'});setBefore(null);setAfter(null);setFeedback(null);setComment('')
  ;(async()=>{try{
   const id=await expressPracticeId(accountId,offer);if(live.current!==token)return
   let entry=null
   try{const result=await appFetch('daybook-journal?id='+encodeURIComponent(id),undefined,'GET',{accountId,signal:controller.signal});if(!result?.entry)throw Error('PRACTICE_READ');entry=result.entry}catch(e){if(e.status!==404||e.code!=='NOT_FOUND')throw e}
   if(live.current!==token)return
   const record=entry?readExpressPractice(entry,id,offer):newExpressPractice(offer)
   if(!record)throw Error('PRACTICE_BINDING')
   setBefore(record.runs.at(-1)?.before??null);setView({phase:'ready',id,entry,record})
  }catch{if(live.current===token)setView({phase:'error'})}})()
  return()=>{if(live.current===token)live.current=null;controller.abort();token.saver.discard();pending.current=null;busy.current=false}
 },[accountId,offer.sourceId,offer.sourceRevision,reload])
 async function persist(action){
  const token=live.current
  if(!token||busy.current||!view.record)return
  if(!pending.current){
   const measured=pacer.current?.freeze()
   const timed=measured===undefined?action.timedSeconds:Math.max(measured,action.timedSeconds??0)
   const record=expressPracticeTransition(view.record,timed===undefined?action:{...action,timedSeconds:timed},{id:crypto.randomUUID(),now:new Date().toISOString()})
   if(!record)return
   const timezone=view.entry?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone
   const localDay=view.entry?.localDay||localJournalDay(new Date().toISOString(),timezone)
   pending.current=expressPracticeDraft({id:view.id,revision:view.entry?.revision||0,record,locale:view.entry?.locale||lang,timezone,localDay})
  }
  busy.current=true;setView(v=>({...v,phase:'saving'}))
  try{
   const entry=await token.saver.save(pending.current)
   if(live.current!==token)return
   const record=readExpressPractice(entry,view.id,offer);if(!record)throw Error('PRACTICE_READBACK')
   pending.current=null;setView({phase:'ready',id:view.id,entry,record});onSaved?.(entry)
   if(record.runs.at(-1)?.id!==view.record.runs.at(-1)?.id){setBefore(null);setAfter(null);setFeedback(null);setComment('')}
  }catch{if(live.current===token)setView(v=>({...v,phase:'failed'}))}
  finally{if(live.current===token)busy.current=false}
 }
 if(!practice)return null
 const record=view.record,last=record?.runs.at(-1),locked=view.phase!=='ready'
 const canRepeat=last?.status==='completed'&&last.feedback!=='uncomfortable'&&!(last.before!==null&&last.after!==null&&last.after>last.before)&&record.runs.length<EXPRESS_PRACTICE_MAX_RUNS
 return <div className={css.card} data-daybook-assigned-practice>
  <h3>{t.title}</h3><strong>{practice.title} · {t.minutes}</strong><small>{localCoachText(getCoachPersona(offer.coachId).name,lang)} · {t.session} {offer.sessionNumber}</small>
  <p>{t.reason} {t.variant}: {practice.variant}.</p>
  {view.phase==='loading'&&<p role="status">{t.loading}</p>}
  {view.phase==='error'&&<><p role="alert">{t.error}</p><button onClick={()=>setReload(n=>n+1)}>{t.reload}</button></>}
  {view.phase==='saving'&&<p role="status">{t.saving}</p>}
  {view.phase==='failed'&&<><p role="alert">{t.error}</p><button onClick={()=>void persist({type:'retry'})}>{t.retry}</button><button onClick={()=>setReload(n=>n+1)}>{t.reload}</button></>}
  {record?.decision==='pending'&&<div className={css.actions}><button disabled={locked} onClick={()=>void persist({type:'start'})}>{t.start}</button><button disabled={locked} onClick={()=>void persist({type:'decline'})}>{t.decline}</button></div>}
  {record?.decision==='declined'&&<p>{t.declined}</p>}
  {last?.status==='in_progress'&&<div className={css.player}>
   <p>{t.resume} · {t.step} {last.step+1}/5</p><progress value={last.step} max={4}/>
   {last.step===0?<Rating label={t.before} value={before} onChange={setBefore} none={t.none} disabled={locked}/>:last.step<=3?<><p className={css.instruction}>{practice.steps[last.step-1]}</p><AssignedPracticePacer key={last.id+':'+last.step} ref={pacer} locale={lang} savedSeconds={last.timedSeconds} instruction={practice.steps[last.step-1]} disabled={locked} onCheckpoint={timedSeconds=>void persist({type:'checkpoint',timedSeconds})}/></>:<>
    <Rating label={t.after} value={after} onChange={setAfter} none={t.none} disabled={locked}/>
    <label>{t.feedback}<select disabled={locked} value={feedback||''} onChange={e=>setFeedback(e.target.value||null)}><option value="">{t.none}</option>{['useful','neutral','uncomfortable'].map(f=><option value={f} key={f}>{t[f]}</option>)}</select></label>
    <label>{t.comment}<textarea maxLength={800} disabled={locked} value={comment} onChange={e=>setComment(e.target.value)}/></label></>}
   {last.step>0&&<button disabled={locked} onClick={()=>void persist({type:'back'})}>{t.back}</button>}
   <div className={css.actions}>{last.step<4?<button disabled={locked} onClick={()=>void persist({type:'advance',before})}>{t.next}</button>:<button disabled={locked} onClick={()=>void persist({type:'finish',after,feedback,comment})}>{t.finish}</button>}<button disabled={locked} onClick={()=>void persist({type:'stop'})}>{t.stop}</button></div>
  </div>}
  {last&&last.status!=='in_progress'&&<><p role="status">{t[last.status]}</p><p>{t.review}: {t.before}: {last.before??'—'} · {t.after}: {last.after??'—'}{last.feedback?' · '+t[last.feedback]:''}</p>{canRepeat&&<button disabled={locked} onClick={()=>void persist({type:'start'})}>{t.repeat}</button>}</>}
  {record?.runs.length>0&&<details><summary>{t.history} ({record.runs.length})</summary>{record.runs.map(run=><div key={run.id}><p>{new Date(run.startedAt).toLocaleDateString(lang)} · {t[run.status]||t.resume} · {run.before??'—'} → {run.after??'—'}{run.feedback?' · '+t[run.feedback]:''}</p>{run.comment&&<p>{run.comment}</p>}</div>)}</details>}
  <small>{t.privacy}</small>
 </div>
}
