'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {acquaintanceScenario,acquaintanceStageAt} from '@/lib/coaching/coach-acquaintance.mjs'
import AcquaintanceProtocol from './my-coach-acquaintance-protocol'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from './my-coach-acquaintance.module.css'
import courseStyles from './my-coach-live-dialogue.module.css'
import AcquaintanceVoice,{DeviceDraft} from './my-coach-acquaintance-voice'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
const copy={
 en:{title:'Let’s chat (3 min)',loading:'Opening your introduction…',unavailable:'Your introduction could not be opened.',reuse:'Use my approved acquaintance profile in this conversation.',start:'Start this introduction', settings:'Review AI memory settings', settingsNotice:'How this conversation uses your data',send:'Send',end:'End and review',back:'Back to coach',review:'Review what may be saved for all AI coaches',saveReview:'Save selected details to my coaching profile',discard:'Finish without adding statements',error:'The request could not be completed. Check your connection or reload the current encounter.',replyError:'The coach could not respond to this turn. Your submitted words remain in this private encounter.',reload:'Reload encounter',remaining:'Time remaining',input:'Your message',known:'Previously confirmed',delete:'Delete acquaintance profile',deleteConfirm:'Delete your entire acquaintance profile and current encounter?',profileSaved:'Profile updated.',resumed:'You have returned to your unfinished introduction with this coach.',protocol:'Session protocol',stage:'Stage',answerStatus:'Answer check',needsClarification:'Needs clarification',unresolved:'Not confirmed',needsReview:'Awaiting your review',confirmed:'Confirmed by you',notShared:'Kept in this session only',skipped:'Skipped by you',notExplored:'Not recorded as an answer',sessionHistory:'Previous acquaintance sessions',memoryRequired:'Your saved privacy settings currently prevent this introduction.',memoryOptIn:'Store the profile in my encrypted private account.',sensitiveOptIn:'Allow the AI memory to include the personal and emotional details I explicitly approve.',thirdPartyOptIn:'Allow Gemini Live to process my messages and the profile details I approve.',enablePrivacy:'Save privacy choices',tts:'Hear the coach’s next question.'},
 ru:{title:'Поговорим! (3 минуты)',loading:'Открываем знакомство…',unavailable:'Не удалось открыть знакомство.',reuse:'Использовать мой подтверждённый профиль знакомства в этом разговоре.',start:'Начать знакомство', settings:'Открыть настройки ИИ-памяти', settingsNotice:'Как используются ваши данные',send:'Отправить',end:'Завершить и сверить',back:'К коучу',review:'Проверьте, какие сведения можно сохранить для всех AI-коучей',saveReview:'Сохранить выбранное в мой профиль коучинга',discard:'Завершить без добавления сведений',error:'Запрос не выполнен. Проверьте соединение или восстановите текущий разговор.',replyError:'Коуч не смог ответить. Ваши отправленные слова остались в приватном разговоре.',reload:'Восстановить разговор',remaining:'Осталось',input:'Ваше сообщение',known:'Уже подтверждено',delete:'Удалить профиль знакомства',deleteConfirm:'Удалить весь профиль знакомства и текущий разговор?',profileSaved:'Профиль обновлён.',resumed:'Вы вернулись к незавершённому знакомству с этим коучем.',protocol:'Протокол сессии',stage:'Стадия',answerStatus:'Проверка ответа',needsClarification:'Нужно уточнить',unresolved:'Не подтверждено',needsReview:'Ждёт вашей сверки',confirmed:'Подтверждено вами',notShared:'Оставлено только в этой сессии',skipped:'Вы пропустили вопрос',notExplored:'Не записано как ответ',sessionHistory:'Предыдущие знакомства',memoryRequired:'В ваших настройках конфиденциальности это знакомство отключено.',memoryOptIn:'Хранить профиль в моём зашифрованном личном аккаунте.',sensitiveOptIn:'Разрешить включать в AI-память личные и эмоциональные сведения, которые я отдельно подтвержу.',thirdPartyOptIn:'Разрешить Gemini Live обработку моих сообщений и одобренных сведений профиля.',enablePrivacy:'Сохранить настройки конфиденциальности',tts:'Озвучивать следующий вопрос коуча.'},
 es:{title:'Hablemos (3 min)',loading:'Abriendo tu presentación…',unavailable:'No se pudo abrir la presentación.',reuse:'Usar mi perfil aprobado en esta conversación.',start:'Iniciar la presentación', settings:'Revisar los ajustes de la memoria de IA', settingsNotice:'Cómo se usan tus datos en esta conversación',send:'Enviar',end:'Terminar y revisar',back:'Volver al coach',review:'Revisa qué datos pueden guardarse para todos los coaches de IA',saveReview:'Guardar los datos seleccionados en mi perfil de coaching',discard:'Terminar sin añadir datos',error:'No se completó la solicitud. Comprueba la conexión o recupera la conversación.',replyError:'El coach no pudo responder. Tus palabras enviadas siguen en la conversación privada.',reload:'Recuperar conversación',remaining:'Tiempo restante',input:'Tu mensaje',known:'Datos confirmados',delete:'Eliminar perfil',deleteConfirm:'¿Eliminar todo el perfil y la conversación actual?',profileSaved:'Perfil actualizado.',resumed:'Has vuelto a tu presentación pendiente con este coach.',protocol:'Protocolo de la sesión',stage:'Etapa',answerStatus:'Verificación de respuesta',needsClarification:'Necesita aclaración',unresolved:'No confirmado',needsReview:'Pendiente de tu revisión',confirmed:'Confirmado por ti',notShared:'Se conserva solo en esta sesión',skipped:'Pregunta omitida por ti',notExplored:'No se registra como respuesta',sessionHistory:'Presentaciones anteriores',memoryRequired:'Tus preferencias de privacidad guardadas impiden iniciar esta presentación.',memoryOptIn:'Guardar el perfil en mi cuenta privada cifrada.',sensitiveOptIn:'Permitir que la memoria de IA incluya los detalles personales y emocionales que yo apruebe expresamente.',thirdPartyOptIn:'Permitir que Gemini Live procese mis mensajes y los datos del perfil que autorizo.',enablePrivacy:'Guardar preferencias de privacidad',tts:'Escuchar la siguiente pregunta del coach.'}
}
const extra={
 en:{thanks:'Thank you for talking with me.',reflect:'We talked about what matters to you. In your words',profile:'Shared profile',discussed:'confirmed fields',you:'You',coach:'Coach',dialogue:'Conversation',draft:'In progress',textVoice:'Coach replies appear as text in this language.',changed:'This encounter changed. Review the latest answers before saving.',consentChanged:'Your privacy choices have changed. Check them before continuing.',nothing:'Review complete.',activeReview:'Save selected details and continue'},
 ru:{thanks:'Спасибо за разговор.',reflect:'Мы поговорили о том, что вам важно. Вот ваши слова',profile:'Общий профиль',discussed:'подтверждённых полей',you:'Вы',coach:'Коуч',dialogue:'Разговор',draft:'В процессе',textVoice:'На этом языке ответы коуча доступны в тексте.',changed:'Встреча обновилась. Проверьте актуальные ответы перед сохранением.',consentChanged:'Настройки конфиденциальности изменились. Проверьте их перед продолжением.',nothing:'Сверка завершена.',activeReview:'Сохранить выбранное и продолжить'},
 es:{thanks:'Gracias por esta conversación.',reflect:'Hablamos de lo que te importa. En tus palabras',profile:'Perfil compartido',discussed:'campos confirmados',you:'Tú',coach:'Coach',dialogue:'Conversación',draft:'En curso',textVoice:'Las respuestas del coach aparecen por escrito en este idioma.',changed:'La sesión cambió. Revisa las respuestas actuales antes de guardar.',consentChanged:'Tus preferencias de privacidad han cambiado. Revísalas antes de continuar.',nothing:'Revisión finalizada.',activeReview:'Guardar la selección y continuar'}
}
export default function MyCoachAcquaintancePanel({accountId,personaId,locale='en',onClose}){
 const l=copy[locale]?locale:'en',t=copy[l]
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[reuseProfile,setReuseProfile]=useState(false),[draft,setDraft]=useState(''),[now,setNow]=useState(Date.now()),[review,setReview]=useState(false),[selected,setSelected]=useState([]),[done,setDone]=useState(false),[ttsConsent,setTtsConsent]=useState(false),[consentChoice,setConsentChoice]=useState({memory_enabled:false,sensitive_enabled:false,third_party_inference_enabled:false})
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
 const sessionAvailable=data?.available===true
 const voiceMode=data?.voiceMode||'unavailable'
 const sessionConsent=consentVerified&&data?.encounterAuthorized===true&&encounter?.consentRevision===data?.memoryConsent?.revision&&encounter?.policyVersion===data?.policy?.version
 const restricted=Boolean(encounter&&consentVerified&&(!sessionConsent||!sessionAvailable))
 const reviewing=Boolean(encounter&&!complete&&(restricted||review||remaining<=35||encounter.phase==='ended'||encounter.phase==='review'))
 const live=Boolean(encounter&&!complete&&!reviewing&&remaining>0&&sessionConsent&&sessionAvailable)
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
 function clearChoices(){setSelected([]);setCorrections({})}
 async function action(body,signal){
  if(lock.current)return
  lock.current=true;setBusy(true);setError('')
  try{
   const payload=body.action==='delete'?body:{...body,operationId:operationId(body)}
   const value=await appFetch(endpoint,payload,'POST',{accountId,signal})
   if(active.current){
    writeGeneration.current++;apply(value);operation.current=null
    if(body.action==='start' && typeof value.encounterAuthorized!=='boolean')await load()
    if(value.replyUnavailable)setError(value.statusMessage||t.replyError)
    if(value.reviewed||value.encounter?.reviewed){
     setDone(true);setReview(false);clearChoices();setTtsConsent(false);setReuseProfile(false)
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
     clearChoices();setTtsConsent(false);setReuseProfile(false)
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
 const fresh=!encounter||complete
 const canStart=sessionAvailable&&data?.introductionMayStart===true&&consentVerified&&Boolean(data.policy?.version&&data.policy?.notices?.[l])
 const voiceSupported=sessionAvailable&&data.speechAvailable&&voiceMode!=='unavailable'&&Boolean(lockedVoice)
 function start(){
  if(!canStart)return
  setReview(false);setDone(false);clearChoices()
  return action({action:'start',personaId,locale:l,accepted:true,privateSave:true,reuseProfile,policyVersion:data.policy.version})
 }
 async function openVoice(stillWanted,signal,updatedEncounter){
  if(!stillWanted()||!voiceSupported||(!updatedEncounter&&(fresh?!canStart:!live||encounter.pending)))return null
  const target=updatedEncounter||(fresh?(await start())?.encounter:encounter)
  const reviewAt=target?.deadlineAt-(scenario.maxSeconds-scenario.closeSeconds)*1000
  if(!target||target.reviewed||target.phase==='ended'||!stillWanted()||signal.aborted||Date.now()>=reviewAt)return null
  try{
   const result=await appFetch('my-coach/live-token',{purpose:'acquaintance',encounterId:target.id,
    revision:target.revision,operationId:crypto.randomUUID()},'POST',{accountId,signal})
   if(!active.current||!stillWanted()||signal.aborted||Date.now()>=reviewAt)return null
   if(result.provider!=='gemini_live'||result.encounterId!==target.id||result.revision!==target.revision)return null
   if(voiceMode==='public_prompts'&&!updatedEncounter)setTtsConsent(true)
   return {...result,voiceDeadlineAt:reviewAt}
  }catch(failure){
   if(!signal.aborted&&active.current&&!changedAccount(failure)&&[403,409].includes(failure.status))await load()
   return null
  }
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
  const answerTo=encounter.protocol?.currentQuestion?.questionId
  if(voiceMode!=='private_dialogue'&&content.audio)return null
  const result=await action({action:'turn',encounterId:encounter.id,revision:encounter.revision,
   ...(voiceMode!=='private_dialogue'&&answerTo?{answerTo}:{}),...content},signal)
  if(result&&content.message)setDraft(previous=>previous.trim()===content.message?'':previous)
  return result
 }
 function appendDictation(words){
  setDraft(previous=>[previous.trim(),words].filter(Boolean).join(' ').slice(0,600))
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
  {data&&!sessionAvailable&&<p role="status">{t.unavailable}</p>}

  {sessionAvailable&&(!fresh||!canStart)&&<details><summary>{t.settingsNotice}</summary><p id="hh-coach-voice-play-notice">{data.policy?.notices?.[l]}</p></details>}
  {data?.ownerProfileEditable&&<label className={styles.progress}>{u.profile} · {data.profile?.length||0}/{q.length} {u.discussed}<progress max={q.length} value={data.profile?.length||0}/></label>}
  {data?.profile?.length>0&&<details><summary>{t.known}</summary><dl>{data.profile.map(row=><div key={row.id}><dt>{fieldLabel(row.id)}</dt><dd>{row.value}</dd></div>)}</dl></details>}
  {sessionAvailable&&(!encounter||complete)&&<div style={{display:'grid',gap:10}}>
   {done&&complete&&<p role="status">{data.saved?t.profileSaved:u.nothing}</p>}
   {!data.introductionMayStart && data.memoryChoiceRecorded && <>
    <p>{t.memoryRequired}</p>
    <details><summary>{t.settings}</summary><div style={{display:'grid',gap:8}}>
    <label><input type="checkbox" checked={consentChoice.memory_enabled} onChange={e=>setConsentChoice(v=>({...v,memory_enabled:e.target.checked}))}/> {t.memoryOptIn}</label>
    <label><input type="checkbox" checked={consentChoice.sensitive_enabled} onChange={e=>setConsentChoice(v=>({...v,sensitive_enabled:e.target.checked}))}/> {t.sensitiveOptIn}</label>
    <label><input type="checkbox" checked={consentChoice.third_party_inference_enabled} onChange={e=>setConsentChoice(v=>({...v,third_party_inference_enabled:e.target.checked}))}/> {t.thirdPartyOptIn}</label>
    <button type="button" disabled={busy||!Object.values(consentChoice).every(Boolean)} onClick={saveConsent}>{t.enablePrivacy}</button>
   </div></details></>}
   {canStart && <>
    <p id="hh-coach-voice-play-notice" data-acquaintance-start-notice>{data.policy.notices[l]}</p>
    {data.profile?.length>0 && <label><input type="checkbox" checked={reuseProfile} onChange={e=>setReuseProfile(e.target.checked)}/> {t.reuse}</label>}
   </>}
  </div>}
  {voiceSupported&&((fresh&&canStart)||live)&&
   <div className={courseStyles.voiceControls} data-coach-inline-voice data-coach-call-dock>
   <div className={courseStyles.voiceCenter} data-voice-active={voiceActive||undefined}>
   <AcquaintanceVoice ref={voice} locale={fresh?l:encounter.locale} encounterId={fresh?null:encounter.id} allowed={fresh?canStart:live}
    busy={busy||(!fresh&&encounter.pending)} playbackApproved={ttsConsent} deadlineAt={fresh?Infinity:encounter.deadlineAt-35000}
    personaId={shownPersona} voiceMode={voiceMode} onDraft={appendDictation}
    onActiveChange={setVoiceActive} onOpen={openVoice} onTurn={turn}/></div></div>}
  {fresh&&sessionAvailable&&data.introductionMayStart&&<button type="button" disabled={busy||voiceActive||!canStart} onClick={start}>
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
   {live&&voiceChoice}
   {live&&!voiceSupported&&<DeviceDraft key={encounter.id} locale={encounter.locale} deadlineAt={encounter.deadlineAt-35000}
    disabled={busy||encounter.pending} onDraft={appendDictation}/>}
   {live&&!lockedVoice&&<p>{u.textVoice}</p>}
   {live&&<form onSubmit={e=>{e.preventDefault();void send()}} style={{display:'grid',gap:8}}>
    <textarea aria-label={t.input} value={draft} maxLength={600} onChange={e=>setDraft(e.target.value)} disabled={voiceActive||busy||encounter.pending||remaining<=35}/>
    <button type="submit" disabled={voiceActive||busy||encounter.pending||remaining<=35||!draft.trim()}>{voiceMode==='private_dialogue'?t.send:({en:'Send my answer',ru:'Отправить мой ответ',es:'Enviar mi respuesta'})[l]}</button>
   </form>}
   {!reviewing&&<button type="button" disabled={busy} onClick={()=>setReview(true)}>{t.end}</button>}
   {(reviewing||encounter.candidates?.length>0)&&<div style={{display:'grid',gap:8}}><h3>{t.review}</h3>
    {restricted&&<p role="status">{sessionConsent?t.unavailable:u.consentChanged}</p>}
    {reviewing&&!restricted&&<p>{u.thanks} {highlights.length>0&&<>{u.reflect} — {highlights.map(row=><q key={row.id} style={{marginInlineEnd:5}}>{row.evidenceQuote}</q>)}</>}</p>}
    {sessionConsent&&!restricted&&encounter.candidates?.map(row=><div key={row.turnId}><label><input type="checkbox" checked={selected.includes(row.turnId)} disabled={busy}
     onChange={e=>{const checked=e.target.checked;setSelected(old=>checked?[...old,row.turnId]:old.filter(id=>id!==row.turnId))}}/> {fieldLabel(row.field)} — {row.value}</label>
     {reviewing&&selected.includes(row.turnId)&&<label style={{display:'grid'}}>{correctionLabel} · {fieldLabel(row.field)}
      <input type="text" value={corrections[row.turnId]??row.value} maxLength={row.field==='preferred_name'?60:400} disabled={busy}
       onChange={event=>{const value=event.target.value;setCorrections(old=>({...old,[row.turnId]:value}))}}/>
     </label>}</div>)}
    {sessionConsent&&!restricted&&encounter.candidates?.length>0&&
     <button type="button" disabled={busy||!approvedFields.length||emptyCorrection} onClick={()=>finish(approvedFields,reviewing)}>{reviewing?t.saveReview:u.activeReview}</button>}
    {reviewing&&<button type="button" disabled={busy} onClick={()=>finish([])}>{t.discard}</button>}</div>}

  </>}
  {(data?.ownerProfileEditable||encounter)&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm(t.deleteConfirm))void action({action:'delete',confirmed:true})}}>{t.delete}</button>}
 </section>
}
