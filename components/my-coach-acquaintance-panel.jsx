'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {acquaintanceScenario} from '@/lib/coaching/coach-acquaintance.mjs'
import MyCoachSpeechLoop from './my-coach-speech-loop'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
const copy={
 en:{title:'Get to know me · 3 min',loading:'Checking private conversation availability…',unavailable:'Private acquaintance is not available for this account. Your regular coaching sessions are unchanged.',agree:'I agree to this short AI conversation with the stated provider.',save:'I agree to keep this encounter privately in my account for review.',reuse:'Use my approved acquaintance profile in this conversation.',start:'Start conversation',send:'Send',end:'End and review',back:'Back to coach',review:'Review what may be saved for all AI coaches',confirm:'I confirm the selected statements and allow them in my shared coach profile.',saveReview:'Save selected statements',discard:'Finish without adding statements',error:'The request could not be completed. Check your connection or reload the current encounter.',replyError:'The coach could not respond to this turn. Your submitted words remain in this private encounter.',reload:'Reload encounter',remaining:'Time remaining',input:'Your message',known:'Previously confirmed',privacy:'Your messages go to Groq Free for replies under the owner-confirmed Zero Data Retention setting. Spoken input is transcribed once by Groq Whisper and not stored in your account.',delete:'Delete acquaintance profile',deleteConfirm:'Delete your entire acquaintance profile and current encounter?',profileSaved:'Profile updated.',old:'Finish the existing encounter before starting another.',memoryRequired:'Enable private My Coach Memory and third-party AI processing in your account privacy settings to save and use a shared profile.',tts:'Allow Google Gemini Free to speak the coach’s replies with the approved persona voice. Google may use Free-tier text to improve its products.'},
 ru:{title:'Знакомство · 3 мин',loading:'Проверяем доступность приватного разговора…',unavailable:'Приватное знакомство пока недоступно для этого аккаунта. Обычные коуч-сессии не изменены.',agree:'Я согласен на короткий разговор с AI и указанным провайдером.',save:'Я согласен сохранить этот разговор приватно в моём аккаунте для сверки.',reuse:'Использовать мой подтверждённый профиль знакомства в этом разговоре.',start:'Начать разговор',send:'Отправить',end:'Завершить и сверить',back:'К коучу',review:'Проверьте, какие сведения можно сохранить для всех AI-коучей',confirm:'Подтверждаю выбранные сведения и разрешаю использовать их в общем профиле коучей.',saveReview:'Сохранить выбранное',discard:'Завершить без добавления сведений',error:'Запрос не выполнен. Проверьте соединение или восстановите текущий разговор.',replyError:'Коуч не смог ответить. Ваши отправленные слова остались в приватном разговоре.',reload:'Восстановить разговор',remaining:'Осталось',input:'Ваше сообщение',known:'Уже подтверждено',privacy:'Ваши сообщения передаются в Groq Free для ответов; для маршрута включён подтверждённый владельцем Zero Data Retention. Голосовые реплики распознаются Groq Whisper однократно и не сохраняются в вашем аккаунте.',delete:'Удалить профиль знакомства',deleteConfirm:'Удалить весь профиль знакомства и текущий разговор?',profileSaved:'Профиль обновлён.',old:'Завершите прежний разговор перед началом нового.',memoryRequired:'Включите приватную память My Coach и передачу данных стороннему AI в настройках конфиденциальности аккаунта, чтобы сохранять и использовать общий профиль.',tts:'Разрешить Google Gemini Free озвучивать ответы коуча утверждённым голосом персонажа. Google может использовать текст бесплатного тарифа для улучшения своих продуктов.'},
 es:{title:'Conóceme · 3 min',loading:'Comprobando conversación privada…',unavailable:'La presentación privada no está disponible para esta cuenta. Tus sesiones habituales no cambian.',agree:'Acepto esta breve conversación de IA con el proveedor indicado.',save:'Acepto guardar esta conversación en privado para revisarla.',reuse:'Usar mi perfil aprobado en esta conversación.',start:'Comenzar',send:'Enviar',end:'Terminar y revisar',back:'Volver al coach',review:'Revisa qué datos pueden guardarse para todos los coaches de IA',confirm:'Confirmo los datos seleccionados y permito su uso en mi perfil compartido de coaches.',saveReview:'Guardar selección',discard:'Terminar sin añadir datos',error:'No se completó la solicitud. Comprueba la conexión o recupera la conversación.',replyError:'El coach no pudo responder. Tus palabras enviadas siguen en la conversación privada.',reload:'Recuperar conversación',remaining:'Tiempo restante',input:'Tu mensaje',known:'Datos confirmados',privacy:'Tus mensajes se envían a Groq Free para generar respuestas; esta ruta usa Zero Data Retention confirmado por el propietario. Groq Whisper transcribe cada intervención de voz una sola vez y el audio no se guarda en tu cuenta.',delete:'Eliminar perfil',deleteConfirm:'¿Eliminar todo el perfil y la conversación actual?',profileSaved:'Perfil actualizado.',old:'Termina la conversación anterior antes de iniciar otra.',memoryRequired:'Activa la memoria privada de My Coach y el procesamiento de IA externo en la configuración de privacidad para guardar y usar el perfil compartido.',tts:'Permitir que Google Gemini Free reproduzca las respuestas con la voz aprobada del personaje. Google puede usar texto del nivel gratuito para mejorar sus productos.'}
}
export default function MyCoachAcquaintancePanel({accountId,personaId,locale='en',onClose}){
 const l=copy[locale]?locale:'en',t=copy[l]
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[accepted,setAccepted]=useState(false),[privateSave,setPrivateSave]=useState(false),[reuseProfile,setReuseProfile]=useState(false),[draft,setDraft]=useState(''),[now,setNow]=useState(Date.now()),[review,setReview]=useState(false),[selected,setSelected]=useState([]),[share,setShare]=useState(false),[done,setDone]=useState(false),[ttsConsent,setTtsConsent]=useState(false)
 const lock=useRef(false),active=useRef(true),loadGeneration=useRef(0),speechRef=useRef(null)
 const endpoint='my-coach/acquaintance'
 const q=acquaintanceScenario(l).questions
 const fieldLabel=id=>q.find(x=>x.field===id)?.question||id
 function apply(value){if(active.current)setData(prev=>({...prev,...value}))}
 async function load(){const generation=++loadGeneration.current;setError('');try{const value=await appFetch(endpoint,null,'GET',{accountId});if(active.current&&generation===loadGeneration.current)setData(value)}catch{if(active.current)setError(t.error)}}
 useEffect(()=>{active.current=true;void load();return()=>{active.current=false;loadGeneration.current++}},[accountId])
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(timer)},[])
 const encounter=data?.encounter,remaining=encounter?Math.max(0,Math.ceil((encounter.deadlineAt-now)/1000)):180
 const complete=done||encounter?.phase==='ended'&&encounter.turns?.length===0&&!encounter.candidates?.length
 const reviewing=Boolean(encounter&&!complete&&(review||remaining<=35||encounter.phase==='ended'||encounter.phase==='review'))
 const live=encounter&&!complete&&!reviewing&&remaining>0
 async function action(body){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const value=await appFetch(endpoint,body,'POST',{accountId});if(active.current){apply(value);if(value.replyUnavailable)setError(t.replyError);if(value.saved){setDone(true);setReview(false);setTtsConsent(false);setAccepted(false);setPrivateSave(false);setReuseProfile(false)}if(value.deleted){setData(null);setDone(false);setReview(false);setSelected([]);setTtsConsent(false);await load()}}return value}catch{if(active.current)setError(t.error);return null}finally{lock.current=false;if(active.current)setBusy(false)}}
 function start(){setReview(false);setDone(false);setSelected([]);setShare(false);void action({action:'start',personaId,locale:l,accepted,privateSave,reuseProfile,policyVersion:data?.policy?.version,operationId:crypto.randomUUID()})}
 async function send(){if(!live||!draft.trim()||remaining<=35||busy)return;const message=draft.trim();const voiceWasActive=speechRef.current?.pauseForTypedTurn?.()===true;const result=await action({action:'turn',encounterId:encounter.id,revision:encounter.revision,operationId:crypto.randomUUID(),message});if(result){setDraft('');if(voiceWasActive&&result.reply)speechRef.current?.speakReply?.({reply:result.reply,mode:result.mode||'ai',locale:result.locale||l})}}
 function finish(approvedFields){void action({action:'review',encounterId:encounter.id,revision:encounter.revision,profileRevision:data.profileRevision,approvedFields,shareApproved:approvedFields.length>0})}
 return <section data-my-coach-acquaintance lang={l} style={{padding:'1rem',display:'grid',gap:12,maxWidth:680,margin:'0 auto',color:'inherit'}}>
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}><h2>{t.title}</h2><button type="button" onClick={onClose}>{t.back}</button></div>
  <p>{t.privacy}</p>
  {!data&&!error&&<p role="status">{t.loading}</p>}
  {error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={load}>{t.reload}</button></p>}
  {data&&!data.available&&<p>{t.unavailable}</p>}
  {data?.memoryEnabled===false&&<p role="status">{t.memoryRequired}</p>}
  {data?.profile?.length>0&&<details><summary>{t.known}</summary><dl>{data.profile.map(row=><div key={row.id}><dt>{fieldLabel(row.id)}</dt><dd>{row.value}</dd></div>)}</dl></details>}
  {data?.available&&(!encounter||complete)&&<div style={{display:'grid',gap:10}}>
   {done&&<p role="status">{t.profileSaved}</p>}
   {data.memoryEnabled!==true?<p>{t.memoryRequired}</p>:data.inferenceAllowed!==true?<p>{t.memoryRequired}</p>:<>
   <p>{data.policy?.notices?.[l]}</p>
   <label><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> {t.agree}</label>
   <label><input type="checkbox" checked={privateSave} onChange={e=>setPrivateSave(e.target.checked)}/> {t.save}</label>
   <label><input type="checkbox" checked={reuseProfile} onChange={e=>setReuseProfile(e.target.checked)}/> {t.reuse}</label>
   {data.ttsAvailable&&lockedCoachSessionVoice(personaId,l)&&<label><input type="checkbox" checked={ttsConsent} onChange={e=>setTtsConsent(e.target.checked)}/> {t.tts}</label>}
   <button type="button" disabled={busy||!accepted||!privateSave} onClick={start}>{t.start}</button></>}
  </div>}
  {encounter&&!complete&&<><p role="timer">{t.remaining}: {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</p>
   {encounter.personaId!==personaId&&<p>{t.old}</p>}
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
