'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {createNativeJournalSaver} from '@/lib/coaching/native-journal-outbox.mjs'
import {createNativeReviewedAutosave,nativeReviewedSaveSession} from '@/lib/coaching/native-rehearsal-reviewed-save.mjs'
import {parseTensionRating,suggestTensionRating,validTensionRating,RELAX_TENSION_TOPICS,tensionTopicLabel,validTensionTopic} from '@/lib/coaching/relax-tension-rating.mjs'
import {choosePrivateTensionVoice,localTensionRecognition} from '@/lib/coaching/private-local-tension-voice.mjs'
import {isAttunedRelaxRatingRelease,attunedRatingCheckpoint,submitAttunedRating} from '@/lib/coaching/express-relax-private-rating.mjs'
import {AntiStressTensionSummary} from './anti-stress-result'
import ExpressRelaxCompletion from './express-relax-completion'
import styles from './anti-stress-result.module.css'
const copy={
 ru:{title:'Личная оценка напряжения',before:'До практики',after:'После сессии',hint:'0 — нет напряжения, 10 — максимальное. Можно ввести цифру или число словами.',private:'Оценка сохраняется в личном Daybook и не отправляется в голосовую модель. По желанию.',placeholder:'Например, семь',confirm:'Подтвердить и сохранить',proposal:'Предлагаемая оценка — измените, если нужно',invalid:'Укажите одно число от 0 до 10.',saving:'Сохраняем…',saved:'Сохранено',retry:'Повторить сохранение',error:'Сохранение не подтверждено. Повторите отправку; не очищайте данные сайта до подтверждения.',result:'Было и стало',archive:'Открыть мои результаты'},
 en:{title:'Private tension rating',before:'Before practice',after:'After session',hint:'0 means no tension; 10 means maximum tension. Enter a number or a number word.',private:'Optional. This rating is saved to your private Daybook, not sent to the voice model.',placeholder:'For example, seven',confirm:'Confirm and save',proposal:'Suggested rating — change if needed',invalid:'Enter one number from 0 to 10.',saving:'Saving…',saved:'Saved',retry:'Retry save',error:'Save not confirmed. Retry; do not clear site data until confirmed.',result:'Before and after',archive:'Open my results'}
}
const empty={state:'idle',revision:0,tension:{before:null,after:null},savedTension:{before:null,after:null},tensionTopic:null,savedTopic:null,coachRating:null,savedCoachRating:null}
export default function ExpressRelaxTension({spec,snapshot,accountId,beforeOpen,afterOpen,finished,compact=false,navigationBusy=false,onContinue,assessment=null,onAssessmentDecision,isAssessmentCurrent,liveCompact=false,localVoiceReady=true}){
 const t=copy[spec.locale]||copy.en,controller=useRef(null),resultRef=useRef(null)
 const [state,setState]=useState(empty),[input,setInput]=useState({before:'',after:''}),[chosenTopic,setChosenTopic]=useState(''),[ready,setReady]=useState(false)
 const [legacyDismissed,setLegacyDismissed]=useState({})
 const [voiceState,setVoiceState]=useState('idle'),[voiceDraft,setVoiceDraft]=useState(null),[hasLocalVoice,setHasLocalVoice]=useState(false)
 // A locally recognized draft belongs to this exact private offer, not just
 // the mounted rating card. A resumed attempt may reuse its UI key/sequence.
 const voiceScope=assessment?JSON.stringify([accountId,snapshot?.id,spec.releaseId,spec.coachId,spec.locale,assessment.scope?.attemptId,assessment.scope?.revision,assessment.sequence,assessment.when,assessment.target,assessment.topic,assessment.skipOnly]):null
 const scopedVoiceDraft=voiceScope!==null&&voiceDraft?.scope===voiceScope&&validTensionRating(voiceDraft.value)?voiceDraft.value:null
 const voiceScopeRef=useRef(voiceScope)
 voiceScopeRef.current=voiceScope
 const voiceGeneration=useRef(0),voiceCleanup=useRef(null),voiceAbort=useRef(null)
 const localVoiceReadyRef=useRef(localVoiceReady)
 localVoiceReadyRef.current=localVoiceReady
 useEffect(()=>{
  if(!localVoiceReady&&['listening','checking'].includes(voiceState)){
   voiceGeneration.current++;voiceAbort.current?.abort();voiceCleanup.current?.()
   setVoiceState('idle');setVoiceDraft(null)
  }
 },[localVoiceReady,voiceState])
 useEffect(()=>{
  setVoiceDraft(null);setVoiceState('idle')
  setHasLocalVoice(liveCompact&&Boolean(localTensionRecognition(window)))
  return ()=>{voiceGeneration.current++;voiceAbort.current?.abort();voiceCleanup.current?.()}
 },[liveCompact,voiceScope])
 const id=snapshot?.id
 useEffect(()=>{
  if(!id||!accountId){setState(empty);setReady(false);return}
  const item=nativeReviewedSaveSession({sessionId:id,accountId,spec,create:()=>{
   const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone
   const localDay=localJournalDay(new Date().toISOString(),timezone)
   const saver=createNativeJournalSaver(appFetch,accountId,spec)
   return createNativeReviewedAutosave({sessionId:id,accountId,spec,timezone,localDay,stage:saver.stage,save:(draft,operation)=>saver.save(draft,operation)})
  }})
  controller.current=item
  const unsubscribe=item.subscribe(setState);setReady(true)
  return ()=>{unsubscribe();if(controller.current===item){controller.current=null;setReady(false)}}
 },[id,accountId,spec])
 useEffect(()=>{if(finished&&!compact&&resultRef.current)resultRef.current.scrollIntoView({block:'nearest'})},[finished,compact])
 const attuned=isAttunedRelaxRatingRelease(spec.releaseId)
 // In the new editions only the Director's current assessment checkpoint opens a rating.
 // The existing reviewed controller remains the sole write path.
 const scopedBefore=attuned?Boolean(beforeOpen&&attunedRatingCheckpoint(spec,snapshot,assessment,'before')):beforeOpen
 const scopedAfter=attuned?Boolean(afterOpen&&attunedRatingCheckpoint(spec,snapshot,assessment,'after')):afterOpen
 // The legacy compact invitation asks for general tension and has no
 // Director-selected topic. Show the explicit editable default so all 11
 // number buttons work on the first screen; keep measured topics locked.
 const selectedTopic=state.tensionTopic||(attuned?assessment?.topic:chosenTopic)||(liveCompact&&!attuned?'general':'')
 const topicLocked=attuned||state.tension.before!==null||state.tension.after!==null
 const ratingReady=ready&&(!attuned||typeof onAssessmentDecision==='function')
 // Retire private recognition synchronously before a decision lets the
 // Director reopen live capture. The render/effect cleanup may run later.
 const cancelLocalVoice=()=>{
  voiceGeneration.current++;voiceAbort.current?.abort();voiceCleanup.current?.()
  voiceAbort.current=null;voiceCleanup.current=null
  setVoiceDraft(null);setVoiceState('idle')
 }
 const skipRating=when=>{
  if(navigationBusy||!['before','after'].includes(when)||(when==='before'?!scopedBefore:!scopedAfter))return
  // Legacy guided rest has no private Director assessment to advance. This
  // optional dismissal only retires the current card, never saves a rating.
  if(!attuned){if(liveCompact)setLegacyDismissed(old=>({...old,[accountId+':'+id+':'+when]:true}));return}
  if(!ratingReady||!isAssessmentCurrent?.())return
  if(liveCompact)cancelLocalVoice()
  submitAttunedRating({spec,snapshot,assessment,when,skip:true,onDecision:onAssessmentDecision})
 }
 const submit=(when,value)=>{
  if(navigationBusy||!ratingReady||assessment?.skipOnly||attuned&&!isAssessmentCurrent?.()||(when==='before'?!scopedBefore:!scopedAfter)||!validTensionRating(value)||!validTensionTopic(selectedTopic)||!controller.current)return
  if(attuned&&liveCompact)cancelLocalVoice()
  const accepted=attuned?submitAttunedRating({spec,snapshot,assessment,when,value,controller:controller.current,onDecision:onAssessmentDecision}):controller.current.setTension(snapshot,when,value,selectedTopic)
  if(accepted)setInput(old=>({...old,[when]:''}))
 }
 const ratingInput=when=>{
  const raw=input[when],number=parseTensionRating(raw,spec.locale),suggested=number===null?suggestTensionRating(raw,spec.locale):null
  const candidate=number??suggested
  return <div className={styles.tensionInput} data-relax-tension-field={when}>
   <label>{t[when]} <input aria-label={t[when]} value={raw} onChange={e=>setInput(old=>({...old,[when]:e.target.value}))} placeholder={t.placeholder} maxLength={80} autoComplete="off"/></label>
   {suggested!==null&&<p>{t.proposal}: {suggested}/10</p>}
   {raw.trim()&&candidate===null&&<p role="status">{t.invalid}</p>}
   <div className={styles.tensionChoices}>{Array.from({length:11},(_,n)=><button type="button" key={n} aria-label={t[when]+': '+n+'/10 — '+t.confirm} aria-pressed={state.tension[when]===n} disabled={!ratingReady||navigationBusy||!validTensionTopic(selectedTopic)} onClick={()=>submit(when,n)}>{n}</button>)}</div>
   <button type="button" disabled={!ratingReady||navigationBusy||candidate===null||!validTensionTopic(selectedTopic)} onClick={()=>submit(when,candidate)}>{t.confirm}{candidate!==null?' · '+candidate+'/10':''}</button>
   {attuned&&<button type="button" disabled={!ratingReady||navigationBusy} onClick={()=>skipRating(when)}>{spec.locale==='ru'?'Пропустить оценку':'Skip rating'}</button>}
  </div>
 }
 if(!id||!accountId)return null
 if(liveCompact){
  const when=scopedBefore?'before':scopedAfter?'after':null
  if(!when||!attuned&&legacyDismissed[accountId+':'+id+':'+when])return null
  const ru=spec.locale==='ru', title=ru?'Измерьте напряжение':'Rate your tension'
  if(assessment?.skipOnly)return <section className={styles.liveTensionCard} data-relax-first-screen-rating={when} aria-label={ru?'Необязательная оценка':'Optional rating'}>
   <small>{ru?'Необязательная оценка приостановлена. Пропустите её, если хотите продолжить без ответа.':'The optional rating is paused. You may skip it to continue without an answer.'}</small>
   <button type="button" className={styles.liveTensionSkip} disabled={!ratingReady||navigationBusy} onClick={()=>skipRating(when)}>{ru?'Пропустить оценку':'Skip rating'}</button>
  </section>
  return <section className={styles.liveTensionCard} data-relax-first-screen-rating={when} aria-label={title}>
   <strong>{title} · {t[when]}</strong>
   <small>{ru?'0 — нет напряжения, 10 — максимальное. Выберите цифру или пропустите.':'0 means no tension; 10 means maximum. Select a number or skip.'}</small>
   {!attuned&&<label className={styles.liveTensionTopic}>{ru?'Что оцениваем?':'What are you rating?'} <select aria-label={ru?'Тема оценки':'Rating topic'} value={selectedTopic} disabled={topicLocked||navigationBusy} onChange={e=>setChosenTopic(e.target.value)}>{RELAX_TENSION_TOPICS.map(topic=><option key={topic} value={topic}>{tensionTopicLabel(topic,spec.locale)}</option>)}</select></label>}
   {attuned&&<small>{hasLocalVoice?(ru?'Голосом: сначала нажмите «Сказать число».':'To speak a number, tap Say a number first.'):(ru?'Голосовой ответ в этой оценке недоступен на устройстве.':'Speaking a number is unavailable on this device for this rating.')}</small>}
   <div className={styles.liveTensionChoices} role="group" aria-label={title}>
    {Array.from({length:11},(_,n)=><button key={n} type="button" aria-label={n+'/10'} aria-pressed={state.tension[when]===n} disabled={!ratingReady||navigationBusy||!validTensionTopic(selectedTopic)} onClick={()=>submit(when,n)}>{n}</button>)}
   </div>
   {attuned&&hasLocalVoice&&<button type="button" disabled={!ratingReady||navigationBusy||!localVoiceReady||voiceState==='listening'||voiceState==='checking'}
    onClick={async()=>{
      if(!localVoiceReady||!isAssessmentCurrent?.())return
      const generation=++voiceGeneration.current
      voiceAbort.current?.abort()
      const abort=new AbortController();voiceAbort.current=abort
      const current=()=>voiceGeneration.current===generation&&voiceScopeRef.current===voiceScope&&localVoiceReadyRef.current&&isAssessmentCurrent?.()===true
      setVoiceDraft(null);setVoiceState('checking')
      const cleanup=await choosePrivateTensionVoice({Speech:localTensionRecognition(window),locale:spec.locale,current,signal:abort.signal,
        onDraft:value=>{if(current())setVoiceDraft({scope:voiceScope,value})},onState:state=>{if(current())setVoiceState(state)}})
      if(!current())cleanup?.();else voiceCleanup.current=cleanup
    }}>{ru?'Сказать число':'Say a number'}</button>}
   {scopedVoiceDraft!==null&&voiceState==='confirm'&&<button type="button" onClick={()=>{if(voiceScopeRef.current===voiceScope)submit(when,scopedVoiceDraft)}} disabled={!ratingReady||navigationBusy}>{t.confirm} · {scopedVoiceDraft}/10</button>}
   {voiceState==='listening'&&<small role="status">{ru?'Назовите одно число от 0 до 10.':'Say one number from 0 to 10.'}</small>}
   {['unavailable','retry'].includes(voiceState)&&<small role="status">{ru?'Локальное распознавание недоступно или не распознало число. Можно выбрать цифру.':'Private speech recognition unavailable or unmatched. You can select a number.'}</small>}
   <button type="button" className={styles.liveTensionSkip} disabled={navigationBusy||attuned&&!ratingReady} onClick={()=>skipRating(when)}>{ru?'Пропустить':'Skip'}</button>
  </section>
 }

 const topicSelect=<label>{spec.locale==='ru'?'Тема — одна и та же до и после':'Same topic before and after'} <select value={selectedTopic} disabled={topicLocked||!(beforeOpen||afterOpen)} onChange={e=>setChosenTopic(e.target.value)}><option value="">{spec.locale==='ru'?'Выберите состояние':'Choose a state'}</option>{RELAX_TENSION_TOPICS.map(topic=><option key={topic} value={topic}>{tensionTopicLabel(topic,spec.locale)}</option>)}</select></label>
 if(finished&&afterOpen)return <div ref={resultRef} data-express-relax-tension data-relax-session-finished="true"><ExpressRelaxCompletion spec={spec} state={state} ready={ready} compact={compact} navigationBusy={navigationBusy} onContinue={onContinue} onRate={value=>{if(!navigationBusy)controller.current?.setCoachRating(snapshot,value)}} onRetry={()=>{if(!navigationBusy)void controller.current?.flush()}}>
  {(!attuned||scopedAfter)&&<details open={compact?undefined:!validTensionRating(state.tension.after)}><summary>{spec.locale==='ru'?(compact?'Оценить состояние':'Уточнить оценку после сессии'):(compact?'Rate your state':'Review your after-session rating')}</summary><fieldset disabled={navigationBusy} style={{border:0,margin:0,padding:0,minWidth:0}}>{topicSelect}<p>{t.hint}</p>{ratingInput('after')}</fieldset></details>}
 </ExpressRelaxCompletion></div>
 return <section ref={resultRef} className={styles.card} data-express-relax-tension data-relax-session-finished={finished?'true':'false'}>
  <h3>{finished?t.result:t.title}</h3><p>{t.private}</p>
  {(scopedBefore||scopedAfter||state.tensionTopic)&&<label>{spec.locale==='ru'?'Тема — одна и та же до и после':'Same topic before and after'} <select value={selectedTopic} disabled={topicLocked||!(beforeOpen||afterOpen)} onChange={e=>setChosenTopic(e.target.value)}><option value="">{spec.locale==='ru'?'Выберите состояние':'Choose a state'}</option>{RELAX_TENSION_TOPICS.map(topic=><option key={topic} value={topic}>{tensionTopicLabel(topic,spec.locale)}</option>)}</select></label>}
  <AntiStressTensionSummary before={state.tension.before} after={state.tension.after} locale={spec.locale} comparable={validTensionTopic(state.tensionTopic)}/>
  {(scopedBefore||scopedAfter)&&<p>{t.hint}</p>}
  {scopedBefore&&ratingInput('before')}{scopedAfter&&ratingInput('after')}
  {state.state==='saving'&&<p role="status">{t.saving}</p>}
  {state.state==='saved'&&(validTensionRating(state.savedTension.before)||validTensionRating(state.savedTension.after))&&<p role="status">{t.saved}</p>}
  {state.state==='error'&&<><p role="alert">{t.error}</p><button type="button" onClick={()=>void controller.current?.flush()}>{t.retry}</button></>}
  {finished&&<a href={'/'+spec.locale+'/app/daybook'+(spec.coachId==='caesar'?'':'?program=express-relax')}>{t.archive}</a>}
 </section>
}

