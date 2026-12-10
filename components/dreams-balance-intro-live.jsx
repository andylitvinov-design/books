'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {DREAMS_INTRO_ID,DREAMS_INTRO_TOPIC} from '@/lib/coaching/dreams-balance-intro.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {useGooglePageAction} from './use-google-page-action'
import {ReikiJoinDialog} from './reiki-join-dialog'
import MyCoachGeminiLive from './my-coach-gemini-live'
import MyCoachMotionMedia from './my-coach-motion-media'
import DreamsBalanceIntroPractice from './dreams-balance-intro-practice'
import s from './dreams-safe-place-practice.module.css'
import voiceStyles from './express-analysis-voice-panel.module.css'

const API='my-coach/dreams-intro-live'
const copy={
 ru:{back:'К коучу',free:'20 мин · бесплатно',loading:'Проверяем защищённый голосовой канал и протокол…',unavailable:'Приватный голосовой диалог пока недоступен.',login:'Войдите через Google для приватной сессии',voice:'Согласен(на) передавать речь в одобренный приватный Gemini Live для этой сессии.',store:'Согласен(на) сохранять распознанные реплики в моём защищённом кабинете.',start:'Подготовить голосовую сессию',resume:'Продолжить с места остановки',restart:'Начать заново',previous:'Незавершённая сессия с',language:'Продолжение возможно на исходном языке сессии.',busy:'Дождитесь освобождения предыдущего соединения и обновите протокол.',ready:'Нажмите кнопку голосового диалога. Микрофон включится только после вашего действия.',remaining:'Осталось голосового времени',stop:'Остановить и проверить протокол',refresh:'Обновить протокол',review:'Проверить и сохранить завершённую сессию',protocol:'Колесо баланса · проверенные ответы',incomplete:'Сессия ещё не завершена. Можно продолжить разговор и уточнить незаполненные пункты.',saved:'Голосовая сессия сохранена и проверена. На портрете коуча доступна программа Pro: Dreams Coaching.',error:'Не удалось подтвердить действие. Обновите протокол и повторите попытку.',text:'Самостоятельный текстовый вариант (не засчитывается как голосовая сессия)',unfilled:'Нет подтверждённого ответа',consent:'Подтверждаю сохранение проверенной завершённой сессии'},
 en:{back:'Back to coach',free:'20 min · Free',loading:'Checking private voice access and protocol…',unavailable:'Protected live voice is not available yet.',login:'Sign in with Google for a private session',voice:'I consent to sending my speech to the approved private Gemini Live service for this session.',store:'I consent to storing recognized turns in my protected account.',start:'Prepare voice session',resume:'Continue where we stopped',restart:'Start over',previous:'Unfinished session with',language:'Continue in the original session language.',busy:'Wait for the previous connection to close, then refresh the protocol.',ready:'Press the voice control. The microphone only starts after your action.',remaining:'Voice time remaining',stop:'Stop and check protocol',refresh:'Refresh protocol',review:'Review and save completed session',protocol:'Life balance · verified answers',incomplete:'The session is not complete. Continue the conversation to clarify missing points.',saved:'Your voice session has been saved and verified. Pro: Dreams Coaching is available on the coach portrait.',error:'Could not verify the action. Refresh the protocol and try again.',text:'Optional self-guided text (does not count as a voice session)',unfilled:'No confirmed answer',consent:'I confirm saving this reviewed completed session'},
 es:{back:'Volver al coach',free:'20 min · Gratis',loading:'Comprobando el canal de voz privado y el protocolo…',unavailable:'El diálogo privado por voz aún no está disponible.',login:'Acceder con Google para una sesión privada',voice:'Acepto enviar mi voz al servicio privado Gemini Live aprobado para esta sesión.',store:'Acepto guardar las intervenciones reconocidas en mi cuenta protegida.',start:'Preparar sesión por voz',resume:'Continuar desde donde paramos',restart:'Empezar de nuevo',previous:'Sesión pendiente con',language:'Continúa en el idioma original de la sesión.',busy:'Espera el cierre de la conexión anterior y actualiza el protocolo.',ready:'Pulsa el control de voz. El micrófono solo se activa con tu acción.',remaining:'Tiempo de voz restante',stop:'Detener y revisar el protocolo',refresh:'Actualizar protocolo',review:'Revisar y guardar la sesión completada',protocol:'Equilibrio vital · respuestas verificadas',incomplete:'La sesión aún no está completa. Puedes continuar el diálogo para aclarar los puntos pendientes.',saved:'Tu sesión de voz se ha guardado y verificado. Pro: Dreams Coaching está disponible en el retrato del coach.',error:'No se pudo verificar la acción. Actualiza el protocolo e inténtalo de nuevo.',text:'Texto autónomo opcional (no cuenta como sesión de voz)',unfilled:'Sin respuesta confirmada',consent:'Confirmo guardar esta sesión completada y revisada'}
}
const labelCoach=(id,locale)=>localCoachText(getCoachPersona(id)?.name,locale)||id
const matches=(v)=>v?.schema==='HH_DREAMS_INTRO_LIVE_V1'
export default function DreamsBalanceIntroLive({locale,coachId}){
 const t=copy[locale],voice=lockedCoachSessionVoice(coachId,locale),name=labelCoach(coachId,locale)
 const [owner,setOwner]=useState(null),[loading,setLoading]=useState(true),[ready,setReady]=useState(false)
 const [draft,setDraft]=useState(null),[record,setRecord]=useState(null),[reviewed,setReviewed]=useState(null)
 const [voiceConsent,setVoiceConsent]=useState(false),[storageConsent,setStorageConsent]=useState(false),[reviewConsent,setReviewConsent]=useState(false)
 const [working,setWorking]=useState(false),[error,setError]=useState(false),[phase,setPhase]=useState('idle'),[textMode,setTextMode]=useState(false)
 const voiceRef=useRef(null),mounted=useRef(true),lock=useRef(false),generation=useRef(0)
 const back='/'+locale+'/coaching/sessions?coach='+encodeURIComponent(coachId)
 const gate=useGooglePageAction({locale,continuation:'my-coach-action',kind:'coach-topic',onAuthorized:()=>window.location.reload()})
 const read=useCallback(async (accountId,id=null,signal)=>{
  const v=await appFetch(API+(id?'?id='+encodeURIComponent(id):''),undefined,'GET',{accountId,signal})
  if(!matches(v))throw Error('DREAMS_READ_UNCONFIRMED')
  return v
 },[])
 useEffect(()=>{
  const controller=new AbortController()
  mounted.current=true;setLoading(true)
  void (async()=>{
   try{
    const profile=await appFetch('bootstrap?view=portrait',undefined,'GET',{signal:controller.signal})
    if(controller.signal.aborted)return
    const account=profile?.account?.id
    if(!account)throw Error('ACCOUNT_REQUIRED')
    setOwner(account)
    const v=await read(account,null,controller.signal)
    if(!controller.signal.aborted){setReady(v.ready===true);setDraft(v.draft??null);setReviewed(v.reviewed??null);if(v.draft?.readyToSave)setRecord(v.draft)}
   }catch(e){if(!controller.signal.aborted&&e?.status!==401)setError(true)}
   finally{if(!controller.signal.aborted)setLoading(false)}
  })()
  return()=>{mounted.current=false;controller.abort();generation.current++;voiceRef.current?.stop()}
 },[read,locale,coachId])
 const refresh=useCallback(async(id=null)=>{
  if(!owner)return
  const ticket=++generation.current
  try{
   const v=await read(owner,id)
   if(!mounted.current||ticket!==generation.current)return
   setReady(v.ready===true)
   if(id){setRecord(v.record);if(v.record?.status==='reviewed')setReviewed(v.record)}
   else{setDraft(v.draft??null);setReviewed(v.reviewed??null);if(v.draft?.readyToSave)setRecord(v.draft)}
   setError(false)
  }catch{if(mounted.current&&ticket===generation.current)setError(true)}
 },[owner,read])
 async function prepare(mode){
  if(!owner||!ready||!voice||!voiceConsent||!storageConsent||lock.current)return
  lock.current=true;setWorking(true);setError(false)
  const ticket=++generation.current
  try{
   const v=await appFetch(API,{action:'prepare',personaId:coachId,locale,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,mode,previousId:draft?.id??null,previousRevision:draft?.revision??null,voiceConsent:true,storageConsent:true},'POST',{accountId:owner})
   if(!matches(v)||v.record?.personaId!==coachId||v.record?.locale!==locale||v.record?.status!=='draft')throw Error('DREAMS_PREPARE_UNCONFIRMED')
   if(mounted.current&&ticket===generation.current){setRecord(v.record);setDraft(v.record)}
  }catch{if(mounted.current)setError(true)}
  finally{lock.current=false;if(mounted.current)setWorking(false)}
 }
 const active=!['idle','paused'].includes(phase)
 useEffect(()=>{
  if(!owner||!record?.id||!active)return
  const timer=setInterval(()=>void refresh(record.id),5000)
  return()=>clearInterval(timer)
 },[owner,record?.id,active,refresh])
 useEffect(()=>{
  // Do not remove the audio component while its final answer is playing.
  // Once the shared voice engine returns to listening, the server-confirmed
  // closing sequence can open the review without another spoken question.
  if(record?.readyToSave&&phase==='listening'){voiceRef.current?.stop();setPhase('idle');void refresh(record.id)}
 },[record?.readyToSave,record?.id,phase,refresh])
 function stopAndCheck(){voiceRef.current?.stop();setPhase('idle');void refresh(record?.id??null)}
 async function save(){
  if(!owner||!record||record.busy||!record.readyToSave||active||!reviewConsent||lock.current)return
  lock.current=true;setWorking(true);setError(false)
  const ticket=++generation.current
  try{
   const v=await appFetch(API,{action:'review',id:record.id,revision:record.revision,consent:true},'POST',{accountId:owner})
   if(!matches(v)||v.saved!==true||v.record?.id!==record.id||v.record?.status!=='reviewed')throw Error('DREAMS_SAVE_UNCONFIRMED')
   const checked=await read(owner,record.id)
   if(checked.record?.id!==record.id||checked.record?.status!=='reviewed'||!checked.record.readyToSave)throw Error('DREAMS_SAVE_UNCONFIRMED')
   if(mounted.current&&ticket===generation.current){setReviewed(checked.record);setRecord(checked.record)}
  }catch{if(mounted.current)setError(true)}
  finally{lock.current=false;if(mounted.current)setWorking(false)}
 }
 const current=reviewed||record||draft
 const voiceEnabled=Boolean(ready&&owner&&voice&&locale!=='es'&&record?.status==='draft'&&record.personaId===coachId&&record.locale===locale&&voiceConsent&&storageConsent&&!working)
 const canVoice=voiceEnabled&&record.remainingMs>0&&!record.readyToSave&&!record.busy
 const selection=record&&owner?{mode:'dreams',sessionId:record.id,accountId:owner,personaId:coachId,locale,consent:true,voiceConsent,storageConsent}:null
 if(textMode)return <DreamsBalanceIntroPractice locale={locale} coachId={coachId}/>
 return <main className={s.page} lang={locale} data-dreams-intro-live>
  <header className={s.hero}><a href={back} onClick={()=>voiceRef.current?.stop()}>{t.back}</a><small>{t.free} · {name}</small><h1>{DREAMS_INTRO_TOPIC.title[locale]}</h1></header>
  <section className={s.panel}>
   {loading?<p role="status">{t.loading}</p>:!owner?<><button disabled={gate.busy} onClick={()=>void gate.begin({id:DREAMS_INTRO_ID,locale})}>{t.login}</button>{gate.error&&<p role="alert">{t.error}</p>}{gate.open&&<ReikiJoinDialog mode="coach" locale={locale} busy={gate.busy} error={gate.error?t.error:''} onGoogle={()=>void gate.signIn()} onDismiss={gate.dismiss}/>}</>:reviewed?<p role="status" data-dreams-live-reviewed>{t.saved}</p>:!record?<>
    {!ready||!voice||locale==='es'?<p role="status">{t.unavailable}</p>:<>
     {draft&&<p>{t.previous} {labelCoach(draft.personaId,locale)} · {draft.locale.toUpperCase()}</p>}
     <label className={s.check}><input type="checkbox" checked={voiceConsent} onChange={e=>setVoiceConsent(e.target.checked)}/>{t.voice}</label>
     <label className={s.check}><input type="checkbox" checked={storageConsent} onChange={e=>setStorageConsent(e.target.checked)}/>{t.store}</label>
     {draft&&draft.locale!==locale&&<p>{t.language}</p>}
     {draft?.busy&&<p role="status">{t.busy}</p>}
     {draft?<><button disabled={working||!voiceConsent||!storageConsent||draft.busy||draft.locale!==locale} onClick={()=>void prepare('continue')}>{t.resume}</button><button className={s.secondary} disabled={working||!voiceConsent||!storageConsent||draft.busy||draft.readyToSave} onClick={()=>void prepare('restart')}>{t.restart}</button></>:<button disabled={working||!voiceConsent||!storageConsent} onClick={()=>void prepare('start')}>{t.start}</button>}
    </>}
   </>:<>
    {(!record.readyToSave||active)&&<>
     <div className={voiceStyles.portrait}><MyCoachMotionMedia personaId={coachId} context="session" phase={['speaking','listening','thinking'].includes(phase)?phase:'idle'}/></div>
     <p id="hh-dreams-voice-note">{ready?t.ready:t.unavailable}</p>
     <MyCoachGeminiLive ref={voiceRef} locale={locale} personaId={coachId} voiceName={voice} courseSessionId={DREAMS_INTRO_ID}
      expressIntro analysisSelection={selection} enabled={voiceEnabled} canStart={canVoice} playNoticeId="hh-dreams-voice-note"
      onVoiceStateChange={v=>{setPhase(v.phase);if(v.phase==='idle'||v.phase==='paused')void refresh(record.id)}} onExpressDeadline={()=>void refresh(record.id)}/>
     <button className={s.secondary} onClick={stopAndCheck}>{t.stop}</button>
     {record.busy&&!active&&<p role="status">{t.busy}</p>}
    </>}
    {!record.readyToSave&&!active&&<p>{t.incomplete}</p>}
    {record.readyToSave&&!active&&<><label className={s.check}><input type="checkbox" checked={reviewConsent} onChange={e=>setReviewConsent(e.target.checked)}/>{t.consent}</label><button disabled={!reviewConsent||working||record.busy} onClick={()=>void save()}>{t.review}</button></>}
   </>}
   {owner&&!loading&&!active&&<button className={s.secondary} disabled={working} onClick={()=>void refresh(record?.id??null)}>{t.refresh}</button>}
   {error&&<p role="alert">{t.error}</p>}
   {current&&<><p>{t.remaining}: {Math.ceil(current.remainingMs/60000)} min</p><h2>{t.protocol}</h2><dl>{current.rows.map(row=><div key={row.id}><dt>{row.label}</dt><dd>{row.status==='confirmed'?(row.current??row.quote):t.unfilled}</dd></div>)}</dl></>}
   {!active&&!record&&!reviewed&&!draft&&<button className={s.secondary} onClick={()=>setTextMode(true)}>{t.text}</button>}
  </section>
 </main>
}
