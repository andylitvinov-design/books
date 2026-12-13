'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import Link from 'next/link'
import {getCoachPersona,localCoachText,coachSessionHref} from '@/lib/coaching/persona-registry-public.mjs'
import {getScenarioModule} from '@/lib/coaching/scenario-module-catalog.mjs'
import {createDreamGuidanceAudio,createDreamGuideClock} from '@/lib/coaching/new-year-dream-guidance-audio.mjs'
import {dreamLocalNextIndex,dreamLocalAnswerValid,dreamYes,dreamNo,dreamSkip,dreamSkipAck,dreamFinishText,dreamStopText,dreamStatusChoices,dreamReturnText} from '@/lib/coaching/new-year-dream-local.mjs'
import {checkpointConfirmation} from '@/lib/coaching/coach-course-question-binding.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {useGooglePageAction} from './use-google-page-action'
import {ReikiJoinDialog} from './reiki-join-dialog'
import styles from './new-year-dream-practice.module.css'
const copy={
 ru:{mode:'Самостоятельная практика по сценарию коуча',notice:'Живой голос Gemini для личных ответов пока недоступен. Здесь инструкции и музыка работают без передачи ваших ответов ИИ. Сохранение в личный кабинет — только по вашему отдельному согласию.',start:'Начать практику',next:'Продолжить',quiet:'Начать тихую паузу',skipGuide:'Пропустить этот этап',stop:'Остановить практику',finish:'Завершить',stay:'Остаться ещё немного',save:'Сохранить протокол в My House',saved:'Протокол сохранён',open:'Открыть протокол',error:'Не удалось сохранить или проверить аккаунт. Ваши ответы пока остаются на этой странице.',retry:'Повторить',consent:'Разрешаю сохранить просмотренные ответы в моём кабинете.',review:'Ваши подтверждённые ответы',edit:'Изменить ответ',answer:'Ответить',skip:'Пропустить вопрос',invalid:'Уточните ответ или пропустите вопрос.',music:'Музыкальное сопровождение',musicUnavailable:'Музыка недоступна; практику можно продолжить без неё.',other:'Выбрать другого коуча',back:'К презентации коуча',ground:'Вы можете оставить глаза открытыми. Остановитесь при дискомфорте. Не выполняйте за рулём.',intro:'Сегодня можно уделить время одному желанию. Выберите то, что важно вам, и внутренний ресурс для реального шага. Не нужно добиваться особого состояния.',feel:'Как вы себя чувствуете после практики? Можно не отвечать.',noGuarantee:'Образы — метафоры, а не обещание исполнения желания.',skipped:'Пропущено',time:'Прошло',waiting:'Возвращайтесь в своём темпе.',unsaved:'Пока не сохранено. При уходе со страницы ответы будут потеряны.',signError:'Не удалось войти. Попробуйте ещё раз.',saveNone:'Нет подтверждённых ответов для сохранения.',before:'Перед практикой'},
 en:{mode:'Self-guided practice based on your coach’s scenario',notice:'Personal Gemini live voice is not available yet. The instructions and music run without sending your answers to AI. Saving to your account requires separate consent.',start:'Start practice',next:'Continue',quiet:'Begin quiet interval',skipGuide:'Skip this stage',stop:'Stop practice',finish:'Finish',stay:'Stay a little longer',save:'Save protocol to My House',saved:'Protocol saved',open:'Open protocol',error:'Could not save or verify your account. Your answers remain on this page for now.',retry:'Retry',consent:'I agree to save my reviewed answers to my account.',review:'Your reviewed answers',edit:'Change answer',answer:'Answer',skip:'Skip this question',invalid:'Clarify your answer or skip the question.',music:'Background music',musicUnavailable:'Music is unavailable; you can continue without it.',other:'Choose another coach',back:'Back to coach presentation',ground:'You can keep your eyes open. Stop if uncomfortable. Do not practice while driving.',intro:'Make a little time for one wish today. Choose what matters to you and an inner resource for a realistic step. There is no need to achieve a particular feeling.',feel:'How are you feeling after the practice? You can skip this.',noGuarantee:'Images are metaphors, not promises that a wish will come true.',skipped:'Skipped',time:'Elapsed',waiting:'Return at your own pace.',unsaved:'Not saved yet. Leaving this page will discard your answers.',signError:'Could not sign in. Please try again.',saveNone:'No reviewed answers to save.',before:'Before the practice'},
 es:{mode:'Práctica autónoma basada en el escenario del coach',notice:'La voz en directo de Gemini para respuestas personales aún no está disponible. Las instrucciones y la música funcionan sin enviar sus respuestas a la IA. Guardarlas en su cuenta requiere un consentimiento aparte.',start:'Iniciar práctica',next:'Continuar',quiet:'Iniciar pausa tranquila',skipGuide:'Omitir esta etapa',stop:'Detener práctica',finish:'Terminar',stay:'Quedarme un poco más',save:'Guardar protocolo en My House',saved:'Protocolo guardado',open:'Abrir protocolo',error:'No se pudo guardar o verificar su cuenta. Sus respuestas siguen en esta página por ahora.',retry:'Reintentar',consent:'Acepto guardar mis respuestas revisadas en mi cuenta.',review:'Sus respuestas revisadas',edit:'Cambiar respuesta',answer:'Responder',skip:'Omitir la pregunta',invalid:'Aclare su respuesta u omita la pregunta.',music:'Música ambiental',musicUnavailable:'La música no está disponible; puede continuar sin ella.',other:'Elegir otro coach',back:'Volver a la presentación',ground:'Puede mantener los ojos abiertos. Deténgase si siente malestar. No practique mientras conduce.',intro:'Dedique un poco de tiempo a un deseo. Elija lo que le importa y un recurso interior para un paso realista. No necesita alcanzar un estado particular.',feel:'¿Cómo se siente después de la práctica? Puede omitir la respuesta.',noGuarantee:'Las imágenes son metáforas, no promesas de que un deseo se cumplirá.',skipped:'Omitido',time:'Transcurrido',waiting:'Regrese a su ritmo.',unsaved:'Aún no se ha guardado. Salir de la página descartará las respuestas.',signError:'No se pudo iniciar sesión. Inténtelo otra vez.',saveNone:'No hay respuestas revisadas para guardar.',before:'Antes de la práctica'}
}
const clock=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
const a=content=>({role:'assistant',content,mode:'offline'})
const u=content=>({role:'user',content})
export default function InteractiveGuidedPractice({locale='en',coachId='mira',scenarioId='new-year-dream-session'}){
 const definition=getScenarioModule(scenarioId)
 if(!definition)throw Error('SCENARIO_MODULE_INVALID')
 const lang=copy[locale]?locale:'en',t=copy[lang],card=definition.card(lang),music=definition.music
 const scenario=useMemo(()=>definition.scenario(lang),[definition,lang]),steps=useMemo(()=>definition.flow.steps(lang),[definition,lang])
 const fields=useMemo(()=>definition.blueprint(lang).checkpoints,[definition,lang])
 const name=localCoachText(getCoachPersona(coachId)?.name,lang)
 const [index,setIndex]=useState(-1),[owner,setOwner]=useState(null),[turns,setTurns]=useState([]),[input,setInput]=useState(''),[candidate,setCandidate]=useState(null)
 const [consent,setConsent]=useState(false),[stopped,setStopped]=useState(false),[elapsed,setElapsed]=useState(0),[guideStarted,setGuideStarted]=useState(false),[quietRemaining,setQuietRemaining]=useState(0)
 const [musicEnabled,setMusicEnabled]=useState(false),[musicUnavailable,setMusicUnavailable]=useState(false),[notice,setNotice]=useState(''),[finishNo,setFinishNo]=useState(false)
 const trackAvailable=steps.some(s=>s.kind==='guide'&&Boolean(definition.audio.track(lang,coachId,s.stage)))
 const musicCopy=lang==='ru'?{title:'That Zen Moment',note:'Мягкая медитативная музыка. Доступна после прослушивания и одобрения записи владельцем библиотеки.',withMusic:'Да, начать с музыкой',without:'Да, без музыки',source:'Запись и авторство',toggle:'Музыкальное сопровождение',checking:'Проверяем доступность музыки…',unavailable:'Одобренная запись пока недоступна.'}:lang==='es'?{title:'That Zen Moment',note:'Música suave de meditación, disponible tras la aprobación de la grabación.',withMusic:'Sí, comenzar con música',without:'Sí, sin música',source:'Grabación y autoría',toggle:'Acompañamiento musical',checking:'Comprobando la música…',unavailable:'La grabación aprobada aún no está disponible.'}:{title:'That Zen Moment',note:'Gentle meditation music, available after the recording has been listened to and approved.',withMusic:'Yes, begin with music',without:'Yes, without music',source:'Recording and attribution',toggle:'Music accompaniment',checking:'Checking music availability…',unavailable:'The approved recording is not available yet.'}
 const [musicAdmission,setMusicAdmission]=useState(music?'checking':'unavailable')
 const [voiceEnabled,setVoiceEnabled]=useState(trackAvailable),[voiceStatus,setVoiceStatus]=useState('idle')
 const voiceCopy=lang==='ru'?{label:'Озвучивание медитации голосом коуча',loading:'Готовим голос коуча…',playing:'Коуч ведёт медитацию',unavailable:'Запись голоса пока недоступна. Можно продолжить с текстом и музыкой.',note:'Звучат заранее подготовленные общие инструкции. Ваши ответы и желание не передаются Google.'}:lang==='es'?{label:'Narración de la meditación',loading:'Preparando la voz…',playing:'El coach guía la meditación',unavailable:'La grabación no está disponible. Puede continuar con el texto y la música.',note:'Instrucciones generales grabadas. Sus respuestas no se envían a Google.'}:{label:'Coach meditation narration',loading:'Preparing your coach’s voice…',playing:'Your coach is guiding the meditation',unavailable:'The recording is unavailable. Continue with text and music.',note:'Recorded general instructions only. Your answers and wish are not sent to Google.'}
 const [completed,setCompleted]=useState(false),[storageConsent,setStorageConsent]=useState(false),[saving,setSaving]=useState(false),[saved,setSaved]=useState(false),[saveError,setSaveError]=useState(false)
 const state=useRef({id:null,startedAt:null,start:0}),guidanceAudio=useRef(null),guideTiming=useRef(null),musicPreference=useRef(false),voicePreference=useRef(trackAvailable),snapshot=useRef(null),mounted=useRef(true),busySave=useRef(false)
 const step=steps[index],running=index>=0&&!completed
 const musicConsentStep=running&&step?.field?.kind==='consent'
 useEffect(()=>{
  if(!musicConsentStep||!music)return
  const controller=new AbortController();let current=true
  setMusicAdmission('checking')
  void music.find({signal:controller.signal}).then(row=>{if(current)setMusicAdmission(row?'available':'unavailable')},()=>{if(current)setMusicAdmission('unavailable')})
  return()=>{current=false;controller.abort()}
 },[musicConsentStep,music])
 const gate=useGooglePageAction({locale:lang,continuation:'my-coach-action',kind:'program',onAuthorized:async action=>{
  if(action.coachId!==coachId||state.current.id)return
  const profile=await appFetch('bootstrap?view=portrait')
  if(!mounted.current||state.current.id||!profile?.account?.id)throw Error('ACCOUNT_REQUIRED')
  state.current={id:crypto.randomUUID(),startedAt:new Date().toISOString(),start:performance.now()}
  setOwner(profile.account.id);setTurns([a(definition.intro?.[lang]??card.description)]);setIndex(0)
 }})
 const releaseMusic=()=>{guidanceAudio.current?.dispose();guidanceAudio.current=null}
 function resetQuiet(){guideTiming.current=null;setGuideStarted(false);setQuietRemaining(0);setVoiceStatus('idle')}
 function updateNarration(status){
  if(!mounted.current||!guideTiming.current)return
  const timing=guideTiming.current.observe(status,performance.now())
  setVoiceStatus(timing.phase);setQuietRemaining(timing.remaining)
 }
 function getGuidanceAudio(){
  if(!guidanceAudio.current)guidanceAudio.current=createDreamGuidanceAudio({
   sessionId:state.current.id,release:definition.release,enabled:musicPreference.current,createMusic:music?.create??(()=>null),isGuideStage:definition.guideStage,
   narrationEnabled:voicePreference.current,narrationTrack:guide=>definition.audio.track(lang,coachId,guide.stage),
   onNarrationStatus:updateNarration,
   createContext:()=>{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('NO_AUDIO');return new Audio()},
   visible:()=>mounted.current&&document.visibilityState==='visible',
   onUnavailable:()=>{if(mounted.current)setMusicUnavailable(true)},
   onInterrupted:()=>{if(mounted.current)resetQuiet()}
  })
  return guidanceAudio.current
 }
 function beginGuide(next,permission){
  if(!state.current.id||next?.kind!=='guide'||permission!==true||document.visibilityState!=='visible'||guideTiming.current)return
  const expectsVoice=trackAvailable&&voicePreference.current
  guideTiming.current=createDreamGuideClock(next.seconds,{startedAt:performance.now(),expectsVoice})
  setGuideStarted(true);setVoiceStatus(expectsVoice?'loading':'idle');setQuietRemaining(next.seconds)
  if(musicPreference.current)setMusicUnavailable(false)
  void getGuidanceAudio().enter(next,permission)
 }
 function resetField(){setInput('');setCandidate(null);setNotice('');resetQuiet();setFinishNo(false)}
 function advance(added=[],permission=consent,stopFlag=stopped){
  setTurns(previous=>[...previous,...added])
  const nextIndex=dreamLocalNextIndex(steps,index,permission,stopFlag),next=steps[nextIndex]
  resetField();guidanceAudio.current?.leave(next,permission&&!stopFlag)
  setIndex(nextIndex)
  // Every confirmed entry into guidance is a real user gesture. Start the
  // soundtrack and optional quiet interval immediately, not on a second click.
  if(!stopFlag&&next?.kind==='guide'&&permission===true)beginGuide(next,permission)
 }
 function stopPractice(){
  if(!running)return
  resetField();releaseMusic()
  setTurns(previous=>[...previous,u(dreamStopText(lang))]);setStopped(true);setConsent(false)
  // An explicit stop is never blocked by a timer or unanswered fields.
  const returnIndex=steps.findIndex(s=>s.id==='return')
  if(index<returnIndex)setIndex(returnIndex)
  else setIndex(steps.findIndex(s=>s.kind==='finish'))
 }
 useEffect(()=>{
  mounted.current=true
  return()=>{mounted.current=false;releaseMusic()}
 },[])
 useEffect(()=>{
  if(!running)return
  const tick=()=>{
   const now=performance.now();setElapsed(Math.floor(Math.max(0,now-state.current.start)/1000))
   const timing=guideTiming.current?.snapshot(now)
   if(!timing)return
   if(timing.loadingExpired){guidanceAudio.current?.cancelNarrationLoad();updateNarration('unavailable');return}
   setQuietRemaining(timing.remaining)
  }
  tick()
  const interval=setInterval(tick,250)
  return()=>clearInterval(interval)
 },[running])
 useEffect(()=>{
  if(!running)return
  const park=()=>{resetQuiet();guidanceAudio.current?.park()}
  const visibility=()=>{if(document.visibilityState==='hidden')park()}
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',park)
  return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',park)}
 },[running])
 // Questions are silent; the timer only ends an interval, never advances the scenario.
 useEffect(()=>{
  if(running&&step?.kind==='guide'&&guideStarted&&quietRemaining===0&&voiceStatus!=='playing'&&voiceStatus!=='loading')guidanceAudio.current?.silence()
 },[running,step?.kind,guideStarted,quietRemaining,voiceStatus])
 function beginQuiet(){
  if(running&&step?.kind==='guide'&&consent&&!stopped&&!guideStarted)beginGuide(step,consent)
 }
 function toggleMusic(value){
  musicPreference.current=value;setMusicEnabled(value)
  if(value)setMusicUnavailable(false)
  if(guidanceAudio.current)void guidanceAudio.current.setEnabled(value)
  else if(value&&running&&step?.kind==='guide'&&consent&&!stopped&&guideStarted&&quietRemaining>0)void getGuidanceAudio().enter(step,consent)
 }
 function toggleVoice(value){
  voicePreference.current=value;setVoiceEnabled(value)
  const timing=guideTiming.current?.snapshot(performance.now())
  if(timing){
   if(!value)updateNarration('idle')
   else if(timing.remaining>0&&!timing.busy)updateNarration('loading')
  }
  if(guidanceAudio.current)void guidanceAudio.current.setNarrationEnabled(value)
 }
 function chooseConsent(value,withMusic=false){
  if(step?.field?.kind!=='consent')return
  const yes=value===dreamYes(lang)
  musicPreference.current=yes&&withMusic===true&&musicAdmission==='available';setMusicEnabled(musicPreference.current)
  setConsent(yes)
  advance([a(step.field.question),u(value)],yes)
 }
 function chooseAnswer(value){
  const answer=value.trim()
  if(!step?.field||!dreamLocalAnswerValid(step.field,answer,lang)){setNotice(t.invalid);return}
  setCandidate(answer);setNotice('')
 }
 function confirmAnswer(){
  if(candidate===null||!step?.field)return
  const q=step.field.question
  advance([a(q),u(candidate),a(checkpointConfirmation(q,candidate,lang)),u(dreamYes(lang))])
 }
 function skipField(){
  if(!step?.field)return
  advance([a(step.field.question),u(dreamSkip(lang)),a(dreamSkipAck(lang))])
  setNotice(dreamSkipAck(lang))
 }
 function finish(){
  if(step?.kind!=='finish'||completed)return
  resetQuiet();releaseMusic()
  const final=[...turns,a(step.text),u(dreamYes(lang)),a(dreamFinishText(lang))]
  const now=new Date().toISOString()
  snapshot.current=definition.flow.protocol({id:state.current.id,personaId:coachId,locale:lang,startedAt:state.current.startedAt,completedAt:now,durationSeconds:Math.min(7200,Math.floor((performance.now()-state.current.start)/1000)),turns:final})
  setTurns(final);setCompleted(true)
 }
 async function save(){
  if(busySave.current||saved||!snapshot.current||!owner||!storageConsent)return
  busySave.current=true;setSaving(true);setSaveError(false)
  try{
   const result=await appFetch('my-coach/protocol',{action:'save',consent:true,protocol:snapshot.current},'POST',{accountId:owner})
   if(result?.saved!==true||result.id!==snapshot.current.id)throw Error('SAVE_NOT_ACKNOWLEDGED')
   if(mounted.current)setSaved(true)
  }catch{if(mounted.current)setSaveError(true)}
  finally{busySave.current=false;if(mounted.current)setSaving(false)}
 }
 const reviewed=definition.flow.derive(turns,lang)?.events||[]
 const stage=scenario.stages.find(s=>s.id===step?.stage)
 const hasAnswers=reviewed.some(e=>e.status==='confirmed'&&e.fieldId!=='practice_consent')
 return <main className={styles.shell} data-interactive-guided-practice={scenarioId} data-new-year-dream-practice={scenarioId==='new-year-dream-session'?true:undefined} data-dream-release={definition.release}>
  <header className={styles.header}><span>MY COACH · {card.duration} · {card.price}</span><h1>{card.title}</h1><p>{name} · {t.mode}</p></header>
  {index<0?<section className={styles.panel}><p>{card.description}</p><p>{t.notice}</p><p>{t.ground} {t.noGuarantee}</p>
   <button type="button" className={styles.primary} disabled={gate.busy} onClick={()=>void gate.begin({coachId})}>{t.start}</button>
   {gate.error&&!gate.open&&<p role="alert">{t.signError}</p>}
   {gate.open&&<ReikiJoinDialog mode="coach" locale={lang} busy={gate.busy} error={gate.error?t.signError:''} onGoogle={()=>void gate.signIn()} onDismiss={gate.dismiss}/>}
  </section>:completed?<section className={styles.panel} data-dream-completion>
   <h2>{dreamFinishText(lang)}</h2><p>{t.review}</p>
   <dl className={styles.review}>{fields.map(f=>{const e=reviewed.findLast(v=>v.fieldId===f.id);return e?<div key={f.id}><dt>{f.label}</dt><dd>{e.status==='confirmed'?e.quote:t.skipped}</dd></div>:null})}</dl>
   {!saved&&hasAnswers&&<><label className={styles.check}><input type="checkbox" checked={storageConsent} disabled={saving} onChange={e=>setStorageConsent(e.target.checked)}/>{t.consent}</label><button type="button" className={styles.primary} disabled={!storageConsent||saving} onClick={()=>void save()}>{t.save}</button><p>{t.unsaved}</p></>}
   {!hasAnswers&&<p>{t.saveNone}</p>}
   {saveError&&<p role="alert">{t.error}</p>}
   {saved&&<><p role="status">{t.saved}</p><Link className={styles.primary} href={'/'+lang+'/app/protocols/'+state.current.id}>{t.open}</Link></>}
  </section>:<section className={styles.panel} data-dream-stage={step?.stage} data-dream-step={step?.id}>
   <div className={styles.progress}><span>{stage?.title}</span><span>{t.time} {clock(elapsed)} / {clock(definition.time.target)}</span></div>
   <progress max={steps.length} value={Math.max(0,index)} aria-label={stage?.title}/>
   {step?.kind==='guide'?<>
    <h2>{stage?.title}</h2><p>{step.text}</p>
    {step.stage==='archetype'&&scenario.archetypes?.length>0&&<p className={styles.examples}>{scenario.archetypes.map(x=>x.label+' — '+x.quality).join(' · ')}</p>}
    {music&&<><label className={styles.check}><input type="checkbox" checked={musicEnabled} disabled={musicAdmission!=='available'} onChange={e=>toggleMusic(e.target.checked)}/>{musicCopy.toggle}</label><p className={styles.examples}>{musicCopy.note}</p></>}
    {trackAvailable?<label className={styles.check}><input type="checkbox" checked={voiceEnabled} onChange={e=>toggleVoice(e.target.checked)}/>{voiceCopy.label}</label>:<p>{voiceCopy.unavailable}</p>}
    {voiceStatus!=='idle'&&<p role="status">{voiceCopy[voiceStatus]}</p>}
    {musicUnavailable&&<p role="status">{t.musicUnavailable}</p>}
    {!guideStarted?<button type="button" className={styles.primary} onClick={beginQuiet}>{t.quiet}</button>:<><p role="timer" className={styles.timer}>{clock(quietRemaining)}</p><button type="button" className={styles.primary} disabled={quietRemaining>0||voiceStatus==='playing'||voiceStatus==='loading'} onClick={()=>advance([a(step.text)])}>{t.next}</button></>}
    <button type="button" className={styles.secondary} onClick={()=>advance([])}>{t.skipGuide}</button>
   </>:step?.kind==='return'?<>
    <h2>{stage?.title}</h2><p>{dreamReturnText(lang)}</p><button type="button" className={styles.primary} onClick={()=>{releaseMusic();advance([a(step.text)])}}>{t.next}</button>
   </>:step?.kind==='finish'?<>
    <h2>{step.text}</h2><button type="button" className={styles.primary} onClick={finish}>{dreamYes(lang)} · {t.finish}</button><button type="button" className={styles.secondary} onClick={()=>{if(!finishNo){setTurns(previous=>[...previous,a(step.text),u(dreamNo(lang)),a(t.waiting)]);setFinishNo(true)}}}>{dreamNo(lang)} · {t.stay}</button>{finishNo&&<p role="status">{t.waiting}</p>}
   </>:step?.field?<>
    <h2>{step.field.question}</h2>
    {step.field.kind==='consent'?<><p>{t.ground}</p>{music&&<><p><strong>{music.track.title}</strong></p><p className={styles.examples}>{music.track.performer}. {musicCopy.note} <a href={music.track.sourcePage} target="_blank" rel="noreferrer">{musicCopy.source}</a> · <a href={music.track.licenseUrl} target="_blank" rel="noreferrer">{music.track.license}</a></p></>}{trackAvailable?<label className={styles.check}><input type="checkbox" checked={voiceEnabled} onChange={e=>toggleVoice(e.target.checked)}/>{voiceCopy.label}</label>:<p>{voiceCopy.unavailable}</p>}<p>{voiceCopy.note}</p>{music&&musicAdmission!=='available'&&<p role="status">{musicAdmission==='checking'?musicCopy.checking:musicCopy.unavailable}</p>}{musicAdmission==='available'&&<button type="button" className={styles.primary} onClick={()=>chooseConsent(dreamYes(lang),true)}>{musicCopy.withMusic}</button>}<button type="button" className={musicAdmission==='available'?styles.secondary:styles.primary} data-dream-consent-without-music onClick={()=>chooseConsent(dreamYes(lang),false)}>{music?musicCopy.without:dreamYes(lang)+' · '+t.start}</button><button type="button" className={styles.secondary} onClick={()=>chooseConsent(dreamNo(lang))}>{dreamNo(lang)}</button></>:candidate!==null?<>
     <p>{checkpointConfirmation(step.field.question,candidate,lang)}</p><button type="button" className={styles.primary} onClick={confirmAnswer}>{dreamYes(lang)}</button><button type="button" className={styles.secondary} onClick={()=>{setInput(candidate);setCandidate(null)}}>{t.edit}</button>
    </>:<>
     {step.field.kind==='rating'?<div className={styles.ratings}>{Array.from({length:11},(_,i)=><button key={i} type="button" className={styles.secondary} onClick={()=>chooseAnswer(String(i))}>{i}</button>)}</div>:step.field.id==='practice_status'?<div className={styles.choices}>{(stopped?dreamStatusChoices(lang).slice(3):!consent?dreamStatusChoices(lang).slice(2,3):dreamStatusChoices(lang)).map(value=><button key={value} type="button" className={styles.secondary} onClick={()=>chooseAnswer(value)}>{value}</button>)}</div>:<form onSubmit={e=>{e.preventDefault();chooseAnswer(input)}}><textarea aria-label={step.field.label} maxLength={1200} rows={4} value={input} onChange={e=>setInput(e.target.value)}/><button className={styles.primary} type="submit" disabled={!input.trim()}>{t.answer}</button></form>}
     <button type="button" className={styles.secondary} onClick={skipField}>{t.skip}</button>
    </>}
   </>:null}
   {notice&&<p role="status">{notice}</p>}
   {step?.kind!=='finish'&&<button type="button" className={styles.stop} onClick={stopPractice}>{t.stop}</button>}
   {elapsed>=definition.time.closureBy&&step?.kind!=='finish'&&<p role="status">{t.waiting}</p>}
  </section>}
  <footer className={styles.footer}><Link href={coachSessionHref(lang,coachId)}>{t.back}</Link><Link href={'/'+lang+'/my-coach'}>{t.other}</Link></footer>
 </main>
}
