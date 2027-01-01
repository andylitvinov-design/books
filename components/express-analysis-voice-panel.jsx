'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {flushSync} from 'react-dom'
import {primeStandardVoiceOutput} from '@/lib/coaching/standard-voice-gesture.mjs'
import {useGooglePageAction} from './use-google-page-action'
import {ReikiJoinDialog} from './reiki-join-dialog'
import MyCoachGeminiLive from './my-coach-gemini-live'
import MyCoachMotionMedia from './my-coach-motion-media'
import {appFetch} from '@/lib/app/client-fetch'
import {withExpressAnalysisLoadDeadline} from '@/lib/coaching/express-analysis-load-deadline.mjs'
import {createAnalysisJournalSaver,recoverAnalysisJournalOutbox} from '@/lib/coaching/express-analysis-outbox.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {ANALYSIS_SESSION_ID,ANALYSIS_COACHES,newAnalysisProtocol,analysisQuestionField,analysisAnswerField,analysisReviewProblems,analysisProtocolFields,provisionalAnalysisAnswers} from '@/lib/coaching/express-analysis-voice.mjs'
import {createAnalysisRecorder,findAnalysisIntake,readReviewedAnalysisForHandoff} from '@/lib/coaching/express-analysis-recording.mjs'
import {EXPRESS_ANALYSIS_COPY,EXPRESS_ANALYSIS_REVIEW_FIELDS,expressAnalysisFieldLabel} from '@/lib/coaching/express-analysis-intake.mjs'
import {COACHING_FIELDS} from '@/lib/coaching/intake-model.js'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from './express-analysis-voice-panel.module.css'

const REVIEW_RESUME={
 ru:{open:'Открыть сохранённый протокол',fresh:'Начать новую сессию',checked:'Ответы уже проверены. Продолжите оформление заявки без повторного разговора.',handoff:'Не удалось проверить сохранённый протокол. Повторите проверку или откройте актуальную запись.'},
 en:{open:'Open saved protocol',fresh:'Start a new session',checked:'Your answers have been reviewed. Continue preparing your request without repeating the conversation.',handoff:'The saved protocol could not be verified. Retry or open the current record.'},
 es:{open:'Abrir protocolo guardado',fresh:'Iniciar otra sesión',checked:'Tus respuestas ya están revisadas. Continúa con la solicitud sin repetir la conversación.',handoff:'No se pudo verificar el protocolo guardado. Reintenta o abre el registro actual.'}
}
const COPY={
 ru:{loading:'Проверяем голосовой канал и сохранённый протокол…',unavailable:'Защищённый голосовой диалог пока недоступен.',login:'Войдите в My Coach, чтобы сохранить личный протокол.',go:'Открыть My Coach',voice:'Я согласен на передачу речи в одобренный приватный Gemini Live для этой сессии.',store:'Я согласен сохранять распознанные реплики и ответы в моём защищённом кабинете; до подтверждения отправки они могут временно храниться зашифрованными в этом браузере.',prepare:'Начать голосовой диалог',resume:'Продолжить незавершённую сессию',protocol:'Протокол разговора',saved:'Протокол сохранён',saving:'Сохраняем…',failed:'Не удалось подтвердить сохранение. Голосовой диалог остановлен; повторите сохранение и не очищайте данные сайта.',retry:'Повторить сохранение',stop:'Завершить разговор и проверить ответы',fallback:'Текстовый вариант (по желанию)',review:'Проверьте и при необходимости исправьте ответы',confirm:'Подтвердить протокол и перейти к заявке',missing:'Заполните обязательные поля перед отправкой. Можно вернуться к разговору.',back:'Вернуться к разговору',client:'Вы',coach:'Коуч',unassigned:'Нераспределённый ответ',note:'Распознанные реплики сохраняются в вашем кабинете, но не отправляются Андрею автоматически. Это предварительный сбор материалов, а не медицинская диагностика.',return:'К разговору',contact:'Сохранение реплик не означает отправку заявки.'},
 en:{loading:'Checking voice access and your saved protocol…',unavailable:'Protected voice conversation is not available yet.',login:'Sign in to My Coach to save your private protocol.',go:'Open My Coach',voice:'I consent to sending my speech to the approved private Gemini Live service for this session.',store:'I consent to storing recognized turns and answers in my protected account; pending saves may be temporarily encrypted on this browser.',prepare:'Start voice conversation',resume:'Resume unfinished session',protocol:'Conversation protocol',saved:'Protocol saved',saving:'Saving…',failed:'Saving could not be confirmed. Voice is stopped; retry saving and do not clear site data.',retry:'Retry save',stop:'Finish conversation and review answers',fallback:'Text version (optional)',review:'Check and correct your answers if needed',confirm:'Confirm protocol and continue to request',missing:'Fill the required fields before sending. You can return to the conversation.',back:'Return to conversation',client:'You',coach:'Coach',unassigned:'Unassigned answer',note:'Recognized turns are stored in your account but not automatically sent to Andrey. This is preparation for a review, not a medical diagnosis.',return:'Return to conversation',contact:'Saving turns does not submit a request.'},
 es:{loading:'Comprobando la voz y el protocolo guardado…',unavailable:'La conversación de voz protegida aún no está disponible.',login:'Inicia sesión en My Coach para guardar tu protocolo privado.',go:'Abrir My Coach',voice:'Acepto enviar mi voz a Gemini Live privado aprobado para esta sesión.',store:'Acepto guardar las intervenciones reconocidas en mi cuenta protegida; los envíos pendientes pueden guardarse cifrados temporalmente en este navegador.',prepare:'Preparar sesión de voz',resume:'Continuar sesión incompleta',protocol:'Protocolo de conversación',saved:'Protocolo guardado',saving:'Guardando…',failed:'No se pudo confirmar el guardado. Se detuvo la voz; reintenta y no borres los datos del sitio.',retry:'Reintentar guardado',stop:'Terminar y revisar respuestas',fallback:'Versión escrita (opcional)',review:'Comprueba y corrige tus respuestas',confirm:'Confirmar y continuar a la solicitud',missing:'Completa los campos obligatorios.',back:'Volver a la conversación',client:'Tú',coach:'Coach',unassigned:'Respuesta sin asignar',note:'Las intervenciones quedan en tu cuenta y no se envían automáticamente a Andrey. No es un diagnóstico médico.',return:'Volver a la conversación',contact:'Guardar no envía una solicitud.'},
}

/**
 * @param {{locale?: string, personaId?: string, attemptId?: string | null,
 *   onComplete?: (answers: Record<string, string>, scope: {attemptId: string, revision: number, accountId: string}) => void,
 *   onTextFallback?: () => void}} props
 */
export default function ExpressAnalysisVoicePanel({locale='en',personaId='mira',attemptId=null,onComplete,onTextFallback}){
 const lang=COPY[locale]?locale:'en',t=COPY[lang],copy=EXPRESS_ANALYSIS_COPY[lang],resumeCopy=REVIEW_RESUME[lang]
 const coach=ANALYSIS_COACHES.includes(personaId)?personaId:null
 const voice=coach&&lockedCoachSessionVoice(coach,lang)
 const persona=coach&&getCoachPersona(coach)
 const caesarRelaxHref=coach==='caesar'&&['ru','en'].includes(lang)?expressRelaxSessionHref(lang,coach):null
 const [loading,setLoading]=useState(true),[owner,setOwner]=useState(null),[ready,setReady]=useState(false),[restored,setRestored]=useState(null)
 const [loadError,setLoadError]=useState(false),[loadAttempt,setLoadAttempt]=useState(0),[voiceConsent,setVoiceConsent]=useState(false),[storageConsent,setStorageConsent]=useState(false)
 const [connectionEnded,setConnectionEnded]=useState(false),[elapsedSeconds,setElapsedSeconds]=useState(0)
 const [snapshot,setSnapshot]=useState(null),[saveState,setSaveState]=useState('idle'),[phase,setPhase]=useState('idle'),[review,setReview]=useState(false)
 const [answers,setAnswers]=useState({}),[reviewError,setReviewError]=useState(false),[handoffError,setHandoffError]=useState(false),[unconfirmed,setUnconfirmed]=useState([])
 const elapsedMs=useRef(0)
 const clockRunning=!review&&['speaking','listening','thinking'].includes(phase)
 useEffect(()=>{
  if(!clockRunning){setElapsedSeconds(Math.floor(elapsedMs.current/1000));return}
  const start=performance.now(),tick=()=>setElapsedSeconds(Math.floor((elapsedMs.current+Math.max(0,performance.now()-start))/1000))
  tick();const timer=setInterval(tick,1000)
  return()=>{clearInterval(timer);elapsedMs.current+=Math.max(0,performance.now()-start)}
 },[clockRunning])
 const recorder=useRef(null),voiceRef=useRef(null),field=useRef(null),alive=useRef(true),busy=useRef(false),completed=useRef(false)
 const loginGate=useGooglePageAction({locale:lang,continuation:'my-coach-action',kind:'coach-topic',onAuthorized:()=>window.location.reload()})
 useEffect(()=>{
  alive.current=true
  setLoading(true);setLoadError(false);setReady(false);setRestored(null);setOwner(null)
  const abort=new AbortController()
  let local=true
  async function load(){
   try{
    const result=await withExpressAnalysisLoadDeadline(async signal=>{
     const identity=await appFetch('bootstrap?view=portrait',undefined,'GET',{signal})
     const id=identity.account?.id
     if(!id)throw Error('ACCOUNT_REQUIRED')
     if(!local||signal.aborted)return null
     setOwner(id)
     if(!coach)return null
     const previousRead=async()=>{
      await recoverAnalysisJournalOutbox({fetcher:appFetch,accountId:id,personaId:coach,locale:lang,signal})
      return findAnalysisIntake({fetcher:appFetch,accountId:id,personaId:coach,locale:lang,signal,attemptId})
     }
     const [previous,capability]=await Promise.all([
      previousRead(),
      voice?appFetch('my-coach/express-analysis-live',undefined,'GET',{accountId:id,signal}):null,
     ])
     return {previous,ready:capability?.schema==='HH_EXPRESS_ANALYSIS_LIVE_V1'&&capability.ready===true}
    },{signal:abort.signal})
    if(local&&result){setRestored(result.previous);setReady(result.ready)}
   }catch(error){if(local&&error?.status!==401)setLoadError(true)}
   finally{if(local)setLoading(false)}
  }
  void load()
  return()=>{local=false;alive.current=false;abort.abort();voiceRef.current?.stop()}
 },[coach,lang,voice,attemptId,loadAttempt])
 async function persist(commit=fn=>fn()){
  const current=recorder.current
  if(!current)return false
  setSaveState('saving')
  try{
   const saved=await current.flush()
   if(!alive.current||recorder.current!==current)return false
   commit(()=>{setSnapshot(saved);setSaveState(saved.saved?'saved':'saving')})
   if(saved.saved){try{const url=new URL(window.location.href);url.searchParams.set('attempt',saved.protocol.id);window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)}catch{/* confirmed journal write stays successful */}}
   return saved.saved
  }catch{
   if(alive.current&&recorder.current===current){setSaveState('error');voiceRef.current?.stop()}
   return false
  }
 }
 function installRecord(record){
  elapsedMs.current=record?.voiceBudget?.usedMs??0;setElapsedSeconds(Math.floor(elapsedMs.current/1000))
  const timezone=record?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone
  const localDay=record?.localDay||localJournalDay(new Date().toISOString(),timezone)
  const protocol=record?.protocol||newAnalysisProtocol({id:crypto.randomUUID(),personaId:coach,locale:lang})
  const saver=createAnalysisJournalSaver(appFetch,owner,coach,lang)
  recorder.current=createAnalysisRecorder({protocol,revision:record?.revision??0,timezone,localDay,stage:saver.stage,save:saver.save})
  setSnapshot(recorder.current.state())
  return protocol
 }
 function openSavedDraftReview(){
  if(busy.current||recorder.current||!owner||loading||restored?.protocol.status!=='draft')return
  try{
   const protocol=installRecord(restored)
   setAnswers(provisionalAnalysisAnswers(protocol));setReview(true);setReviewError(false);setHandoffError(false);setSaveState('saved')
  }catch{setLoadError(true)}
 }
 function openSavedReview(){
  if(busy.current||recorder.current||!owner||loading||restored?.protocol.status!=='reviewed')return
  try{
   const protocol=installRecord(restored)
   setAnswers(protocol.answers);setReview(true);setReviewError(false);setHandoffError(false);setSaveState('saved')
  }catch{setLoadError(true)}
 }
 async function prepare(trusted){
  if(trusted!==true||busy.current||recorder.current||!owner||!ready||!voice||!voiceConsent||!storageConsent||!coach||
     (attemptId!==null&&restored?.protocol.status!=='draft'))return
  busy.current=true
  let output
  try{
   const protocol=installRecord(restored?.protocol.status==='draft'?restored:null)
   const scope={owner,personaId:coach,locale:lang,courseSessionId:ANALYSIS_SESSION_ID,protocolId:protocol.id}
   // Unlock only silent output in the consented tap. No microphone or
   // provider traffic until the exact private draft is saved.
   output=primeStandardVoiceOutput(scope)
   if(!await persist(flushSync)||!alive.current)return
   // A saved draft is not proof that the live transport accepted Start.
   if(!output||voiceRef.current?.startPreparedAnalysis(output,scope)!==true)setConnectionEnded(true)
  }catch{if(alive.current)setSaveState('error')}
  finally{output?.cancel();busy.current=false}
 }
 function record(turn){
  if(!recorder.current||completed.current)return false
  try{
   setSnapshot(recorder.current.append(turn))
   void persist()
   return true
  }catch{setSaveState('error');voiceRef.current?.stop();return false}
 }
 function onCoach(text,meta){
  if(meta?.interrupted||meta?.requestedSavedContext||!text?.trim())return
  field.current=analysisQuestionField(text,lang)
  record({id:crypto.randomUUID(),role:'coach',text,field:field.current,final:true})
 }
 function onClient(text,meta){
  if(meta?.source!=='speech'||meta.final!==true||!meta.turnId||!meta.encounterId)return false
  const providerLanguage=typeof meta.providerLocale==='string'?meta.providerLocale.toLowerCase().split(/[-_]/)[0]:null
  const assigned=providerLanguage&&['ru','en','es'].includes(providerLanguage)&&providerLanguage!==lang?null:analysisAnswerField(text,field.current,lang)
  return !record({id:meta.encounterId+':'+meta.turnId,role:'client',text,field:assigned,final:true})
 }
 function onConnectionBoundary(){
  // A transport interruption never finishes the analysis.
  field.current=null;setConnectionEnded(true);void persist()
 }
 function openReview(){
  voiceRef.current?.stop()
  if(!recorder.current)return
  setAnswers(provisionalAnalysisAnswers(recorder.current.state().protocol))
  setReview(true);setReviewError(false);void persist()
 }
 async function confirm(){
  if(busy.current||!recorder.current||completed.current)return
  busy.current=true;setReviewError(false);setHandoffError(false)
  const current=recorder.current
  try{
   if(current.state().protocol.status==='draft')setSnapshot(current.review(answers,true))
  }catch{setReviewError(true);busy.current=false;return}
  try{
   if(await persist()){
    const {protocol,revision}=current.state()
    // Recheck exact owner and saved revision before preparing the enquiry.
    // No CRM submission occurs here.
    const checked=await readReviewedAnalysisForHandoff({fetcher:appFetch,accountId:owner,protocol,revision})
    if(alive.current&&recorder.current===current){completed.current=true;onComplete?.(checked,{attemptId:protocol.id,revision,accountId:owner})}
   }
  }catch{if(alive.current&&recorder.current===current)setHandoffError(true)}
  finally{busy.current=false}
 }
 const protocol=snapshot?.protocol
 const turns=protocol?.turns||[]
 const clientTurns=turns.filter(turn=>turn.role==='client')
 const reviewFields=COACHING_FIELDS.filter(item=>EXPRESS_ANALYSIS_REVIEW_FIELDS.includes(item.id))
 const problems=analysisReviewProblems(answers,lang),missing=problems.length>0
 const fieldStates=protocol?analysisProtocolFields(protocol):[]
 const fieldCopy=({ru:{collected:'Собрано',reviewed:'Проверено',clarify:'Уточнить',missing:'Не заполнено',title:'Поля протокола',unassigned:'Уточните или распределите эти ответы при проверке.'},en:{collected:'Collected',reviewed:'Reviewed',clarify:'Clarify',missing:'Not filled',title:'Protocol fields',unassigned:'Check these answers and add them to the appropriate field.'},es:{collected:'Recogido',reviewed:'Revisado',clarify:'Aclarar',missing:'Sin rellenar',title:'Campos del protocolo',unassigned:'Comprueba estas respuestas y añádelas al campo correcto.'}})[lang]
 const canVoice=Boolean(protocol&&owner&&ready&&voiceConsent&&storageConsent&&voice&&saveState!=='error'&&saveState!=='idle'&&protocol.status==='draft'&&!review)
 const selection=protocol&&owner?{mode:'analysis',sessionId:protocol.id,accountId:owner,personaId:coach,locale:lang,consent:true,voiceConsent,storageConsent}:null
 return <section className={styles.panel} data-express-analysis-voice lang={lang}>
  <header><h2>{copy.title} · {copy.duration}</h2><p>{({ru:'Диалог с вашим коучем. После разговора вы сами решаете, отправлять ли запрос на письменный анализ.',en:'Conversation with your coach. After the dialogue, you decide whether to request a written review.',es:'Conversación con tu coach. Después decides si deseas solicitar una revisión escrita.'})[lang]}</p><p>{t.note}</p></header>
  {!protocol&&persona&&<div className={styles.call} data-express-analysis-coach-preview><div className={styles.portrait}><MyCoachMotionMedia personaId={coach} context="session" phase="idle"/></div><strong>{localCoachText(persona.name,lang)||coach}</strong></div>}
  {loading?<p role="status">{t.loading}</p>:loadError?null:!owner?<div><p>{t.login}</p><button type="button" disabled={loginGate.busy||!coach} onClick={()=>void loginGate.begin({id:ANALYSIS_SESSION_ID,locale:lang})}>{({ru:'Войти через Google',en:'Sign in with Google',es:'Acceder con Google'})[lang]}</button>{loginGate.error&&<p role="alert">{t.unavailable}</p>}{loginGate.open&&<ReikiJoinDialog mode="coach" locale={lang} busy={loginGate.busy} error={loginGate.error?t.unavailable:''} onGoogle={()=>void loginGate.signIn()} onDismiss={loginGate.dismiss}/>}</div>:!ready&&!protocol?<><p role="status">{t.unavailable}</p>{voice&&<button type="button" className={styles.fallback} data-express-analysis-recheck-voice onClick={()=>setLoadAttempt(n=>n+1)}>{({ru:'Проверить голосовой канал',en:'Check live voice again',es:'Comprobar la voz en directo'})[lang]}</button>}
    {caesarRelaxHref&&!restored&&<p data-caesar-relax-separate><Link href={caesarRelaxHref}>{({ru:'Открыть Express Relax с Цезарем',en:'Open Express Relax with Caesar'})[lang]}</Link>{' · '}{lang==='ru'?'Отдельная неперсональная сессия.':'A separate nonpersonal session.'}</p>}</>:null}
  {loadError&&<div role="alert"><p>{t.unavailable}</p>{!snapshot&&<button type="button" onClick={()=>setLoadAttempt(n=>n+1)}>{t.retry}</button>}</div>}
  {!snapshot&&owner&&!loading&&restored?.protocol.status==='reviewed'&&<section className={styles.review} data-express-analysis-exact-report={restored.protocol.id}><p>{resumeCopy.checked}</p>{attemptId!==null&&<dl className={styles.protocolFields}>{analysisProtocolFields(restored.protocol).filter(item=>item.value).map(item=><div key={item.id}><dt>{expressAnalysisFieldLabel(COACHING_FIELDS.find(f=>f.id===item.id),lang)}</dt><dd>{item.value}</dd></div>)}</dl>}<button type="button" data-express-analysis-open-reviewed onClick={openSavedReview}>{resumeCopy.open}</button></section>}
  {!snapshot&&owner&&!loading&&restored?.protocol.status==='draft'&&<section className={styles.review}>
   {restored.voiceBudget&&<p>{({ru:'Прошло голосового времени',en:'Elapsed voice time',es:'Tiempo de voz transcurrido'})[lang]}: {Math.floor(restored.voiceBudget.usedMs/60000)}:{String(Math.floor(restored.voiceBudget.usedMs/1000)%60).padStart(2,'0')}</p>}

   <button type="button" className={styles.fallback} data-express-analysis-review-draft onClick={openSavedDraftReview}>{t.stop}</button>
  </section>}
  {!snapshot&&owner&&ready&&!loading&&(attemptId===null||restored?.protocol.status==='draft')&&<div className={styles.consent}>
   <label><input type="checkbox" checked={voiceConsent} onChange={e=>setVoiceConsent(e.target.checked)}/>{t.voice}</label>
   <label><input type="checkbox" checked={storageConsent} onChange={e=>setStorageConsent(e.target.checked)}/>{t.store}</label>
   <button type="button" disabled={!voiceConsent||!storageConsent||busy.current} onClick={event=>void prepare(event.nativeEvent.isTrusted)}>{restored?.protocol.status==='draft'?t.resume:restored?.protocol.status==='reviewed'?resumeCopy.fresh:t.prepare}</button>
  </div>}
  {protocol&&<div>
   <div className={styles.saveStatus} role="status">{saveState==='saved'?t.saved:saveState==='saving'?t.saving:saveState==='error'?t.failed:''}</div>
   {saveState==='error'&&<button type="button" onClick={()=>void persist()}>{t.retry}</button>}
   {!review&&<div className={styles.call}>
    <div className={styles.portrait}><MyCoachMotionMedia personaId={coach} context="session" phase={['speaking','listening','thinking'].includes(phase)?phase:'idle'}/></div>
    <strong>{localCoachText(persona?.name,lang)||coach}</strong>
    <p data-analysis-elapsed>{({ru:'Время разговора',en:'Conversation time',es:'Tiempo de conversación'})[lang]}: <time>{Math.floor(elapsedSeconds/60)}:{String(elapsedSeconds%60).padStart(2,'0')}</time><br/><small>{({ru:'Таймер информационный. Продолжайте столько, сколько нужно.',en:'Informational timer. Take as much time as needed.',es:'Cronómetro informativo. Tómate el tiempo necesario.'})[lang]}</small></p>
    {connectionEnded&&<p role="status">{({ru:'Голос не запустился или связь прервалась. Нажмите запуск, чтобы продолжить эту же сессию.',en:'Voice did not start or the connection closed. Press Start to continue this same session.',es:'La voz no se inició o se interrumpió la conexión. Pulsa Iniciar para continuar esta misma sesión.'})[lang]}</p>}
    <MyCoachGeminiLive ref={voiceRef} locale={lang} personaId={coach} voiceName={voice} courseSessionId={ANALYSIS_SESSION_ID}
     expressIntro analysisSelection={selection} enabled={canVoice} canStart={canVoice&&snapshot.saved===true}
     playNoticeId="hh-analysis-voice-note" onVoiceStateChange={v=>{setPhase(v.phase);if(['speaking','listening','thinking'].includes(v.phase))setConnectionEnded(false)}}
     onInputFinal={onClient} onOutputFinal={onCoach} onUnconfirmedInput={value=>{if(typeof value==='string'&&value.trim())setUnconfirmed(old=>[...old,value.trim()].slice(-20))}} onExpressDeadline={onConnectionBoundary}/>
    <p id="hh-analysis-voice-note">{t.contact}</p>
    <button type="button" disabled={!clientTurns.length||saveState==='error'} onClick={openReview}>{t.stop}</button>
   </div>}
   <section className={styles.protocol} data-express-analysis-protocol data-course-session-id={ANALYSIS_SESSION_ID} data-attempt-id={protocol.id} data-protocol-revision={snapshot.revision}>
    <h3>{t.protocol} · {clientTurns.length}</h3>
    <h4>{fieldCopy.title}</h4>
    <dl className={styles.protocolFields}>{fieldStates.map(item=><div key={item.id} data-analysis-field={item.id} data-status={item.status}>
     <dt>{expressAnalysisFieldLabel(COACHING_FIELDS.find(f=>f.id===item.id),lang)}{item.required?' *':''}</dt>
     <dd><small>{fieldCopy[item.status]}</small>{item.value&&<p>{item.value}</p>}</dd>
    </div>)}</dl>
    {clientTurns.length>0&&<ol>{turns.map(turn=><li key={turn.id} data-role={turn.role}><strong>{turn.role==='client'?t.client:t.coach}</strong>
     {turn.role==='client'&&!turn.field&&<small>{t.unassigned}</small>}<p>{turn.text}</p></li>)}</ol>}
   </section>
   {review&&<section className={styles.review}><h3>{t.review}</h3>
    {unconfirmed.length>0&&<details><summary>{({ru:'Реплики, требующие уточнения',en:'Speech fragments to check',es:'Fragmentos por comprobar'})[lang]}</summary><p>{({ru:'Если здесь есть важные слова, внесите их сами в подходящее поле. Эти фрагменты не считаются подтверждёнными ответами.',en:'If anything here matters, add it yourself to the appropriate field. These fragments are not confirmed answers.',es:'Si algo importa, añádelo tú al campo adecuado. No son respuestas confirmadas.'})[lang]}</p>{unconfirmed.map((value,i)=><p key={i}>{value}</p>)}</details>}
    {clientTurns.some(turn=>!turn.field)&&<p>{fieldCopy.unassigned}</p>}
    {reviewFields.map(item=><label key={item.id}>{expressAnalysisFieldLabel(item,lang)}{item.required?' *':''}{problems.some(p=>p.field===item.id)&&<small role="status">{fieldCopy[problems.find(p=>p.field===item.id).reason==='missing'?'missing':'clarify']}</small>}
     <textarea rows={3} maxLength={item.max} value={answers[item.id]||''} disabled={protocol.status==='reviewed'} onChange={e=>setAnswers(value=>({...value,[item.id]:e.target.value}))}/></label>)}
    {(missing||reviewError)&&<p role="alert">{t.missing}</p>}
    {handoffError&&<p role="alert">{resumeCopy.handoff}</p>}
    <p>{copy.drawing}</p>
    <button type="button" disabled={missing||busy.current||reviewFields.some(item=>(answers[item.id]||'').length>item.max)} onClick={()=>void confirm()}>{t.confirm}</button>
    {protocol.status==='draft'&&<button type="button" onClick={()=>setReview(false)}>{t.back}</button>}
   </section>}
  </div>}
  {!snapshot&&!loading&&attemptId===null&&(lang==='es'
   ?<button type="button" className={styles.fallback} onClick={onTextFallback}>{t.fallback}</button>
   :<details data-express-analysis-written-alternative><summary>{({ru:'Другой способ',en:'Other ways to continue'})[lang]}</summary>
     <button type="button" className={styles.fallback} onClick={onTextFallback}>{t.fallback}</button>
    </details>)}
 </section>
}
