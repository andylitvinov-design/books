'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {acquaintanceScenario} from '@/lib/coaching/coach-acquaintance.mjs'
import MyCoachSpeechLoop from './my-coach-speech-loop'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
const copy={
 en:{title:'Let’s chat (3 min)',loading:'Checking private conversation availability…',unavailable:'Private acquaintance is not available for this account. Your regular coaching sessions are unchanged.',agree:'I agree to this short AI conversation with the stated provider.',save:'I agree to keep this encounter privately in my account for review.',reuse:'Use my approved acquaintance profile in this conversation.',start:'Start conversation',send:'Send',end:'End and review',back:'Back to coach',review:'Review what may be saved for all AI coaches',confirm:'I confirm the selected statements and allow them in my shared coach profile.',saveReview:'Save selected statements',discard:'Finish without adding statements',error:'The request could not be completed. Check your connection or reload the current encounter.',replyError:'The coach could not respond to this turn. Your submitted words remain in this private encounter.',reload:'Reload encounter',remaining:'Time remaining',input:'Your message',known:'Previously confirmed',privacy:'Your messages go to Groq Free for replies under the owner-confirmed Zero Data Retention setting. Spoken input is transcribed once by Groq Whisper and not stored in your account.',delete:'Delete acquaintance profile',deleteConfirm:'Delete your entire acquaintance profile and current encounter?',profileSaved:'Profile updated.',old:'Finish the existing encounter before starting another.',protocol:'Session protocol',stage:'Stage',answerStatus:'Answer check',needsClarification:'Needs clarification',unresolved:'Not confirmed',needsReview:'Awaiting your review',confirmed:'Confirmed by you',notShared:'Kept in this session only',skipped:'Skipped by you',notExplored:'Not recorded as an answer',sessionHistory:'Previous acquaintance sessions',memoryRequired:'Before we begin, choose how your private profile may be stored and used.',memoryOptIn:'Store the profile in my encrypted private account.',sensitiveOptIn:'Allow the AI memory to include the personal and emotional details I explicitly approve.',thirdPartyOptIn:'Allow Groq Free to process my messages and approved profile to generate coach replies.',enablePrivacy:'Save privacy choices',tts:'Allow Google Gemini Free to speak the coach’s replies with the approved persona voice. Google may use Free-tier text to improve its products.'},
 ru:{title:'Поговорим! (3 минуты)',loading:'Проверяем доступность приватного разговора…',unavailable:'Приватное знакомство пока недоступно для этого аккаунта. Обычные коуч-сессии не изменены.',agree:'Я согласен на короткий разговор с AI и указанным провайдером.',save:'Я согласен сохранить этот разговор приватно в моём аккаунте для сверки.',reuse:'Использовать мой подтверждённый профиль знакомства в этом разговоре.',start:'Начать разговор',send:'Отправить',end:'Завершить и сверить',back:'К коучу',review:'Проверьте, какие сведения можно сохранить для всех AI-коучей',confirm:'Подтверждаю выбранные сведения и разрешаю использовать их в общем профиле коучей.',saveReview:'Сохранить выбранное',discard:'Завершить без добавления сведений',error:'Запрос не выполнен. Проверьте соединение или восстановите текущий разговор.',replyError:'Коуч не смог ответить. Ваши отправленные слова остались в приватном разговоре.',reload:'Восстановить разговор',remaining:'Осталось',input:'Ваше сообщение',known:'Уже подтверждено',privacy:'Ваши сообщения передаются в Groq Free для ответов; для маршрута включён подтверждённый владельцем Zero Data Retention. Голосовые реплики распознаются Groq Whisper однократно и не сохраняются в вашем аккаунте.',delete:'Удалить профиль знакомства',deleteConfirm:'Удалить весь профиль знакомства и текущий разговор?',profileSaved:'Профиль обновлён.',old:'Завершите прежний разговор перед началом нового.',protocol:'Протокол сессии',stage:'Стадия',answerStatus:'Проверка ответа',needsClarification:'Нужно уточнить',unresolved:'Не подтверждено',needsReview:'Ждёт вашей сверки',confirmed:'Подтверждено вами',notShared:'Оставлено только в этой сессии',skipped:'Вы пропустили вопрос',notExplored:'Не записано как ответ',sessionHistory:'Предыдущие знакомства',memoryRequired:'Перед началом выберите, как хранить ваш личный профиль и как его можно использовать.',memoryOptIn:'Хранить профиль в моём зашифрованном личном аккаунте.',sensitiveOptIn:'Разрешить включать в AI-память личные и эмоциональные сведения, которые я отдельно подтвержу.',thirdPartyOptIn:'Разрешить Groq Free обрабатывать мои сообщения и подтверждённый профиль для ответов коуча.',enablePrivacy:'Сохранить настройки конфиденциальности',tts:'Разрешить Google Gemini Free озвучивать ответы коуча утверждённым голосом персонажа. Google может использовать текст бесплатного тарифа для улучшения своих продуктов.'},
 es:{title:'Hablemos (3 min)',loading:'Comprobando conversación privada…',unavailable:'La presentación privada no está disponible para esta cuenta. Tus sesiones habituales no cambian.',agree:'Acepto esta breve conversación de IA con el proveedor indicado.',save:'Acepto guardar esta conversación en privado para revisarla.',reuse:'Usar mi perfil aprobado en esta conversación.',start:'Comenzar',send:'Enviar',end:'Terminar y revisar',back:'Volver al coach',review:'Revisa qué datos pueden guardarse para todos los coaches de IA',confirm:'Confirmo los datos seleccionados y permito su uso en mi perfil compartido de coaches.',saveReview:'Guardar selección',discard:'Terminar sin añadir datos',error:'No se completó la solicitud. Comprueba la conexión o recupera la conversación.',replyError:'El coach no pudo responder. Tus palabras enviadas siguen en la conversación privada.',reload:'Recuperar conversación',remaining:'Tiempo restante',input:'Tu mensaje',known:'Datos confirmados',privacy:'Tus mensajes se envían a Groq Free para generar respuestas; esta ruta usa Zero Data Retention confirmado por el propietario. Groq Whisper transcribe cada intervención de voz una sola vez y el audio no se guarda en tu cuenta.',delete:'Eliminar perfil',deleteConfirm:'¿Eliminar todo el perfil y la conversación actual?',profileSaved:'Perfil actualizado.',old:'Termina la conversación anterior antes de iniciar otra.',protocol:'Protocolo de la sesión',stage:'Etapa',answerStatus:'Verificación de respuesta',needsClarification:'Necesita aclaración',unresolved:'No confirmado',needsReview:'Pendiente de tu revisión',confirmed:'Confirmado por ti',notShared:'Se conserva solo en esta sesión',skipped:'Pregunta omitida por ti',notExplored:'No se registra como respuesta',sessionHistory:'Presentaciones anteriores',memoryRequired:'Antes de empezar, elige cómo guardar tu perfil privado y cómo se puede utilizar.',memoryOptIn:'Guardar el perfil en mi cuenta privada cifrada.',sensitiveOptIn:'Permitir que la memoria de IA incluya los detalles personales y emocionales que yo apruebe expresamente.',thirdPartyOptIn:'Permitir que Groq Free procese mis mensajes y el perfil aprobado para generar respuestas del coach.',enablePrivacy:'Guardar preferencias de privacidad',tts:'Permitir que Google Gemini Free reproduzca las respuestas con la voz aprobada del personaje. Google puede usar texto del nivel gratuito para mejorar sus productos.'}
}
export default function MyCoachAcquaintancePanel({accountId,personaId,locale='en',onClose}){
 const l=copy[locale]?locale:'en',t=copy[l]
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[accepted,setAccepted]=useState(false),[privateSave,setPrivateSave]=useState(false),[reuseProfile,setReuseProfile]=useState(false),[draft,setDraft]=useState(''),[now,setNow]=useState(Date.now()),[review,setReview]=useState(false),[selected,setSelected]=useState([]),[share,setShare]=useState(false),[done,setDone]=useState(false),[ttsConsent,setTtsConsent]=useState(false),[consentChoice,setConsentChoice]=useState({memory_enabled:false,sensitive_enabled:false,third_party_inference_enabled:false})
 const lock=useRef(false),active=useRef(true),loadGeneration=useRef(0),speechRef=useRef(null)
 const endpoint='my-coach/acquaintance'
 const q=acquaintanceScenario(l).questions
 const fieldLabel=id=>q.find(x=>x.field===id)?.question||id
 function apply(value){if(active.current)setData(prev=>({...prev,...value}))}
 async function load(){const generation=++loadGeneration.current;setError('');try{const value=await appFetch(endpoint,null,'GET',{accountId});if(active.current&&generation===loadGeneration.current)setData(value)}catch{if(active.current)setError(t.error)}}
 useEffect(()=>{active.current=true;void load();return()=>{active.current=false;loadGeneration.current++}},[accountId])
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(timer)},[])
 useEffect(()=>{if(data?.memoryConsent)setConsentChoice({memory_enabled:data.memoryConsent.memory_enabled===true,sensitive_enabled:data.memoryConsent.sensitive_enabled===true,third_party_inference_enabled:data.memoryConsent.third_party_inference_enabled===true})},[data?.memoryConsent?.revision])
 const encounter=data?.encounter,remaining=encounter?Math.max(0,Math.ceil((encounter.deadlineAt-now)/1000)):180
 const complete=done||encounter?.reviewed===true
 const reviewing=Boolean(encounter&&!complete&&(review||remaining<=35||encounter.phase==='ended'||encounter.phase==='review'))
 const live=encounter&&!complete&&!reviewing&&remaining>0
 const memoryReady=data?.memoryConsent?.memory_enabled===true&&data?.memoryConsent?.sensitive_enabled===true&&data?.memoryConsent?.third_party_inference_enabled===true
 const stageNames={contact:{en:'Contact & name',ru:'Контакт и имя',es:'Contacto y nombre'},continuity:{en:'Life context',ru:'Жизненный контекст',es:'Contexto de vida'},priorities:{en:'Current priorities',ru:'Текущие приоритеты',es:'Prioridades actuales'},direction:{en:'Values & wishes',ru:'Ценности и желания',es:'Valores y deseos'},support:{en:'Support & boundaries',ru:'Поддержка и границы',es:'Apoyo y límites'},review:{en:'Review & close',ru:'Сверка и завершение',es:'Revisión y cierre'}}
 const statusLabel={needs_review:t.needsReview,confirmed_by_client:t.confirmed,not_shared_by_client:t.notShared,needs_clarification:t.needsClarification,unresolved:t.unresolved,skipped_by_client:t.skipped,not_explored:t.notExplored}
 const stageLabel=id=>stageNames[id]?.[l]||id

 async function action(body){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const value=await appFetch(endpoint,body,'POST',{accountId});if(active.current){apply(value);if(value.replyUnavailable)setError(t.replyError);if(value.saved){setDone(true);setReview(false);setTtsConsent(false);setAccepted(false);setPrivateSave(false);setReuseProfile(false)}if(value.deleted){setData(null);setDone(false);setReview(false);setSelected([]);setTtsConsent(false);await load()}}return value}catch{if(active.current)setError(t.error);return null}finally{lock.current=false;if(active.current)setBusy(false)}}
 function start(){setReview(false);setDone(false);setSelected([]);setShare(false);void action({action:'start',personaId,locale:l,accepted,privateSave,reuseProfile,policyVersion:data?.policy?.version,operationId:crypto.randomUUID()})}
 async function saveConsent(){
  if(!data?.memoryConsent||!Object.values(consentChoice).every(Boolean))return
  if(lock.current)return
  lock.current=true;setBusy(true);setError('')
  try{
   const result=await appFetch(endpoint,{action:'consent',operationId:crypto.randomUUID(),expectedRevision:data.memoryConsent.revision,values:consentChoice},'POST',{accountId})
   if(result?.settings){apply({memoryConsent:result.settings,memoryEnabled:result.settings.memory_enabled===true,inferenceAllowed:result.settings.memory_enabled===true&&result.settings.sensitive_enabled===true&&result.settings.third_party_inference_enabled===true})}
   await load()
  }catch{if(active.current)setError(t.error)}finally{lock.current=false;if(active.current)setBusy(false)}
 }
 async function send(){if(!live||!draft.trim()||remaining<=35||busy)return;const message=draft.trim();const voiceWasActive=speechRef.current?.pauseForTypedTurn?.()===true;const result=await action({action:'turn',encounterId:encounter.id,revision:encounter.revision,operationId:crypto.randomUUID(),message});if(result){setDraft('');if(voiceWasActive&&result.reply)speechRef.current?.speakReply?.({reply:result.reply,mode:result.mode||'ai',locale:result.locale||l})}}
 function finish(approvedFields){void action({action:'review',encounterId:encounter.id,revision:encounter.revision,profileRevision:data.profileRevision,approvedFields,shareApproved:approvedFields.length>0})}
 return <section data-my-coach-acquaintance lang={l} style={{padding:'1rem',display:'grid',gap:12,maxWidth:680,margin:'0 auto',color:'inherit'}}>
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}><h2>{t.title}</h2><button type="button" onClick={onClose}>{t.back}</button></div>
  <p>{t.privacy}</p>
  {!data&&!error&&<p role="status">{t.loading}</p>}
  {error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={load}>{t.reload}</button></p>}
  {data&&!data.available&&<p>{t.unavailable}</p>}

  {data?.available&&data.policy?.notices?.[l]&&<p>{data.policy.notices[l]}</p>}
  {data?.profile?.length>0&&<details><summary>{t.known}</summary><dl>{data.profile.map(row=><div key={row.id}><dt>{fieldLabel(row.id)}</dt><dd>{row.value}</dd></div>)}</dl></details>}
  {data?.available&&(!encounter||complete)&&<div style={{display:'grid',gap:10}}>
   {done&&<p role="status">{t.profileSaved}</p>}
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
   {data.ttsAvailable&&lockedCoachSessionVoice(personaId,l)&&<label><input type="checkbox" checked={ttsConsent} onChange={e=>setTtsConsent(e.target.checked)}/> {t.tts}</label>}
   <button type="button" disabled={busy||!accepted||!privateSave} onClick={start}>{t.start}</button></>}
  </div>}
  {complete&&encounter?.protocol&&<details open style={{border:'1px solid #8ca696',borderRadius:10,padding:10}}>
   <summary>{t.protocol} · {stageLabel(encounter.protocol.activeStageId)}</summary>
   <div style={{display:'grid',gap:5}}>
    {encounter.protocol.stages.map(stage=><p key={stage.id} style={{margin:'3px 0'}}>{stage.index+1}. {stageLabel(stage.id)} — {stage.status}</p>)}
    {encounter.protocol.answers.map(answer=><div key={answer.id} style={{borderTop:'1px solid #d8e3dc',paddingTop:6,fontSize:13}}>
     <strong>{answer.questionId} · {fieldLabel(answer.field)}</strong>
     <div>{answer.evidenceQuote||answer.answer||'—'}</div>
     <div>{t.answerStatus}: {statusLabel[answer.status]||answer.status}</div>
     {answer.clarificationQuestion&&<div>{answer.clarificationQuestion}</div>}
    </div>)}
   </div>
   <details><summary>Conversation and coach reactions</summary>
    <div style={{display:'grid',gap:5}}>{encounter.turns?.map(turn=><p key={turn.id} style={{whiteSpace:'pre-wrap',margin:0}}><strong>{turn.role==='assistant'?'Coach':'You'}:</strong> {turn.content}</p>)}</div>
   </details>
  </details>}
  {data?.sessions?.length>0&&<details style={{border:'1px solid #8ca696',borderRadius:10,padding:10}}>
   <summary>{t.sessionHistory} ({data.sessions.length})</summary>
   {data.sessions.map(session=><details key={session.id} style={{padding:'8px 0'}}>
    <summary>{stageLabel(session.protocol?.activeStageId||'review')} · {new Date(session.startedAt).toLocaleString(l)} · {session.reviewed?'✓':'Draft'}</summary>
    <div style={{display:'grid',gap:6}}>{session.protocol?.stages?.map(stage=><p key={stage.id}>{stage.index+1}. {stageLabel(stage.id)} — {stage.status}</p>)}
     {session.protocol?.answers?.map(answer=><p key={answer.id}>{answer.questionId} · {fieldLabel(answer.field)}: {answer.evidenceQuote||answer.answer} — {statusLabel[answer.status]||answer.status}</p>)}</div>
   </details>)}
  </details>}
  {encounter&&!complete&&<><p role="timer">{t.remaining}: {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</p>
   {encounter.personaId!==personaId&&<p>{t.old}</p>}
   {encounter.protocol&&<section data-acquaintance-session-protocol style={{border:'1px solid #8ca696',borderRadius:10,padding:10,display:'grid',gap:7}}>
    <strong>{t.protocol}</strong>
    <div style={{display:'grid',gridTemplateColumns:'repeat(6,minmax(0,1fr))',gap:4}}>
     {encounter.protocol.stages.map(stage=><div key={stage.id} title={stageLabel(stage.id)} style={{minWidth:0,borderRadius:6,padding:'6px 3px',textAlign:'center',background:stage.id===encounter.protocol.activeStageId?'#0e765c':stage.status==='completed'||stage.status==='reviewed'?'#d8e8dd':'#edf1ed',color:stage.id===encounter.protocol.activeStageId?'white':'#23483b',fontSize:11}}>
      <strong>{stage.index+1}</strong><div style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{stageLabel(stage.id)}</div>
      <div aria-label={stage.status}>{stage.status==='completed'||stage.status==='reviewed'?'✓':stage.status==='needs_clarification'||stage.status==='needs_attention'?'!':stage.status==='active'?'●':'○'}</div>
     </div>)}
    </div>
    {encounter.protocol.currentQuestion&&<p style={{margin:0,fontSize:13}}>{t.stage}: {stageLabel(encounter.protocol.currentQuestion.stageId)} · {encounter.protocol.currentQuestion.questionId} · {encounter.protocol.currentQuestion.status} {encounter.protocol.currentQuestion.attempt?'· '+encounter.protocol.currentQuestion.attempt+' clarification':''}</p>}
    {encounter.protocol.answers?.length>0&&<div style={{display:'grid',gap:6}}>
     {encounter.protocol.answers.map(answer=><div key={answer.id} style={{borderTop:'1px solid #d8e3dc',paddingTop:6,fontSize:13,display:'grid',gap:2}}>
      <strong>{answer.questionId} · {fieldLabel(answer.field)}</strong>
      <span>{answer.evidenceQuote||answer.answer||'—'}</span>
      <span style={{color:answer.status==='needs_clarification'||answer.status==='unresolved'?'#9a542d':'#39745c'}}>{t.answerStatus}: {statusLabel[answer.status]||answer.status}</span>
      {answer.clarificationQuestion&&<span>{answer.clarificationQuestion}</span>}
     </div>)}
    </div>}
   </section>}
   <div aria-live="polite" style={{display:'grid',gap:8,maxHeight:'44vh',overflowY:'auto'}}>{encounter.turns?.map(turn=><p key={turn.id} style={{whiteSpace:'pre-wrap',padding:8,border:'1px solid #8ca696',borderRadius:8,textAlign:turn.role==='user'?'right':'left'}}>{turn.content}</p>)}</div>
   {data.speechAvailable&&live&&encounter.personaId===personaId&&<div style={{display:'grid',gap:6,padding:'10px 0'}} data-acquaintance-voice>
    <MyCoachSpeechLoop ref={speechRef} locale={l} speechLocale={l} initialDraft={draft} enabled={Boolean(live)}
     canStart={!busy&&!encounter.pending&&remaining>0}
     cloudAvailable={Boolean(data.ttsAvailable&&ttsConsent&&lockedCoachSessionVoice(personaId,l))}
     cloudAgreed={Boolean(data.ttsAvailable&&ttsConsent&&lockedCoachSessionVoice(personaId,l))}
     cloudProvider={data.ttsAvailable&&ttsConsent&&lockedCoachSessionVoice(personaId,l)?'gemini_tts_free':null}
     voiceName={lockedCoachSessionVoice(personaId,l)} personaId={personaId} basicMode={true}
     introduction={{en:'You can speak naturally. I am listening.',ru:'Говорите своими словами. Я вас внимательно слушаю.',es:'Puedes hablar con naturalidad. Te escucho.'}[l]}
     onSessionStart={()=>{}}
     onTurn={async(text,spoken)=>{const result=await action({action:'turn',encounterId:encounter.id,revision:encounter.revision,operationId:crypto.randomUUID(),message:text});return result?.reply?{reply:result.reply,mode:result.mode||'ai',locale:result.locale||spoken?.locale||l}:null}}
     onTranscript={()=>{}} onDraft={setDraft}/>
    </div>}
   {live&&!reviewing&&encounter.personaId===personaId&&<form onSubmit={e=>{e.preventDefault();void send()}} style={{display:'grid',gap:8}}>
    <textarea aria-label={t.input} value={draft} maxLength={600} onChange={e=>setDraft(e.target.value)} disabled={busy||encounter.pending||remaining<=35}/>
    <button type="submit" disabled={busy||encounter.pending||remaining<=35||!draft.trim()}>{t.send}</button>
   </form>}
   {!reviewing&&<button type="button" disabled={busy} onClick={()=>setReview(true)}>{t.end}</button>}
   {reviewing&&<div style={{display:'grid',gap:8}}><h3>{t.review}</h3>{encounter.candidates?.map(row=><label key={row.field}><input type="checkbox" checked={selected.includes(row.field)} onChange={e=>setSelected(old=>e.target.checked?[...old,row.field]:old.filter(x=>x!==row.field))}/> {fieldLabel(row.field)} — {row.value}</label>)}
    <label><input type="checkbox" checked={share} onChange={e=>setShare(e.target.checked)}/> {t.confirm}</label>
    <button type="button" disabled={busy||!share||!selected.length} onClick={()=>finish(selected)}>{t.saveReview}</button>
    <button type="button" disabled={busy} onClick={()=>finish([])}>{t.discard}</button></div>}
  </>}
  {data?.available&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm(t.deleteConfirm))void action({action:'delete',confirmed:true})}}>{t.delete}</button>}
 </section>
}
