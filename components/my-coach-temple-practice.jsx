'use client'
import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,ChevronRight,BookOpen,Headphones,Pause,Play,Sun,Waves,Music,Leaf,Feather,Eclipse} from 'lucide-react'
import {templeStep,templeTransition} from '../lib/coaching/egyptian-practice-playback.mjs'
import styles from './my-coach-temple-practice.module.css'

const icons=[Sun,Waves,Music,Leaf,Feather,Eclipse]
const words={
 ru:{
  start:'Начать с голосом Клеопатры',read:'Начать в текстовом режиме',only:'Сейчас доступен текст с таймером. Озвучка на этом языке пока недоступна.',
  note:'Устройтесь там, где можно сделать паузу. Не практикуйте за рулём. Можно пропустить любой образ и остановиться в любой момент.',
  all:'Все храмы',again:'Повторить практику',stop:'Остановить',paused:'Продолжить',pause:'Пауза',next:'Дальше',previous:'Назад',retry:'Повторить загрузку',
  welcome:'Приветствие',grounding:'Настройка',archetype:'Образ божества',opening:'Вход в храм',consent:'Перейти к гимну?',hymn:'Гимн',quiet:'Тишина',return:'Возвращение',done:'Практика завершена',
  listen:'Слушать гимн',readHymn:'Прочитать гимн',skip:'Вернуться без гимна',wait:'Побудьте здесь столько, сколько хочется. Гимн начнётся по вашему выбору.',
  rest:'Можно просто побыть в тишине. Через несколько мгновений начнётся возвращение.',reflect:'Если хочется, ответьте себе',manual:'Без таймера',transcript:'Текст практики',passage:'Текст этого этапа',
  loading:'Загружаем запись…',error:'Запись недоступна. Этот этап можно пройти по тексту.',useText:'Продолжить по тексту',blocked:'Нажмите «Продолжить», чтобы включить звук.',stopped:'Практика остановлена. Почувствуйте опору, оглядитесь и вернитесь в своём темпе.',
  mode:'Текст с таймером',audio:'Запись · Клеопатра'
 },
 en:{
  start:'Begin with Cleopatra’s voice',read:'Begin with timed text',only:'Timed text is available. Audio is not yet available in this language.',
  note:'Choose a place where you can pause. Do not practise while driving. You can skip any image or stop at any time.',
  all:'All temples',again:'Repeat practice',stop:'Stop',paused:'Resume',pause:'Pause',next:'Next',previous:'Back',retry:'Retry audio',
  welcome:'Welcome',grounding:'Settling in',archetype:'Meeting the deity',opening:'Entering the temple',consent:'Would you like the hymn?',hymn:'Hymn',quiet:'Silence',return:'Returning',done:'Practice complete',
  listen:'Listen to the hymn',readHymn:'Read the hymn',skip:'Return without the hymn',wait:'Take as much time as you need. The hymn begins only when you choose.',
  rest:'Rest in the quiet. In a few moments the return will begin.',reflect:'If you like, ask yourself',manual:'At your own pace',transcript:'Full text',passage:'Text for this stage',
  loading:'Loading audio…',error:'The recording is unavailable. You can read this part instead.',useText:'Continue with text',blocked:'Press Resume to hear the audio.',stopped:'Practice stopped. Feel the support beneath you, look around and return at your own pace.',
  mode:'Timed text',audio:'Recording · Cleopatra'
 },
 es:{
  start:'Empezar con la voz de Cleopatra',read:'Empezar con texto y temporizador',only:'Puedes seguir el texto con temporizador. El audio en español aún no está disponible.',
  note:'Busca un lugar donde puedas descansar. No practiques al volante. Puedes omitir cualquier imagen o parar cuando quieras.',
  all:'Todos los templos',again:'Repetir la práctica',stop:'Parar',paused:'Continuar',pause:'Pausa',next:'Siguiente',previous:'Atrás',retry:'Reintentar audio',
  welcome:'Bienvenida',grounding:'Preparación',archetype:'Encuentro con la deidad',opening:'Entrada al templo',consent:'¿Quieres pasar al himno?',hymn:'Himno',quiet:'Silencio',return:'Regreso',done:'Práctica terminada',
  listen:'Escuchar el himno',readHymn:'Leer el himno',skip:'Volver sin el himno',wait:'Tómate el tiempo que necesites. El himno empezará cuando lo elijas.',
  rest:'Puedes quedarte en silencio. En unos instantes empezará el regreso.',reflect:'Si te apetece, pregúntate',manual:'A tu ritmo',transcript:'Texto completo',passage:'Texto de esta etapa',
  loading:'Cargando audio…',error:'El audio no está disponible. Puedes leer esta parte.',useText:'Continuar con el texto',blocked:'Pulsa Continuar para escuchar el audio.',stopped:'Práctica detenida. Siente el apoyo del cuerpo, mira a tu alrededor y vuelve a tu ritmo.',
  mode:'Texto con temporizador',audio:'Grabación · Cleopatra'
 }
}
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
function Button({children,primary=false,...props}){
 return <button type="button" className={primary?styles.primary:styles.secondary} {...props}>{children}</button>
}

function Journey({item,c,onExit}){
 const t=item.temple.recording
 const [cursor,setCursor]=useState(null)
 const [paused,setPaused]=useState(false)
 const [status,setStatus]=useState('')
 const [remaining,setRemaining]=useState(0)
 const [elapsed,setElapsed]=useState(0)
 const player=useRef(null)
 const heading=useRef(null)
 const generation=useRef(0)
 const mode=cursor?.mode,index=cursor?.index
 const step=templeStep(mode,index)
 const phase=step?.name
 const finished=phase==='done'||mode==='stopped'
 const href=step?.audio&&item.audioHref?(phase==='hymn'?item.audioHref:item.audioHref+'&part='+phase):null
 const currentText=phase==='hymn'?item.segments[index-4]:phase==='quiet'?c.rest:
  phase==='return'?t.closing:t.opening[index]
 function change(next){
  if(!next||next.mode==='audio'&&!item.audioHref)return
  generation.current++
  setPaused(false)
  setStatus('')
  setRemaining(templeStep(next.mode,next.index)?.seconds||0)
  setCursor(next)
 }
 function advance(event){change(templeTransition(mode,index,event))}
 function start(voice){
  setElapsed(0)
  change({mode:voice?'audio':'text',index:0})
 }
 useEffect(()=>{
  if(!cursor)return
  heading.current?.focus({preventScroll:true})
  heading.current?.scrollIntoView({block:'start'})
 },[cursor])
 useEffect(()=>{
  if(!step?.seconds||paused)return
  const run=generation.current
  const started=performance.now()
  let counted=0
  const timer=setInterval(()=>{
   if(run!==generation.current)return
   const passed=Math.min(remaining,Math.floor((performance.now()-started)/1000))
   if(passed===counted)return
   const delta=passed-counted
   counted=passed
   setElapsed(n=>n+delta)
   setRemaining(remaining-passed)
   if(passed>=remaining)advance('elapsed')
  },200)
  return ()=>clearInterval(timer)
  // Each start or resume captures the remaining seconds exactly once.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[cursor,paused])
 useEffect(()=>{
  if(!step?.seconds)return
  function hide(){if(document.hidden&&mode==='text')setPaused(true)}
  document.addEventListener('visibilitychange',hide)
  return ()=>document.removeEventListener('visibilitychange',hide)
 },[mode,step?.seconds])
 useEffect(()=>{
  const audio=player.current
  return ()=>{
   generation.current++
   audio.pause()
   audio.removeAttribute('src')
   audio.load()
  }
 },[])
 useEffect(()=>{
  const audio=player.current
  if(!step?.audio||!href){
   // Only a completed audible hymn can reach this quiet phase. Prepare
   // the authorized return on this same element without playing over silence.
   if(mode==='audio'&&phase==='quiet'&&item.audioHref){
    audio.preload='auto'
    audio.src=item.audioHref+'&part=return'
   }else if(audio.hasAttribute('src')){
    audio.removeAttribute('src')
    audio.load()
   }
   return
  }
  const run=++generation.current
  const current=()=>run===generation.current
  let last=0
  let timeout
  function failed(){
   if(!current())return
   generation.current++
   clearTimeout(timeout)
   audio.pause()
   setPaused(true)
   setStatus('error')
  }
  function loading(){
   if(!current())return
   setStatus('loading')
   clearTimeout(timeout)
   timeout=setTimeout(failed,45000)
  }
  function playing(){
   if(!current())return
   clearTimeout(timeout)
   setStatus('')
   setPaused(false)
  }
  function stopped(){
   if(!current()||audio.ended)return
   clearTimeout(timeout)
   setStatus('')
   setPaused(true)
  }
  function update(){
   if(!current())return
   const seconds=Math.floor(audio.currentTime)
   if(seconds>last){
    const delta=seconds-last
    setElapsed(n=>n+delta)
    last=seconds
   }
  }
  function ended(){
   if(!current()||!audio.ended||audio.error||audio.getAttribute('src')!==href)return
   update()
   advance('ended')
  }
  audio.onplaying=playing
  audio.onwaiting=loading
  audio.onpause=stopped
  audio.onended=ended
  audio.onerror=failed
  audio.ontimeupdate=update
  if(audio.getAttribute('src')!==href||audio.error)audio.src=href
  loading()
  audio.play().catch(error=>{
   if(!current())return
   if(error.name==='NotAllowedError'){
    clearTimeout(timeout)
    setPaused(true)
    setStatus('blocked')
   }else if(error.name!=='AbortError')failed()
  })
  return ()=>{
   generation.current++
   clearTimeout(timeout)
   audio.onplaying=audio.onwaiting=audio.onpause=audio.onended=audio.onerror=audio.ontimeupdate=null
   audio.pause()
   audio.removeAttribute('src')
   audio.load()
  }
  // Never request a recording before a visitor chooses spoken guidance.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[cursor,href])
 function toggle(){
  if(!step.audio){setPaused(!paused);return}
  const audio=player.current
  if(!audio.paused){audio.pause();return}
  const run=generation.current
  audio.play().catch(()=>{if(run===generation.current)setStatus('error')})
 }
 function stop(){
  player.current?.pause()
  change({mode:'stopped',index:0})
 }
 const hymn=phase==='hymn'
 const fullText=<>{t.opening.map((part,i)=><p key={i}>{part}</p>)}<h4>{c.hymn}</h4>
  {item.segments.map((part,i)=><p key={i}>{part}</p>)}<h4>{c.quiet} · 35 s</h4><p>{t.closing}</p><p>{t.question}</p></>
 return <article className={styles.journey} data-temple-step={phase||mode||'ready'} data-temple-index={index}>
  <audio ref={player} preload="none" aria-label={item.title}/>
  <h3 ref={heading} tabIndex={-1}>{item.title}</h3>
  {!cursor&&<>
   <p>{t.purpose}</p><p>{c.note}</p>
   {item.audioHref?<Button primary onClick={()=>start(true)}><Headphones/>{c.start}</Button>:<small>{c.only}</small>}
   <Button primary={!item.audioHref} onClick={()=>start(false)}><BookOpen/>{c.read}</Button>
   <details><summary>{c.transcript}</summary>{fullText}</details>
   {item.temple.guidanceEdition&&<details><summary>{c.manual}</summary><p>{item.temple.prelude}</p>
    {item.segments.map((part,i)=><p key={i}>{part}</p>)}
    <p>{item.temple.closing}</p>
   </details>}
   <small>{item.temple.notice} <a href={item.temple.sourceUrl} target="_blank" rel="noreferrer">{item.temple.source} · {item.temple.sourceLabel}</a></small>
  </>}
  {cursor&&!finished&&<>
   <div className={styles.info}><span>{mode==='audio'?c.audio:c.mode}</span><time>{clock(elapsed)}</time></div>
   <h4 aria-live="polite">{c[phase]}{hymn&&mode==='text'?' · '+(index-3)+'/3':''}</h4>
   {phase==='consent'?<>
    <p>{c.wait}</p>
    {item.audioHref&&<Button primary onClick={()=>advance('listen')}><Headphones/>{c.listen}</Button>}
    <Button primary={!item.audioHref} onClick={()=>advance('read')}><BookOpen/>{c.readHymn}</Button>
    <Button onClick={()=>advance('return')}>{c.skip}</Button>
   </>:<>
    <div className={styles.row}>
    {status==='error'?<Button onClick={()=>change({...cursor})}>{c.retry}</Button>:
     <Button primary onClick={toggle}>{paused?<Play/>:<Pause/>}{paused?c.paused:c.pause}</Button>}
     <Button onClick={stop}>{c.stop}</Button>
    </div>
    {step.audio?<>
     {status&&<p role="status">{c[status]}</p>}
     {phase==='return'?<p>{t.closing}</p>:<details key={phase}><summary>{c.passage}</summary>
      {(hymn?item.segments:t.opening).map((part,i)=><p key={i}>{part}</p>)}</details>}
    </>:<>
     <p aria-live="polite" className={styles.passage}>{currentText}</p>
     <div className={styles.info}><progress aria-label={c[phase]} max={step.seconds} value={step.seconds-remaining}/><time>{clock(remaining)}</time></div>
    </>}
    {step.audio?<Button primary={status==='error'} onClick={()=>advance('read')}>{c.useText}</Button>:
     <div className={styles.row}>
      {mode==='text'&&index>0&&phase!=='return'&&<Button onClick={()=>change({mode,index:index-1})}>{c.previous}</Button>}
      <Button onClick={()=>advance('next')}>{phase==='quiet'?c.return:c.next}<ChevronRight/></Button>
     </div>}
   </>}
   {phase==='consent'&&<Button onClick={stop}>{c.stop}</Button>}
  </>}
  {finished&&<>
   {phase==='done'?<><h4>{c.done} · {clock(elapsed)}</h4><small>{c.reflect}</small><p>{t.question}</p></>:<p>{c.stopped}</p>}
   <Button onClick={()=>{setCursor(null);setElapsed(0)}}>{c.again}</Button>
  </>}
  {(!cursor||finished)&&<Button onClick={onExit}><ArrowLeft/>{c.all}</Button>}
 </article>
}

export default function TemplePractice({locale,items,playing,select}){
 const c=words[locale]
 const item=items.find(row=>row.id===playing)
 const focus=useRef(null)
 useEffect(()=>{
  if(!focus.current)return
  const el=focus.current!=='journey'?document.getElementById(focus.current):document.querySelector('#egyptian-practices h3')
  el?.focus({preventScroll:true})
  el?.scrollIntoView({block:'start'})
  focus.current=null
 },[playing])
 function choose(id){
  focus.current=id?'journey':playing
  select(id)
 }
 return <section className={styles.temples} id="egyptian-practices" data-egyptian-practices>
  {!item?<><h2>{items[0].temple.courseTitle}</h2><p>{items[0].temple.description}</p>
   <div className={styles.list}>{items.map((row,i)=>{
    const Icon=icons[i]||Sun
    return <button key={row.id} type="button" id={row.id} onClick={()=>choose(row.id)}>
     <Icon aria-hidden="true"/><span><strong>{row.title}</strong>{row.temple.recording.purpose}</span><ChevronRight aria-hidden="true"/>
    </button>
   })}</div></>:<Journey key={item.id} item={item} c={c} onExit={()=>choose(null)}/>}
 </section>
}
