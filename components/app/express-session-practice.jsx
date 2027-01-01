'use client'
import Link from 'next/link'
import {Play,Square} from 'lucide-react'
import {useRouter} from 'next/navigation'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {localVoice} from '@/lib/assessments/assessment-audio.mjs'
import {useEffect,useReducer,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {progressJournalDraft} from '@/lib/app/personal-progress-events.mjs'
import {expressSessionPractice,initialExpressPractice,moveExpressPractice,createExpressPracticeTimer} from '@/lib/coaching/express-relax-practice.mjs'
import styles from './express-session-practice.module.css'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import goldenStyles from './discovery-golden-frame.module.css'

const COPY={
 en:{course:'Express Anti-Stress',session:'Session',practice:'Practice',step:'Step',of:'of',back:'Back to Express Relax',previous:'Previous',next:'Next',finish:'Finish practice',stop:'Stop practice',restart:'Start again',finished:'Practice finished',stopped:'Practice stopped',safety:'Go at your own pace. Keep your breathing natural and stop if anything feels uncomfortable.',done:'Take a moment to notice how you feel. This self-guided practice does not mark a coaching session complete.',pause:'You can rest or return whenever you wish.'},
 ru:{course:'Экспресс-антистресс',session:'Занятие',practice:'Практика',step:'Шаг',of:'из',back:'К практикам Express Relax',previous:'Назад',next:'Далее',finish:'Завершить практику',stop:'Остановить практику',restart:'Начать заново',finished:'Практика завершена',stopped:'Практика остановлена',safety:'Двигайтесь в удобном темпе. Дышите естественно. Если почувствуете дискомфорт, остановитесь.',done:'Заметьте, как вы себя чувствуете. Самостоятельная практика не отмечает сессию с коучем как завершённую.',pause:'Можно отдохнуть или вернуться к практике позже.'},
 es:{course:'Antiestrés exprés',session:'Sesión',practice:'Práctica',step:'Paso',of:'de',back:'Volver a Express Relax',previous:'Anterior',next:'Siguiente',finish:'Terminar la práctica',stop:'Detener la práctica',restart:'Empezar de nuevo',finished:'Práctica terminada',stopped:'Práctica detenida',safety:'Ve a tu ritmo. Respira con naturalidad y detente si algo te resulta incómodo.',done:'Nota cómo te sientes. Esta práctica individual no marca una sesión con el coach como completada.',pause:'Puedes descansar o volver cuando quieras.'}
}
const TIMER={
 en:{optional:'Optional rest timer',start:'Rest for a minute',pause:'Pause timer',resume:'Resume timer',ready:'Continue whenever you wish.',duration:'About 1 minute',rating:'How useful was this practice? (optional)',notRated:'Not rated',total:'3 exercises · about 3 minutes'},
 ru:{optional:'Таймер отдыха по желанию',start:'Минута отдыха',pause:'Пауза таймера',resume:'Продолжить таймер',ready:'Продолжайте, когда вам удобно.',duration:'Около 1 минуты',rating:'Насколько полезна была практика? (необязательно)',notRated:'Без оценки',total:'3 упражнения · около 3 минут'},
 es:{optional:'Temporizador opcional',start:'Un minuto de descanso',pause:'Pausar temporizador',resume:'Reanudar temporizador',ready:'Continúa cuando quieras.',duration:'Aproximadamente 1 minuto',rating:'¿Qué utilidad tuvo la práctica? (opcional)',notRated:'Sin valoración',total:'3 ejercicios · unos 3 minutos'}
}
const AUDIO={
 en:{coach:'Your coach',listen:'Listen to the practice',stop:'Stop audio',loading:'Loading audio…',error:'Coach recording unavailable. Read the text or use the device voice.',device:'Read with device voice',local:'Device voice (not the coach recording)',free:'Free audio'},
 ru:{coach:'Ваш коуч',listen:'Слушать практику',stop:'Остановить аудио',loading:'Загружаем аудио…',error:'Запись коуча недоступна. Продолжите по тексту или включите голос устройства.',device:'Озвучить голосом устройства',local:'Голос устройства (не запись коуча)',free:'Бесплатное аудио'},
 es:{coach:'Tu coach',listen:'Escuchar la práctica',stop:'Detener audio',loading:'Cargando audio…',error:'Grabación no disponible. Lee el texto o usa la voz del dispositivo.',device:'Leer con la voz del dispositivo',local:'Voz del dispositivo (no es la del coach)',free:'Audio gratis'}
}
const PORTRAITS={mira:'mira-still.webp',harry:'harry-soft-still.webp',sofia:'sofia-still.webp',alex:'alex-still.webp',merlin:'merlin-still.webp',genie:'genie-calm-loop-poster.webp',max:'max-still.webp'}
function PracticeAudio({lang,coachId,slide,edition,name}){
 const t=AUDIO[lang],audio=useRef(null),local=useRef(null),epoch=useRef(0),[status,setStatus]=useState('idle'),[duration,setDuration]=useState(null)
 function stop(){epoch.current++;const a=audio.current;if(a){a.onended=null;a.onerror=null;a.onplaying=null;a.onloadedmetadata=null;a.pause();a.removeAttribute('src');a.load();audio.current=null}if(local.current){local.current.onend=null;local.current.onerror=null;window.speechSynthesis?.cancel();local.current=null}}
 useEffect(()=>{const hide=()=>{if(document.visibilityState==='hidden'){stop();setStatus('idle')}};const leave=()=>{stop();setStatus('idle')};document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',leave);return()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',leave);stop()}},[])
 function play(){
  stop();setDuration(null);if(lang==='es'||slide.recorded===false){setStatus('error');return}const token=epoch.current,a=new Audio();audio.current=a;setStatus('loading')
  const valid=()=>token===epoch.current
  a.onplaying=()=>{if(valid())setStatus('playing')};a.onended=()=>{if(valid())setStatus('idle')};a.onerror=()=>{if(valid()){stop();setStatus('error')}};a.onloadedmetadata=()=>{if(valid()&&Number.isFinite(a.duration))setDuration(Math.round(a.duration))}
  a.src='/api/coaching/practice-audio/'+lang+'/'+coachId+'/'+encodeURIComponent(slide.id)+'?edition='+encodeURIComponent(edition)
  a.play().catch(()=>{if(valid()){stop();setStatus('error')}})
 }
 function device(){
  stop();setDuration(null);const synth=window.speechSynthesis,selected=synth&&localVoice(synth.getVoices(),lang)
  if(!selected||typeof window.SpeechSynthesisUtterance!=='function'){setStatus('error');return}
  const token=epoch.current,u=new window.SpeechSynthesisUtterance(slide.instruction);local.current=u;u.voice=selected;u.lang=selected.lang;u.rate=.9
  u.onend=()=>{if(token===epoch.current){local.current=null;setStatus('idle')}};u.onerror=()=>{if(token===epoch.current){local.current=null;setStatus('error')}};setStatus('local');synth.speak(u)
 }
 const busy=['loading','playing','local'].includes(status)
 return <div className={styles.audioBlock} data-practice-audio={status}>
  {slide.recorded!==false&&<button type="button" className={styles.audioPlayer} aria-label={busy?t.stop:t.listen} onClick={()=>{if(busy){stop();setStatus('idle')}else play()}}>
   <span className={styles.play}>{busy?<Square size={20} fill="currentColor" aria-hidden="true"/>:<Play size={22} fill="currentColor" aria-hidden="true"/>}</span>
   <span className={styles.audioText}><strong>{name} · {t.free}</strong><small>{busy?(status==='loading'?t.loading:status==='local'?t.local:t.stop):t.listen}</small></span>
   <span className={styles.wave} aria-hidden="true">{[12,20,14,28,18,25,10,19,13,8].map((h,i)=><i key={i} style={{height:h}}/>)}</span>{duration!==null&&<span className={styles.audioTime}>{Math.floor(duration/60)}:{String(duration%60).padStart(2,'0')}</span>}
  </button>}
  {(status==='error'||slide.recorded===false)&&<><small role="status">{t.error}</small><button type="button" className={styles.device} onClick={device}>{t.device}</button></>}
 </div>
}

function PracticeTimer({seconds,lang}){
 const t=TIMER[lang],timer=useRef(null)
 if(!timer.current)timer.current=createExpressPracticeTimer(seconds)
 const [clock,setClock]=useState(()=>timer.current.snapshot())
 useEffect(()=>{
  if(!clock.running)return
  const tick=setInterval(()=>setClock(timer.current.sample()),250)
  return()=>clearInterval(tick)
 },[clock.running])
 useEffect(()=>{
  const pause=()=>setClock(timer.current.pause())
  const visibility=()=>{if(document.visibilityState!=='visible')pause()}
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pause)
  return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pause);timer.current.pause()}
 },[])
 const toggle=()=>setClock(clock.running?timer.current.pause():timer.current.start())
 return <div className={styles.timer} data-practice-timer data-running={String(clock.running)}>
  <span>{t.optional}</span><div className={styles.timerRow}><strong aria-label={t.optional}>{Math.floor(clock.remaining/60)}:{String(clock.remaining%60).padStart(2,'0')}</strong>
   {!clock.done&&<button type="button" data-practice-timer-action onClick={toggle}>{clock.running?t.pause:clock.remaining===seconds?t.start:t.resume}</button>}</div>
  {clock.done&&<small role="status">{t.ready}</small>}
 </div>
}
const SAVE={
 en:{save:'Save completed practice',saving:'Saving and checking…',saved:'Practice saved in your profile',error:'Save not confirmed. Retry the same record.',retry:'Retry save',unknown:'Practice unavailable.'},
 ru:{save:'Сохранить выполненную практику',saving:'Сохраняем и проверяем…',saved:'Практика сохранена в профиле',error:'Сохранение не подтверждено. Повторите ту же запись.',retry:'Повторить сохранение',unknown:'Практика недоступна.'},
 es:{save:'Guardar práctica realizada',saving:'Guardando y comprobando…',saved:'Práctica guardada en tu perfil',error:'Guardado sin confirmar. Reintenta el mismo registro.',retry:'Reintentar guardado',unknown:'Práctica no disponible.'}
}
export default function ExpressSessionPractice({accountId,locale,coachId,practiceNumber=null,onSaved}){
 const router=useRouter()
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],copy=SAVE[lang],practice=expressSessionPractice(lang,coachId,practiceNumber),total=practice?.slides.length||0
 const back=practice?.returnHref||'/'+lang+'/app/daybook?program=express-relax'
 const [state,dispatch]=useReducer((current,action)=>moveExpressPractice(current,action,total),undefined,initialExpressPractice)
 const [status,setStatus]=useState('idle'),[usefulness,setUsefulness]=useState(''),ctxRef=useRef(null),pending=useRef(null),busy=useRef(false)
 useEffect(()=>{
  if(!accountId||!practice)return
  const c=new AbortController(),ctx={accountId,c,saver:createJournalSaver((path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:c.signal}),accountId)}
  ctxRef.current=ctx;pending.current=null;busy.current=false
  return()=>{c.abort();ctx.saver.discard();if(ctxRef.current===ctx)ctxRef.current=null}
 },[accountId,coachId,lang])
 async function save(){
  const ctx=ctxRef.current
  if(!ctx||ctx.accountId!==accountId||busy.current||!practice||state.phase!=='finished'||status==='saved')return
  busy.current=true;setStatus('saving')
  try{
   if(!pending.current){
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
    pending.current=progressJournalDraft({type:'practice',coachId,practiceEdition:practice.edition,...(practice.practiceId?{practiceId:practice.practiceId}:{}),minutes:null,usefulness:usefulness===''?null:Number(usefulness)},{id:crypto.randomUUID(),goalId:null,locale:lang,timezone,localDay:localJournalDay(new Date().toISOString(),timezone)})
   }
   const entry=await ctx.saver.save(pending.current)
   if(ctxRef.current!==ctx||ctx.c.signal.aborted)return
   pending.current=null;setStatus('saved');onSaved?.(entry)
  }catch{if(ctxRef.current===ctx&&!ctx.c.signal.aborted)setStatus('error')}
  finally{if(ctxRef.current===ctx)busy.current=false}
 }
 function restart(){
  if(busy.current||status==='saving'||status==='error')return
  pending.current=null;setUsefulness('');setStatus('idle');dispatch('restart')
 }
 const heading=useRef(null),first=useRef(true)
 useEffect(()=>{if(first.current){first.current=false;return}heading.current?.focus({preventScroll:true})},[state.index,state.phase])
 const active=state.phase==='active',last=state.index===total-1
 const name=localCoachText(getCoachPersona(coachId)?.name,lang)||coachId
 if(!accountId||!practice)return <section className={styles.root}><Link href={back}>{t.back}</Link><p role="status">{copy.unknown}</p></section>
 const primary=goldenStyles.primary+" hh-design-primary-action"
 const footer=active?<><button type="button" className={primary} data-practice-next onClick={()=>dispatch('next')}>{last?t.finish:t.next} →</button><div className={goldenStyles.footerRow}><button type="button" data-practice-previous disabled={state.index===0} onClick={()=>dispatch('previous')}>← {t.previous}</button><button type="button" data-practice-stop onClick={()=>dispatch('stop')}>{t.stop}</button></div></>:<>
  {state.phase==='finished'&&status!=='saved'?<button type="button" className={primary} data-practice-save disabled={status==='saving'} onClick={()=>void save()}>{status==='saving'?copy.saving:status==='error'?copy.retry:copy.save}</button>:<Link className={primary} href={back} prefetch={false}>{t.back}</Link>}
  <div className={goldenStyles.footerRow}><button type="button" data-practice-restart disabled={status==='saving'||status==='error'} onClick={restart}>{t.restart}</button></div>
 </>

 return <DiscoveryGoldenFrame locale={lang} courseTitle={t.course} title={practice.number+'/'+practice.totalSessions+' · '+practice.title} stage={state.index+1} stageLabels={practice.slides.map(slide=>slide.title)} completed={Array.from({length:state.phase==='finished'?total:state.index},(_,i)=>i+1)} namedSteps compactCourse contentTone="light" stepKey={state.phase+':'+state.index} onExit={()=>router.push(back)} exitLabel={t.back} exitDisabled={status==='saving'} footer={footer}>
  <div className={styles.practiceContent} data-express-golden="v1" data-express-session-practice={practice.coachId} data-practice-edition={practice.edition} data-practice-phase={state.phase}>
   <div className={styles.coach}><img src={'/images/holistic-house/my-coach-motion/'+PORTRAITS[coachId]} alt="" width={56} height={56} decoding="async"/><div><small>{AUDIO[lang].coach}</small><strong>{name}</strong><span>{practice.practiceId?Math.ceil(practice.durationSeconds/60)+' '+({ru:'мин',en:'min',es:'min'})[lang]:TIMER[lang].total}</span></div></div>
   <section aria-label={t.practice} className={styles.practiceBody} data-practice-slide={active?state.index+1:undefined}>
   {active?<><div className={styles.progressLabel}><span>{t.step} {state.index+1} {t.of} {total}</span><progress max={total} value={state.index+1} aria-label={t.step}/></div>
    {state.index===0&&practice.description&&<p className={styles.intro}>{practice.description}</p>}
    <div className={styles.exercise} data-practice-exercise={practice.slides[state.index].id}><small>{practice.practiceId?Math.ceil(practice.durationSeconds/60)+' '+({ru:'мин',en:'min',es:'min'})[lang]:TIMER[lang].duration}</small><h1 ref={heading} tabIndex={-1}>{practice.slides[state.index].title}</h1><p className={styles.instruction}>{practice.slides[state.index].instruction}</p></div>
    <PracticeAudio key={practice.slides[state.index].id} lang={lang} coachId={coachId} slide={practice.slides[state.index]} edition={practice.edition} name={name}/>
    <PracticeTimer key={practice.slides[state.index].id} seconds={practice.slides[state.index].seconds} lang={lang}/>
    <p className={styles.note}>{t.safety}</p></>:<>
    <h1 ref={heading} tabIndex={-1}>{state.phase==='finished'?t.finished:t.stopped}</h1>
    <p className={styles.note} role="status">{state.phase==='finished'?t.done:t.pause}</p>
    {state.phase==='finished'&&status!=='saved'&&<label className={styles.rating}>{TIMER[lang].rating}<select data-practice-usefulness value={usefulness} disabled={status!=='idle'} onChange={e=>setUsefulness(e.target.value)}><option value="">{TIMER[lang].notRated}</option>{Array.from({length:11},(_,i)=><option key={i} value={i}>{i}/10</option>)}</select></label>}
    {status==='error'&&<p role="alert">{copy.error}</p>}{status==='saved'&&<p role="status" data-practice-saved>{copy.saved}</p>}
   </>}
   </section>
  </div>
 </DiscoveryGoldenFrame>
}
