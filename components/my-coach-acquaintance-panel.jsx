'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {acquaintanceScenario,acquaintanceStageAt} from '@/lib/coaching/coach-acquaintance.mjs'
import AcquaintanceProtocol from './my-coach-acquaintance-protocol'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from './my-coach-acquaintance.module.css'
import AcquaintanceVoice from './my-coach-acquaintance-voice'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
const copy={
 en:{title:'Let’s chat (3 min)',loading:'Checking private conversation availability…',unavailable:'Gemini Live is currently unavailable for private introductions.',agree:'I agree to this short AI conversation with the stated provider.',save:'I agree to keep this encounter privately in my account for review.',reuse:'Use my approved acquaintance profile in this conversation.',start:'Start conversation',send:'Send',end:'End and review',back:'Back to coach',review:'Review what may be saved for all AI coaches',confirm:'I confirm the selected statements and allow them in my shared coach profile.',saveReview:'Save selected statements',discard:'Finish without adding statements',error:'The request could not be completed. Check your connection or reload the current encounter.',replyError:'The coach could not respond to this turn. Your submitted words remain in this private encounter.',reload:'Reload encounter',remaining:'Time remaining',input:'Your message',known:'Previously confirmed',privacy:'With your permission, Gemini Live processes your messages, voice input and the profile information you choose to share.',delete:'Delete acquaintance profile',deleteConfirm:'Delete your entire acquaintance profile and current encounter?',profileSaved:'Profile updated.',resumed:'You have returned to your unfinished introduction with this coach.',protocol:'Session protocol',stage:'Stage',answerStatus:'Answer check',needsClarification:'Needs clarification',unresolved:'Not confirmed',needsReview:'Awaiting your review',confirmed:'Confirmed by you',notShared:'Kept in this session only',skipped:'Skipped by you',notExplored:'Not recorded as an answer',sessionHistory:'Previous acquaintance sessions',memoryRequired:'Before we begin, choose how your private profile may be stored and used.',memoryOptIn:'Store the profile in my encrypted private account.',sensitiveOptIn:'Allow the AI memory to include the personal and emotional details I explicitly approve.',thirdPartyOptIn:'Allow Gemini Live to process my messages and the profile details I approve.',enablePrivacy:'Save privacy choices',tts:'Hear Gemini Live answers in this coach’s voice.'},
 ru:{title:'Поговорим! (3 минуты)',loading:'Проверяем доступность приватного разговора…',unavailable:'Gemini Live сейчас недоступен для приватного знакомства.',agree:'Я согласен на короткий разговор с AI и указанным провайдером.',save:'Я согласен сохранить этот разговор приватно в моём аккаунте для сверки.',reuse:'Использовать мой подтверждённый профиль знакомства в этом разговоре.',start:'Начать разговор',send:'Отправить',end:'Завершить и сверить',back:'К коучу',review:'Проверьте, какие сведения можно сохранить для всех AI-коучей',confirm:'Подтверждаю выбранные сведения и разрешаю использовать их в общем профиле коучей.',saveReview:'Сохранить выбранное',discard:'Завершить без добавления сведений',error:'Запрос не выполнен. Проверьте соединение или восстановите текущий разговор.',replyError:'Коуч не смог ответить. Ваши отправленные слова остались в приватном разговоре.',reload:'Восстановить разговор',remaining:'Осталось',input:'Ваше сообщение',known:'Уже подтверждено',privacy:'С вашего согласия Gemini Live обрабатывает сообщения, голосовые реплики и сведения из профиля, которыми вы решили поделиться.',delete:'Удалить профиль знакомства',deleteConfirm:'Удалить весь профиль знакомства и текущий разговор?',profileSaved:'Профиль обновлён.',resumed:'Вы вернулись к незавершённому знакомству с этим коучем.',protocol:'Протокол сессии',stage:'Стадия',answerStatus:'Проверка ответа',needsClarification:'Нужно уточнить',unresolved:'Не подтверждено',needsReview:'Ждёт вашей сверки',confirmed:'Подтверждено вами',notShared:'Оставлено только в этой сессии',skipped:'Вы пропустили вопрос',notExplored:'Не записано как ответ',sessionHistory:'Предыдущие знакомства',memoryRequired:'Перед началом выберите, как хранить ваш личный профиль и как его можно использовать.',memoryOptIn:'Хранить профиль в моём зашифрованном личном аккаунте.',sensitiveOptIn:'Разрешить включать в AI-память личные и эмоциональные сведения, которые я отдельно подтвержу.',thirdPartyOptIn:'Разрешить Gemini Live обработку моих сообщений и одобренных сведений профиля.',enablePrivacy:'Сохранить настройки конфиденциальности',tts:'Озвучивать ответы Gemini Live голосом выбранного коуча.'},
 es:{title:'Hablemos (3 min)',loading:'Comprobando conversación privada…',unavailable:'Gemini Live no está disponible para presentaciones privadas en este momento.',agree:'Acepto esta breve conversación de IA con el proveedor indicado.',save:'Acepto guardar esta conversación en privado para revisarla.',reuse:'Usar mi perfil aprobado en esta conversación.',start:'Comenzar',send:'Enviar',end:'Terminar y revisar',back:'Volver al coach',review:'Revisa qué datos pueden guardarse para todos los coaches de IA',confirm:'Confirmo los datos seleccionados y permito su uso en mi perfil compartido de coaches.',saveReview:'Guardar selección',discard:'Terminar sin añadir datos',error:'No se completó la solicitud. Comprueba la conexión o recupera la conversación.',replyError:'El coach no pudo responder. Tus palabras enviadas siguen en la conversación privada.',reload:'Recuperar conversación',remaining:'Tiempo restante',input:'Tu mensaje',known:'Datos confirmados',privacy:'Con tu permiso, Gemini Live procesa los mensajes, las intervenciones de voz y la información del perfil que decidas compartir.',delete:'Eliminar perfil',deleteConfirm:'¿Eliminar todo el perfil y la conversación actual?',profileSaved:'Perfil actualizado.',resumed:'Has vuelto a tu presentación pendiente con este coach.',protocol:'Protocolo de la sesión',stage:'Etapa',answerStatus:'Verificación de respuesta',needsClarification:'Necesita aclaración',unresolved:'No confirmado',needsReview:'Pendiente de tu revisión',confirmed:'Confirmado por ti',notShared:'Se conserva solo en esta sesión',skipped:'Pregunta omitida por ti',notExplored:'No se registra como respuesta',sessionHistory:'Presentaciones anteriores',memoryRequired:'Antes de empezar, elige cómo guardar tu perfil privado y cómo se puede utilizar.',memoryOptIn:'Guardar el perfil en mi cuenta privada cifrada.',sensitiveOptIn:'Permitir que la memoria de IA incluya los detalles personales y emocionales que yo apruebe expresamente.',thirdPartyOptIn:'Permitir que Gemini Live procese mis mensajes y los datos del perfil que autorizo.',enablePrivacy:'Guardar preferencias de privacidad',tts:'Escuchar las respuestas de Gemini Live con la voz de este coach.'}
}
const extra={
 en:{thanks:'Thank you for talking with me.',reflect:'We talked about what matters to you. In your words',profile:'Shared profile',discussed:'confirmed fields',you:'You',coach:'Coach',dialogue:'Conversation',draft:'In progress',textVoice:'Coach replies appear as text in this language.',changed:'This encounter changed. Review the latest answers before saving.',consentChanged:'Your privacy choices have changed. Check them before continuing.',nothing:'Review complete.',activeReview:'Confirm and continue'},
 ru:{thanks:'Спасибо за разговор.',reflect:'Мы поговорили о том, что вам важно. Вот ваши слова',profile:'Общий профиль',discussed:'подтверждённых полей',you:'Вы',coach:'Коуч',dialogue:'Разговор',draft:'В процессе',textVoice:'На этом языке ответы коуча доступны в тексте.',changed:'Встреча обновилась. Проверьте актуальные ответы перед сохранением.',consentChanged:'Настройки конфиденциальности изменились. Проверьте их перед продолжением.',nothing:'Сверка завершена.',activeReview:'Подтвердить и продолжить'},
 es:{thanks:'Gracias por esta conversación.',reflect:'Hablamos de lo que te importa. En tus palabras',profile:'Perfil compartido',discussed:'campos confirmados',you:'Tú',coach:'Coach',dialogue:'Conversación',draft:'En curso',textVoice:'Las respuestas del coach aparecen por escrito en este idioma.',changed:'La sesión cambió. Revisa las respuestas actuales antes de guardar.',consentChanged:'Tus preferencias de privacidad han cambiado. Revísalas antes de continuar.',nothing:'Revisión finalizada.',activeReview:'Confirmar y continuar'}
}
export default function MyCoachAcquaintancePanel({accountId,personaId,locale='en',onClose}){
 const l=copy[locale]?locale:'en',t=copy[l]
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[accepted,setAccepted]=useState(false),[privateSave,setPrivateSave]=useState(false),[reuseProfile,setReuseProfile]=useState(false),[draft,setDraft]=useState(''),[now,setNow]=useState(Date.now()),[review,setReview]=useState(false),[selected,setSelected]=useState([]),[share,setShare]=useState(false),[done,setDone]=useState(false),[ttsConsent,setTtsConsent]=useState(false),[consentChoice,setConsentChoice]=useState({memory_enabled:false,sensitive_enabled:false,third_party_inference_enabled:false})
 const lock=useRef(false),active=useRef(true),loadGeneration=useRef(0),writeGeneration=useRef(0)
 const [consentVerified,setConsentVerified]=useState(false)
 const operation=useRef(null),voice=useRef(null)
 const [corrections,setCorrections]=useState({})
 const [voiceActive,setVoiceActive]=useState(false)
 const correctionLabel={en:'Correct your wording',ru:'Уточните формулировку',es:'Corrige tus palabras'}[l]
 const heading=useRef(null)
 const u=extra[l]
 const endpoint='my-coach/acquaintance'
 const scenario=useMemo(()=>acquaintanceScenario(l),[l]),q=scenario.questions
 const fieldLabel=id=>q.find(x=>x.field===id)?.question||id
 function apply(value){
  if(active.current){const {audio,...snapshot}=value;setData(prev=>({...prev,...snapshot}))}
 }
 async function load(){
  const generation=++loadGeneration.current,atWrite=writeGeneration.current
  setConsentVerified(false);setError('')
  try{
   const value=await appFetch(endpoint,null,'GET',{accountId})
   if(active.current&&generation===loadGeneration.current){
    if(atWrite!==writeGeneration.current){await load();return}
    setData(value);setConsentVerified(true)
   }
  }catch(failure){if(active.current&&generation===loadGeneration.current&&!changedAccount(failure))setError(t.error)}
 }
 function changedAccount(failure){
  if(failure.status!==401&&failure.code!=='ACCOUNT_CHANGED')return false
  setData(null);setDraft('')
  window.location.reload()
  return true
 }
 useEffect(()=>{
  active.current=true;heading.current?.focus();void load()
  const refresh=()=>{
   if(document.visibilityState==='visible')void load();else{loadGeneration.current++;setConsentVerified(false)}
  }
  document.addEventListener('visibilitychange',refresh)
  return ()=>{active.current=false;loadGeneration.current++;document.removeEventListener('visibilitychange',refresh)}
 },[accountId])
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(timer)},[])
 useEffect(()=>{if(data?.memoryConsent)setConsentChoice({memory_enabled:data.memoryConsent.memory_enabled===true,sensitive_enabled:data.memoryConsent.sensitive_enabled===true,third_party_inference_enabled:data.memoryConsent.third_party_inference_enabled===true})},[data?.memoryConsent?.revision])
 const encounter=data?.encounter,remaining=encounter?Math.max(0,Math.ceil((encounter.deadlineAt-now)/1000)):180
 // A return may catch a turn submitted by the previous screen before the coach has replied.
 useEffect(()=>{
  if(!encounter?.pending||busy)return
  const timer=setTimeout(()=>{if(document.visibilityState==='visible')void load()},2500)
  return ()=>clearTimeout(timer)
 },[encounter,busy])
 const complete=encounter?.reviewed===true
 const memoryReady=data?.memoryConsent?.memory_enabled===true&&data?.memoryConsent?.sensitive_enabled===true&&data?.memoryConsent?.third_party_inference_enabled===true
 const providerReady=data?.provider==='gemini_live'&&data?.available===true
 const sessionConsent=consentVerified&&memoryReady&&encounter?.consentRevision===data?.memoryConsent?.revision&&encounter?.policyVersion===data?.policy?.version
 const restricted=Boolean(encounter&&consentVerified&&(!sessionConsent||!providerReady))
 const reviewing=Boolean(encounter&&!complete&&(restricted||review||remaining<=35||encounter.phase==='ended'||encounter.phase==='review'))
 const live=Boolean(encounter&&!complete&&!reviewing&&remaining>0&&sessionConsent&&providerReady)
 const startedAt=encounter?encounter.deadlineAt-scenario.maxSeconds*1000:null
 const activeStage=reviewing?'review':encounter?acquaintanceStageAt(startedAt,Math.max(now,startedAt),encounter.scenarioVersion).id:null
 const coachName=id=>localCoachText(getCoachPersona(id)?.name,l)
 const shownPersona=encounter&&!complete?encounter.personaId:personaId
 const lockedVoice=lockedCoachSessionVoice(shownPersona,encounter&&!complete?encounter.locale:l)
 const poster=({genie:'genie-photo.webp',harry:'harry-soft-still.webp',caesar:'caesar-emblem.svg'})[shownPersona]||shownPersona+'-still.webp'
 function operationId(body){
  const signature=JSON.stringify(body)
  if(operation.current?.signature!==signature)operation.current={signature,id:crypto.randomUUID()}
  return operation.current.id
 }
 function clearChoices(){setSelected([]);setShare(false);setCorrections({})}
 async function action(body,signal){
  if(lock.current)return
  lock.current=true;setBusy(true);setError('')
  try{
   // Each deliberate audio retry reserves a new provider call without starting another encounter.
   const voicePrompt=body.action==='voice_open'
   const payload=body.action==='delete'?body:{...body,operationId:voicePrompt?crypto.randomUUID():operationId(body)}
   const value=await appFetch(endpoint,payload,'POST',{accountId,signal})
   if(voicePrompt){
    if(!active.current||signal?.aborted)return null
    if(value?.provider!=='gemini_live'||value.encounterId!==body.encounterId||value.revision!==body.revision)throw Error('VOICE_SCOPE_CHANGED')
    return value
   }
   if(active.current){
    writeGeneration.current++;apply(value);operation.current=null
    if(value.replyUnavailable)setError(value.statusMessage||t.replyError)
    if(value.reviewed||value.encounter?.reviewed){
     setDone(true);setReview(false);clearChoices();setTtsConsent(false);setAccepted(false);setPrivateSave(false);setReuseProfile(false)
    }else if(body.action==='confirm')clearChoices()
    if(value.deleted){setData(null);setDone(false);setReview(false);clearChoices();setTtsConsent(false);await load()}
   }
   return value
  }catch(failure){
   if(signal?.aborted){
    // A submitted turn can still commit after its browser request was cancelled.
    if(active.current&&body.action==='turn'&&document.visibilityState==='visible')await load()
    return null
   }
   if(active.current){
    if(changedAccount(failure))return null
    if(failure.status===403||failure.status===409){
     clearChoices();setTtsConsent(false);setAccepted(false);setPrivateSave(false);setReuseProfile(false)
     if(failure.status===403){setData(null);setDraft('')}
     const resumeExisting=body.action==='start'&&failure.status===409&&
      ['MY_COACH_ACQUAINTANCE_ACTIVE','MY_COACH_ACQUAINTANCE_REVIEW_REQUIRED'].includes(failure.code)
     await load()
     if(!resumeExisting)setError(failure.status===403?u.consentChanged:u.changed)
    }else setError(t.error)
   }
   return null
  }finally{lock.current=false;if(active.current)setBusy(false)}
 }
 function start(){setReview(false);setDone(false);clearChoices();return action({action:'start',personaId,locale:l,accepted,privateSave,reuseProfile,policyVersion:data?.policy?.version})}
 const fresh=!encounter||complete
 const canStart=providerReady&&memoryReady&&consentVerified&&accepted&&privateSave
 const voiceSupported=providerReady&&data.speechAvailable&&Boolean(lockedVoice)
 async function openVoice(stillWanted,signal){
  const ready=fresh?canStart:live&&!encounter.pending
  if(!ready||!stillWanted()||!voiceSupported||busy)return null
  const target=fresh?(await start())?.encounter:encounter
  if(!target||!stillWanted()||signal.aborted||Date.now()>=target.deadlineAt-35000)return null
  const result=await action({action:'voice_open',encounterId:target.id,revision:target.revision},signal)
  return result?{...result,voiceDeadlineAt:target.deadlineAt-35000}:null
 }
 async function saveConsent(){
  if(!data?.memoryConsent||!Object.values(consentChoice).every(Boolean))return
  if(lock.current)return
  lock.current=true;setBusy(true);setError('')
  try{
   const result=await appFetch(endpoint,{action:'consent',operationId:crypto.randomUUID(),expectedRevision:data.memoryConsent.revision,values:consentChoice},'POST',{accountId})
   if(result?.settings){apply({memoryConsent:result.settings,memoryEnabled:result.settings.memory_enabled===true,inferenceAllowed:result.settings.memory_enabled===true&&result.settings.sensitive_enabled===true&&result.settings.third_party_inference_enabled===true})}
   await load()
  }catch(failure){if(active.current&&!changedAccount(failure))setError(t.error)}finally{lock.current=false;if(active.current)setBusy(false)}
 }
 async function turn(content,signal){
  if(!live||busy||encounter.pending||Date.now()>=encounter.deadlineAt-(scenario.maxSeconds-scenario.closeSeconds)*1000)return null
  const result=await action({action:'turn',encounterId:encounter.id,revision:encounter.revision,...content},signal)
  if(result&&content.message)setDraft(previous=>previous.trim()===content.message?'':previous)
  return result
 }
 async function send(){
  const message=draft.trim()
  if(!message)return
  if(voice.current)await voice.current.sendText(message)
  else await turn({message})
 }
 function finish(approvedFields,close=true){
  const corrected=Object.fromEntries((encounter.candidates||[]).filter(row=>close&&approvedFields.includes(row.field)&&
   Object.hasOwn(corrections,row.turnId)&&corrections[row.turnId].trim()!==row.value).map(row=>[row.field,corrections[row.turnId].trim()]))
  void action({...(Object.keys(corrected).length?{corrections:corrected}:{}),action:close?'review':'confirm',encounterId:encounter.id,revision:encounter.revision,profileRevision:data.profileRevision,approvedFields,shareApproved:approvedFields.length>0})
 }
 const currentAnswers=new Map((encounter?.protocol?.answers||[]).map(row=>[row.field,row]))
 const highlights=[...currentAnswers.values()].filter(row=>['needs_review','confirmed_by_client'].includes(row.status)&&row.evidenceQuote).slice(-2)
 const voiceChoice=voiceSupported&&<label><input type="checkbox" disabled={busy||voiceActive} checked={ttsConsent} onChange={e=>setTtsConsent(e.target.checked)}/> {t.tts}</label>
 const approvedFields=(encounter?.candidates||[]).filter(row=>selected.includes(row.turnId)).map(row=>row.field)
 const emptyCorrection=reviewing&&(encounter?.candidates||[]).some(row=>selected.includes(row.turnId)&&
  Object.hasOwn(corrections,row.turnId)&&!corrections[row.turnId].trim())
 return <section data-my-coach-acquaintance lang={l} className={styles.panel}>
  <header className={styles.header}><img src={'/images/holistic-house/my-coach-motion/'+poster} width="48" height="48" alt=""/><div><strong>{coachName(shownPersona)}</strong><h2 ref={heading} tabIndex={-1}>{t.title}</h2></div><button type="button" onClick={onClose}>{t.back}</button></header>
  {!data&&!error&&<p role="status">{t.loading}</p>}
  {error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={load}>{t.reload}</button></p>}
  {data&&!providerReady&&<p role="status">{t.unavailable}</p>}

  {providerReady&&<p>{data.policy?.notices?.[l]||t.privacy}</p>}
  {data?.memoryEnabled&&<label className={styles.progress}>{u.profile} · {data.profile?.length||0}/{q.length} {u.discussed}<progress max={q.length} value={data.profile?.length||0}/></label>}
  {data?.profile?.length>0&&<details><summary>{t.known}</summary><dl>{data.profile.map(row=><div key={row.id}><dt>{fieldLabel(row.id)}</dt><dd>{row.value}</dd></div>)}</dl></details>}
  {providerReady&&(!encounter||complete)&&<div style={{display:'grid',gap:10}}>
   {done&&complete&&<p role="status">{data.saved?t.profileSaved:u.nothing}</p>}
   {!memoryReady?<div style={{display:'grid',gap:8}}>
    <p>{t.memoryRequired}</p>
    <label><input type="checkbox" checked={consentChoice.memory_enabled} onChange={e=>setConsentChoice(v=>({...v,memory_enabled:e.target.checked}))}/> {t.memoryOptIn}</label>
    <label><input type="checkbox" checked={consentChoice.sensitive_enabled} onChange={e=>setConsentChoice(v=>({...v,sensitive_enabled:e.target.checked}))}/> {t.sensitiveOptIn}</label>
    <label><input type="checkbox" checked={consentChoice.third_party_inference_enabled} onChange={e=>setConsentChoice(v=>({...v,third_party_inference_enabled:e.target.checked}))}/> {t.thirdPartyOptIn}</label>
    <button type="button" disabled={busy||!Object.values(consentChoice).every(Boolean)} onClick={saveConsent}>{t.enablePrivacy}</button>
   </div>:<>
   <label><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> {t.agree}</label>
   <label><input type="checkbox" checked={privateSave} onChange={e=>setPrivateSave(e.target.checked)}/> {t.save}</label>
   <label><input type="checkbox" checked={reuseProfile} onChange={e=>setReuseProfile(e.target.checked)}/> {t.reuse}</label>
   </>}
  </div>}
  {voiceSupported&&memoryReady&&((fresh&&consentVerified)||live)&&
   <AcquaintanceVoice ref={voice} locale={l} encounterId={fresh?null:encounter.id} allowed={fresh?canStart:live}
    busy={busy||(!fresh&&encounter.pending)} playbackApproved={ttsConsent} deadlineAt={fresh?Infinity:encounter.deadlineAt-35000}
    onActiveChange={setVoiceActive} onOpen={openVoice} onTurn={turn}/>}
  {fresh&&providerReady&&memoryReady&&<button type="button" disabled={busy||voiceActive||!canStart} onClick={start}>
   {voiceSupported?({en:'Start by text',ru:'Начать в тексте',es:'Comenzar por escrito'})[l]:t.start}</button>}
  {complete&&encounter?.protocol&&<>
   <AcquaintanceProtocol protocol={encounter.protocol} locale={l} reviewed={encounter.reviewed} turns={encounter.turns} title={t.protocol}/>
   <details><summary>{u.dialogue}</summary>{encounter.turns?.map(turn=><p key={turn.id}><strong>{turn.role==='assistant'?u.coach:u.you}</strong> {turn.content}</p>)}</details>
  </>}
  {data?.sessions?.length>0&&<details>
   <summary>{t.sessionHistory} ({data.sessions.length})</summary>
   {data.sessions.map(session=><details key={session.id}>
    <summary>{coachName(session.personaId)} · {new Date(session.startedAt).toLocaleString(l)} · {session.reviewed?'✓':u.draft}</summary>
    <AcquaintanceProtocol protocol={session.protocol} locale={l} reviewed={session.reviewed} turns={session.turns} title={t.protocol}/>
   </details>)}
  </details>}
  {encounter&&!complete&&<><p role="timer">{t.remaining}: {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</p>
   {encounter.personaId!==personaId&&<p role="status">{t.resumed}</p>}
   <AcquaintanceProtocol protocol={encounter.protocol} locale={l} activeStage={activeStage} turns={encounter.turns} title={t.protocol}/>
   <div aria-live="polite" lang={encounter.locale} style={{display:'grid',gap:8,maxHeight:'44vh',overflowY:'auto'}}>{encounter.turns?.map(turn=><p key={turn.id} style={{whiteSpace:'pre-wrap',padding:8,border:'1px solid #8ca696',borderRadius:8,textAlign:turn.role==='user'?'right':'left'}}>{turn.content}</p>)}</div>
   {live&&data.speechAvailable&&voiceChoice}
   {live&&!lockedVoice&&<p>{u.textVoice}</p>}
   {live&&<form onSubmit={e=>{e.preventDefault();void send()}} style={{display:'grid',gap:8}}>
    <textarea aria-label={t.input} value={draft} maxLength={600} onChange={e=>setDraft(e.target.value)} disabled={voiceActive||busy||encounter.pending||remaining<=35}/>
    <button type="submit" disabled={voiceActive||busy||encounter.pending||remaining<=35||!draft.trim()}>{t.send}</button>
   </form>}
   {!reviewing&&<button type="button" disabled={busy} onClick={()=>setReview(true)}>{t.end}</button>}
   {(reviewing||encounter.candidates?.length>0)&&<div style={{display:'grid',gap:8}}><h3>{t.review}</h3>
    {restricted&&<p role="status">{sessionConsent?t.unavailable:u.consentChanged}</p>}
    {reviewing&&!restricted&&<p>{u.thanks} {highlights.length>0&&<>{u.reflect} — {highlights.map(row=><q key={row.id} style={{marginInlineEnd:5}}>{row.evidenceQuote}</q>)}</>}</p>}
    {sessionConsent&&!restricted&&encounter.candidates?.map(row=><div key={row.turnId}><label><input type="checkbox" checked={selected.includes(row.turnId)} disabled={busy}
     onChange={e=>{const checked=e.target.checked;setShare(false);setSelected(old=>checked?[...old,row.turnId]:old.filter(id=>id!==row.turnId))}}/> {fieldLabel(row.field)} — {row.value}</label>
     {reviewing&&selected.includes(row.turnId)&&<label style={{display:'grid'}}>{correctionLabel} · {fieldLabel(row.field)}
      <input type="text" value={corrections[row.turnId]??row.value} maxLength={row.field==='preferred_name'?60:400} disabled={busy}
       onChange={event=>{const value=event.target.value;setCorrections(old=>({...old,[row.turnId]:value}));setShare(false)}}/>
     </label>}</div>)}
    {sessionConsent&&!restricted&&encounter.candidates?.length>0&&<><label><input type="checkbox" checked={share} disabled={busy||!approvedFields.length||emptyCorrection} onChange={e=>setShare(e.target.checked)}/> {t.confirm}</label>
    <button type="button" disabled={busy||!share||!approvedFields.length||emptyCorrection} onClick={()=>finish(approvedFields,reviewing)}>{reviewing?t.saveReview:u.activeReview}</button></>}
    {reviewing&&<button type="button" disabled={busy} onClick={()=>finish([])}>{t.discard}</button>}</div>}

  </>}
  {data?.memoryEnabled&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm(t.deleteConfirm))void action({action:'delete',confirmed:true})}}>{t.delete}</button>}
 </section>
}
