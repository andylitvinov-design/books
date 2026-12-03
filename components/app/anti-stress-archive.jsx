'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {ANTI_STRESS_COURSE} from '@/lib/coaching/anti-stress-course.mjs'
import {antiStressFinalProtocolEntries} from '@/lib/coaching/anti-stress-runs.mjs'
import {downloadCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
import AntiStressResult from '../anti-stress-result'
import AntiStressMemoryPanel from './anti-stress-memory-panel'
import AntiStressLivePanel from './anti-stress-live-panel'
import AntiStressProgress from './anti-stress-progress'
import DeepAntiStressPassport from './deep-anti-stress-passport'
import {deepAntiStressCopy} from '@/lib/coaching/deep-anti-stress-product.mjs'
import styles from './anti-stress-archive.module.css'
const copy={
 en:{title:'My Anti-Stress courses',noFinalized:'No finalized therapy protocols yet.',awaitingFinalization:'Finalize this protocol in your coaching reports to see it here.',result:'Result',protocol:'Protocol',log:'Dialogue',loading:'Loading…',error:'Could not verify saved data.',retry:'Retry',more:'Load more',missing:'Not recorded',client:'You',coach:'Coach',minutes:'min',states:{not_started:'Not started',active:'Active',paused:'Paused',time_limit:'Time completed',confirmed:'Confirmed',skipped:'Skipped',not_explored:'Not explored',needs_confirmation:'Needs confirmation'}},
 ru:{title:'Мои антистресс-курсы',noFinalized:'Зафиксированных протоколов пока нет.',awaitingFinalization:'Зафиксируйте этот протокол в отчётах кабинета, чтобы открыть его здесь.',result:'Результат',protocol:'Протокол',log:'Диалог',loading:'Загрузка…',error:'Не удалось проверить сохранённые данные.',retry:'Повторить',more:'Загрузить ещё',missing:'Не записано',client:'Вы',coach:'Коуч',minutes:'мин',states:{not_started:'Не начато',active:'Активно',paused:'Пауза',time_limit:'Время завершено',confirmed:'Подтверждено',skipped:'Пропущено',not_explored:'Не обсуждалось',needs_confirmation:'Нужно подтверждение'}},
 es:{title:'Mis cursos antiestrés',noFinalized:'Todavía no hay protocolos finalizados.',awaitingFinalization:'Finaliza este protocolo en tus informes para verlo aquí.',result:'Resultado',protocol:'Protocolo',log:'Diálogo',loading:'Cargando…',error:'No se pudieron verificar los datos guardados.',retry:'Reintentar',more:'Cargar más',missing:'No registrado',client:'Tú',coach:'Coach',minutes:'min',states:{not_started:'No iniciada',active:'Activa',paused:'En pausa',time_limit:'Tiempo completado',confirmed:'Confirmado',skipped:'Omitido',not_explored:'No explorado',needs_confirmation:'Pendiente de confirmación'}}
}
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
const validRun=r=>r?.programId===ANTI_STRESS_COURSE.id&&r.programType==='therapy'&&uuid(r.id)&&Number.isSafeInteger(r.totalElapsedMs)&&r.totalElapsedMs>=0&&r.totalElapsedMs<=2700000&&Array.isArray(r.days)&&r.days.length===3&&r.days.every((d,i)=>d.sessionId===ANTI_STRESS_COURSE.sessions[i].id&&uuid(d.protocolId)&&Number.isSafeInteger(d.elapsedMs)&&d.elapsedMs>=0&&d.elapsedMs<=900000)
function MeditationEditor({accountId,locale,run,day,meditation,onSaved,t}){
 const words=({en:['Edit meditation','Save','Cancel','Decline meditation','Needs review','Saved'],ru:['Редактировать медитацию','Сохранить','Отмена','Отказаться от медитации','Нужно уточнение','Сохранено'],es:['Editar meditación','Guardar','Cancelar','Rechazar meditación','Necesita revisión','Guardada']}[locale])
 const [editing,setEditing]=useState(false),[body,setBody]=useState(meditation.body||''),[busy,setBusy]=useState(false),[error,setError]=useState(false),[confirm,setConfirm]=useState(false)
 const pending=useRef(null)
 useEffect(()=>()=>pending.current?.abort(),[])
 async function send(type){
  if(pending.current)return
  const c=new AbortController();pending.current=c;setBusy(true);setError(false)
  try{
   const data=await appFetch('anti-stress/session',{runId:run.id,protocolId:day.protocolId,type,expectedRevision:meditation.revision,...(type==='save'?{body}:{})},'PATCH',{accountId,signal:c.signal})
   if(c.signal.aborted)return
   const m=data?.meditation
   if(m?.courseRunId!==run.id||m.protocolId!==day.protocolId||m.revision!==meditation.revision+1||m.status!==(type==='save'?'saved':'declined'))throw Error('binding')
   onSaved()
  }catch{if(!c.signal.aborted)setError(true)}
  finally{if(!c.signal.aborted){pending.current=null;setBusy(false)}}
 }
 if(meditation.status==='declined')return null
 if(meditation.status==='needs_review')return <div><p>{words[4]}</p>
  {confirm?<div><button type="button" disabled={busy} onClick={()=>send('decline')}>{words[3]}</button><button type="button" disabled={busy} onClick={()=>setConfirm(false)}>{words[2]}</button></div>:<button type="button" disabled={busy} onClick={()=>setConfirm(true)}>{words[3]}</button>}
  {error&&<p role="alert">{t.error}</p>}
 </div>
 if(!['draft','saved'].includes(meditation.status)||typeof meditation.body!=='string')return null
 return <div><h4>{meditation.title}</h4>{meditation.status==='saved'&&<p>{words[5]}</p>}
  {editing?<div><textarea aria-label={words[0]} value={body} rows={8} maxLength={12000} disabled={busy} onChange={e=>setBody(e.target.value)}/><button type="button" disabled={busy||!body.trim()} onClick={()=>send('save')}>{words[1]}</button><button type="button" disabled={busy} onClick={()=>{setEditing(false);setBody(meditation.body)}}>{words[2]}</button></div>:<div>{meditation.body.split('\n\n').map((p,i)=><p key={i}>{p}</p>)}<button type="button" disabled={busy||confirm} onClick={()=>setEditing(true)}>{words[0]}</button>{meditation.status==='draft'&&<button type="button" disabled={busy||confirm} onClick={()=>send('save')}>{words[1]}</button>}</div>}
  {confirm?<div><button type="button" disabled={busy} onClick={()=>send('decline')}>{words[3]}</button><button type="button" disabled={busy} onClick={()=>setConfirm(false)}>{words[2]}</button></div>:<button type="button" disabled={busy||editing} onClick={()=>setConfirm(true)}>{words[3]}</button>}
  {error&&<p role="alert">{t.error}</p>}
 </div>
}
function MeditationRequest({accountId,locale,run,day,availability,onSaved,t}){
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const pending=useRef(null)
 useEffect(()=>()=>pending.current?.abort(),[])
 if(availability?.eligible!==true||!Number.isSafeInteger(availability.reviewRevision)||availability.reviewRevision<1)return null
 const words=({en:['My personal meditation','Use only the confirmed resources from my first session. I feel comfortable reading the text now and agree to save a private draft.','Create my meditation'],ru:['Моя персональная медитация','Использовать только подтверждённые ресурсы первого занятия. Мне комфортно прочитать текст сейчас, и я согласен сохранить приватный черновик.','Создать мою медитацию'],es:['Mi meditación personal','Usar solo los recursos confirmados de mi primera sesión. Me siento cómodo leyendo el texto ahora y acepto guardar un borrador privado.','Crear mi meditación']}[locale])
 async function create(){
  if(!confirmed||pending.current)return
  const c=new AbortController();pending.current=c;setBusy(true);setError(false)
  try{
   const value=await appFetch('anti-stress/session',{runId:run.id,protocolId:day.protocolId,type:'owner_request',expectedRevision:0,expectedReviewRevision:availability.reviewRevision,locale,ownerConfirmed:true,storageConsent:true,readyToRead:true},'PATCH',{accountId,signal:c.signal})
   if(c.signal.aborted)return
   const m=value?.meditation
   if(m?.courseRunId!==run.id||m.protocolId!==day.protocolId||m.revision!==1||m.status!=='draft'||m.origin!=='owner_requested_after_session')throw Error('binding')
   onSaved()
  }catch{if(!c.signal.aborted)setError(true)}
  finally{if(!c.signal.aborted){pending.current=null;setBusy(false)}}
 }
 return <div data-anti-stress-meditation-request><h4>{words[0]}</h4><label><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/>{words[1]}</label><button type="button" disabled={!confirmed||busy} onClick={create}>{words[2]}</button>{error&&<p role="alert">{t.error}</p>}</div>
}
export function PendingBatchReview({accountId,locale,run,day,data,onSaved,t,endpoint='anti-stress/session',maxCorrection=2000,minFields=2}){
 const batch=data.protocol?.pendingReview
 const [choices,setChoices]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const pending=useRef(null),attempt=useRef(null)
 useEffect(()=>()=>pending.current?.abort(),[])
 if(!batch||typeof batch.batchId!=='string'||!Array.isArray(batch.fields)||batch.fields.length<minFields||batch.fields.length>3)return null
 const copy={
  en:{title:'Review proposed answers',choose:'Choose a decision',confirm:'Confirm',correct:'Correct',skip:'Skip',save:'Save decisions privately',refresh:'Refresh protocol'},
  ru:{title:'Проверьте предложенные ответы',choose:'Выберите действие',confirm:'Подтвердить',correct:'Исправить',skip:'Пропустить',save:'Сохранить решения в кабинете',refresh:'Обновить протокол'},
  es:{title:'Revisa las respuestas propuestas',choose:'Elige una acción',confirm:'Confirmar',correct:'Corregir',skip:'Omitir',save:'Guardar decisiones en privado',refresh:'Actualizar protocolo'}
 }[locale]
 const fields=batch.fields.map(field=>({...field,label:data.protocol.rows.find(row=>row.fieldId===field.fieldId)?.label}))
 if(fields.some(field=>!field.label||typeof field.value!=='string'))return null
 const complete=fields.every(({fieldId})=>choices[fieldId]?.decision&&
  (choices[fieldId].decision!=='correct'||choices[fieldId].value?.trim()))
 function setChoice(field,patch){setChoices(old=>({...old,[field.fieldId]:{value:field.value,...old[field.fieldId],...patch}}))}
 async function save(event){
  event.preventDefault()
  if(!complete||pending.current)return
  const decisions=fields.map(({fieldId})=>{
   const {decision,value}=choices[fieldId]
   return {fieldId,decision,...(decision==='correct'?{value:value.trim()}: {})}
  })
  const key=JSON.stringify(decisions)
  if(attempt.current?.key!==key)attempt.current={key,eventId:crypto.randomUUID()}
  const {eventId}=attempt.current
  const c=new AbortController();pending.current=c;setBusy(true);setError(false)
  try{
   const result=await appFetch(endpoint,{type:'review_batch',runId:run.id,sessionId:day.sessionId,protocolId:day.protocolId,
    expectedRevision:data.reviewRevision,batchId:batch.batchId,eventId,decisions},'PATCH',{accountId,signal:c.signal})
   if(c.signal.aborted)return
   const receipt=result?.review
   if(receipt?.runId!==run.id||receipt.protocolId!==day.protocolId||receipt.sessionId!==day.sessionId||
     receipt.eventId!==eventId||receipt.batchId!==batch.batchId||receipt.reviewRevision!==data.reviewRevision+1)throw Error('binding')
   onSaved(result.view)
  }catch{if(!c.signal.aborted)setError(true)}
  finally{if(!c.signal.aborted){pending.current=null;setBusy(false)}}
 }
 return <form data-anti-stress-batch-review onSubmit={save}>
  <h4>{copy.title}</h4>
  {fields.map(field=><fieldset key={field.fieldId} disabled={busy}>
   <legend>{field.label}</legend><p>{field.value}</p>
   <select aria-label={field.label} value={choices[field.fieldId]?.decision||''} onChange={e=>setChoice(field,{decision:e.target.value})}>
    <option value="">{copy.choose}</option>
    {['confirm','correct','skip'].map(decision=><option key={decision} value={decision}>{copy[decision]}</option>)}
   </select>
   {choices[field.fieldId]?.decision==='correct'&&<textarea aria-label={copy.correct+' '+field.label} rows={2} maxLength={maxCorrection}
    value={choices[field.fieldId].value} onChange={e=>setChoice(field,{value:e.target.value})}/>}
  </fieldset>)}
  <button type="submit" disabled={busy||!complete}>{copy.save}</button>
  {error&&<p role="alert">{t.error} <button type="button" onClick={onSaved}>{copy.refresh}</button></p>}
 </form>
}
function ProtocolFinalization({accountId,locale,run,day,data,onSaved,t}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(false)
 const pending=useRef(null),attempt=useRef(null)
 useEffect(()=>()=>pending.current?.abort(),[])
 const report=data.protocol,finalization=report?.finalization
 if(!report||data.binding?.time?.status!=='time_limit'||report.pendingReview||(!finalization&&!onSaved))return null
 const words={
  en:['Finalize protocol','Protocol finalized','Download protocol PDF','Saved revision'],
  ru:['Зафиксировать протокол','Протокол зафиксирован','Скачать протокол PDF','Сохранённая ревизия'],
  es:['Finalizar protocolo','Protocolo finalizado','Descargar protocolo PDF','Revisión guardada']
 }[locale]
 async function finalize(){
  if(pending.current)return
  const c=new AbortController();pending.current=c;setBusy(true);setError(false)
  try{
   if(!attempt.current)attempt.current=crypto.randomUUID()
   const response=await appFetch('anti-stress/session',{type:'finalize_protocol',runId:run.id,sessionId:day.sessionId,
    protocolId:day.protocolId,expectedRevision:data.reviewRevision,eventId:attempt.current},'PATCH',{accountId,signal:c.signal})
   if(c.signal.aborted)return
   const receipt=response?.finalization
   if(receipt?.runId!==run.id||receipt.sessionId!==day.sessionId||receipt.protocolId!==day.protocolId||
      receipt.scenarioVersion!==data.binding.scenarioVersion||!Number.isSafeInteger(receipt.revision)||receipt.revision<=data.reviewRevision)
    throw Error('binding')
   onSaved()
  }catch{if(!c.signal.aborted)setError(true)}
  finally{if(!c.signal.aborted){pending.current=null;setBusy(false)}}
 }
 function download(){
  setError(false)
  try{
   if(finalization.revision!==data.reviewRevision)throw Error('revision')
   downloadCoachingSessionPdf({locale,title:ANTI_STRESS_COURSE.sessions[day.day-1].title[locale],slug:'anti-stress-'+day.day,
    sessionDate:new Date(finalization.atMs).toISOString(),programType:'therapy',entryKind:'protocol',
    protocolOverview:words[3]+' '+finalization.revision,entries:antiStressFinalProtocolEntries(report,t.states.skipped)})
  }catch{setError(true)}
 }
 return <div data-anti-stress-finalization>
  {finalization?<><p role="status">{words[1]}</p><button type="button" onClick={download}>{words[2]}</button></>:
   <button type="button" disabled={busy} onClick={finalize}>{words[0]}</button>}
  {error&&<p role="alert">{t.error} {onSaved&&<button type="button" onClick={onSaved}>{t.retry}</button>}</p>}
 </div>
}
function SessionView({accountId,locale,run,day,t,onRunUpdate,finalizedOnly}){
 const recovery=useRef(null)
 const [recovering,setRecovering]=useState(false),[recoveryError,setRecoveryError]=useState(false)
 useEffect(()=>()=>recovery.current?.abort(),[])
 async function recover(){
  if(recovery.current)return
  const c=new AbortController();recovery.current=c;setRecovering(true);setRecoveryError(false)
  try{
   const receipt=await appFetch('anti-stress/session',{type:'recover_connection',runId:run.id,sessionId:day.sessionId,protocolId:day.protocolId},'PATCH',{accountId,signal:c.signal})
   if(c.signal.aborted)return
   if(!validRun(receipt?.run)||receipt.run.id!==run.id||receipt.run.days[day.day-1]?.protocolId!==day.protocolId)throw Error('binding')
   onRunUpdate(receipt.run)
   setRetry(n=>n+1)
  }catch{if(!c.signal.aborted)setRecoveryError(true)}
  finally{if(!c.signal.aborted){recovery.current=null;setRecovering(false)}}
 }
 const [view,setView]=useState(finalizedOnly?'protocol':'result'),[retry,setRetry]=useState(0),[state,setState]=useState(null)
 useEffect(()=>{
  const c=new AbortController();let live=true
  setState(null)
  const q=new URLSearchParams({runId:run.id,sessionId:day.sessionId,locale,view})
  appFetch('anti-stress/session?'+q,undefined,'GET',{accountId,signal:c.signal}).then(data=>{
   if(!live)return
   if(data?.binding?.courseRunId!==run.id||data.binding.sessionId!==day.sessionId||data.binding.protocolId!==day.protocolId||data.binding.programType!=='therapy'||data.run?.id!==run.id)throw Error('binding')
   setState({view,data})
  }).catch(()=>{if(live)setState({view,error:true})})
  return()=>{live=false;c.abort()}
 },[accountId,locale,run.id,day.sessionId,day.protocolId,view,retry])
 const data=state?.view===view?state.data:null
 if(finalizedOnly){
  if(state?.error)return <p role="alert">{t.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></p>
  if(!data)return <p role="status">{t.loading}</p>
  const finalization=data.protocol?.finalization
  if(!finalization)return <p role="status">{t.awaitingFinalization}</p>
  if(finalization.revision!==data.reviewRevision||data.binding.time?.status!=='time_limit')return <p role="alert">{t.error}</p>
  return <div className={styles.session} data-anti-stress-snapshot-revision={finalization.revision}>
   <AntiStressProgress selection={{runId:run.id,protocolId:day.protocolId,sessionId:day.sessionId}} locale={locale} elapsedMs={data.run.days[day.day-1].elapsedMs} data={data} expanded/>
   <ProtocolFinalization accountId={accountId} locale={locale} run={run} day={day} data={data} t={t}/>
  </div>
 }
 return <div className={styles.session}>
  <AntiStressMemoryPanel key={accountId+':'+day.protocolId} accountId={accountId} exclude={day.protocolId} locale={locale}/>
  {process.env.NEXT_PUBLIC_HH_ANTI_STRESS_LIVE_ENABLED==='true'&&data&&data.run.currentDay===day.day&&data.run.access==='free'&&['paused','not_started'].includes(data.run.days[day.day-1]?.status)&&<AntiStressLivePanel key={accountId+':'+day.protocolId+':'+retry} accountId={accountId} locale={locale} run={data.run} day={data.run.days[day.day-1]} onRefresh={()=>setRetry(n=>n+1)}/>}
  {data?.run?.currentDay===day.day&&data.run.days[day.day-1]?.status==='active'&&<div data-anti-stress-recover>
   <p>{({en:'If the connection was lost, check the saved session. Only verified time is retained; a still-active connection is not stopped.',ru:'Если связь прервалась, проверьте сохранённую сессию. Сохраняется только подтверждённое время; действующее соединение не прерывается.',es:'Si se perdió la conexión, comprueba la sesión guardada. Solo se conserva el tiempo verificado; una conexión activa no se interrumpe.'})[locale]}</p>
   <button type="button" disabled={recovering} onClick={recover}>{recovering?t.loading:({en:'Check connection',ru:'Проверить соединение',es:'Comprobar conexión'})[locale]}</button>
   {recoveryError&&<p role="alert">{t.error}</p>}
  </div>}
  <div className={styles.tabs}>{['result','protocol','log'].map(v=><button type="button" key={v} aria-pressed={view===v} onClick={()=>{setState(null);setView(v);if(view===v)setRetry(n=>n+1)}}>{t[v]}</button>)}</div>
  {state?.view===view&&state.error?<p role="alert">{t.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></p>:!data?<p>{t.loading}</p>:view==='result'?<><AntiStressResult result={data.result} locale={locale} hideMeditation/>{!data.result?.meditation&&data.result?.meditationAvailability?.eligible===true&&<MeditationRequest key={data.result.meditationAvailability.reviewRevision} accountId={accountId} locale={locale} run={run} day={day} availability={data.result.meditationAvailability} onSaved={()=>setRetry(n=>n+1)} t={t}/>} {data.result?.meditation&&<MeditationEditor key={data.result.meditation.revision} accountId={accountId} locale={locale} run={run} day={day} meditation={data.result.meditation} onSaved={()=>setRetry(n=>n+1)} t={t}/>}</>:view==='protocol'?<>{/* The server only supplies a batch while the owned session is paused or ended. */}<AntiStressProgress selection={{runId:run.id,protocolId:day.protocolId,sessionId:day.sessionId}} locale={locale} elapsedMs={data.run.days[day.day-1].elapsedMs} data={data} expanded/><PendingBatchReview key={data.reviewRevision} accountId={accountId} locale={locale} run={run} day={day} data={data} onSaved={()=>setRetry(n=>n+1)} t={t}/><ProtocolFinalization key={'final:'+data.reviewRevision} accountId={accountId} locale={locale} run={run} day={day} data={data} onSaved={()=>setRetry(n=>n+1)} t={t}/></>:data.log?.turns?.length?<div>{data.log.turns.map(turn=><p key={turn.turnId}><strong>{turn.role==='client'?t.client:(turn.coachId||t.coach)}</strong> — {turn.text}</p>)}</div>:<p>{t.missing}</p>}
 </div>
}
export default function AntiStressArchive({accountId,locale='en',runId=null,finalizedOnly=false}){
 const lang=copy[locale]?locale:'en',t=copy[lang]
 const [state,setState]=useState(null),[open,setOpen]=useState(null),[retry,setRetry]=useState(0)
 const generation=useRef(0),activeOwner=useRef(accountId);activeOwner.current=accountId
 const abort=useRef(null)
 useEffect(()=>{
  const g=++generation.current;setState(null);setOpen(null)
  if(!accountId)return
  if(runId!==null&&!uuid(runId)){setState({accountId,error:true});return}
  const c=new AbortController();abort.current=c
  const path=runId===null?'anti-stress/session?view=catalog':'anti-stress/session?view=run&runId='+encodeURIComponent(runId)
  appFetch(path,undefined,'GET',{accountId,signal:c.signal}).then(data=>{
   if(g!==generation.current||activeOwner.current!==accountId)return
   if(runId!==null){
    if(!validRun(data.run)||data.run.id!==runId)throw Error('binding')
    setState({accountId,runs:[data.run],nextCursor:null});return
   }
   if(!Array.isArray(data.runs)||!data.runs.every(validRun)||(data.nextCursor!==null&&!uuid(data.nextCursor)))throw Error('catalog')
   setState({accountId,runs:data.runs,nextCursor:data.nextCursor})
  }).catch(e=>{if(g===generation.current&&activeOwner.current===accountId&&(finalizedOnly||runId!==null||e.code!=='ANTI_STRESS_UNAVAILABLE')&&!c.signal.aborted)setState({accountId,error:true})})
  return()=>{generation.current++;abort.current?.abort()}
 },[accountId,retry,runId,finalizedOnly])
 async function more(){
  if(!state?.nextCursor||state.loading||state.accountId!==accountId)return
  const g=generation.current,c=new AbortController();abort.current=c
  setState(old=>({...old,loading:true}))
  try{
   const data=await appFetch('anti-stress/session?view=catalog&before='+encodeURIComponent(state.nextCursor),undefined,'GET',{accountId,signal:c.signal})
   if(g!==generation.current||activeOwner.current!==accountId)return
   if(!Array.isArray(data.runs)||!data.runs.every(validRun)||(data.nextCursor!==null&&!uuid(data.nextCursor)))throw Error('catalog')
   setState(old=>({...old,loading:false,runs:[...old.runs,...data.runs.filter(r=>!old.runs.some(x=>x.id===r.id))],nextCursor:data.nextCursor}))
  }catch{if(g===generation.current&&activeOwner.current===accountId)setState(old=>({...old,loading:false,error:true}))}
 }
 const canEnroll=!finalizedOnly&&process.env.NEXT_PUBLIC_HH_ANTI_STRESS_LIVE_ENABLED==='true'&&runId===null&&
  state?.accountId===accountId&&!state.error&&Array.isArray(state.runs)&&(!state.runs.length||state.runs[0].status==='completed')
 if(!state||state.accountId!==accountId||(!finalizedOnly&&!canEnroll&&!state.error&&!state.runs?.length))return finalizedOnly||runId!==null?<p role="status">{t.loading}</p>:null
 const runs=finalizedOnly?state.runs?.filter(run=>run.days.some(day=>day.status==='time_limit')):state.runs
 return <section className={styles.archive} data-anti-stress-archive>
  <h2>{t.title}</h2>
  {canEnroll&&<AntiStressLivePanel key={accountId+':start:'+retry} accountId={accountId} locale={lang} run={null} onRefresh={()=>setRetry(n=>n+1)}/>}
  {state.error&&<p role="alert">{t.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></p>}
  {finalizedOnly&&!state.error&&!runs?.length&&!state.nextCursor&&<p role="status">{t.noFinalized}</p>}
  {runs?.map(run=><article key={run.id} className={styles.run}><h3>{deepAntiStressCopy(lang).title}</h3><p>Therapy · {Math.floor(run.totalElapsedMs/60000)}/45 {t.minutes}</p>{run.days.some(day=>day.status==='time_limit')&&<DeepAntiStressPassport key={accountId+':'+run.id} accountId={accountId} locale={lang} run={run}/>}<progress max={2700000} value={run.totalElapsedMs} aria-label={t.title}/>{run.days.map((day,i)=>{
   if(finalizedOnly&&day.status!=='time_limit')return null
   const k=run.id+':'+day.sessionId
   return <div key={k}><button className={styles.day} type="button" aria-expanded={open===k} onClick={()=>setOpen(x=>x===k?null:k)}><strong>{i+1}. {ANTI_STRESS_COURSE.sessions[i].title[lang]}</strong><span>{t.states[day.status]||t.missing} · {Math.floor(day.elapsedMs/60000)}/15 {t.minutes}</span></button>{open===k&&<SessionView key={accountId+':'+k} accountId={accountId} locale={lang} run={run} day={day} t={t} finalizedOnly={finalizedOnly} onRunUpdate={updated=>{if(activeOwner.current===accountId)setState(old=>old?.accountId===accountId?{...old,runs:old.runs.map(r=>r.id===updated.id&&updated.revision>=r.revision?updated:r)}:old)}}/>}</div>
  })}</article>)}
  {state.nextCursor&&<button type="button" disabled={state.loading} onClick={more}>{state.loading?t.loading:t.more}</button>}
 </section>
}
