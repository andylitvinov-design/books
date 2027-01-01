'use client'
import {useEffect,useId,useImperativeHandle,useRef,useState} from 'react'
import MyCoachSmartGuide,{smartGuideLabels} from './my-coach-smart-guide'
import {ChevronRight,ListChecks,UserRound} from 'lucide-react'
import CoachCallPortrait,{CoachCallPanel} from './coach-call-portrait'
import NativeSessionTypePicker from './native-session-type-picker'
import {CaesarMotionPortrait} from './caesar-video-layer'
import MyCoachMotionMedia from './my-coach-motion-media'
import {SMART_START_DESCRIPTOR,smartStartCopy,smartStartHistory,smartStartRankedOptions,smartStartTextSelection} from '@/lib/coaching/scenario-modules/smart-start.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import {smartStartIntroduction} from '@/lib/coaching/smart-start-guide.mjs'
import {smartStartScopedProgramTree} from '@/lib/coaching/scenario-modules/smart-start-program-tree.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {expressRelaxSessionHref,expressRelaxExercisesHref} from '@/lib/coaching/express-relax-completion.mjs'
import {ANTI_STRESS_MINI_SESSION_ID} from '@/lib/coaching/anti-stress-course.mjs'
import {clarityCourseDay,CLARITY_COURSE_GROUP} from '@/lib/coaching/clarity-course.mjs'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {standardScenarioTopic} from '@/lib/coaching/standard-scenario-public.mjs'
import styles from './my-coach-greeting-gate.module.css'

const words={
 ru:{
  free:'Бесплатно · Обычно 1–2 минуты',relax:'Отдохнуть',goal:'Приблизиться к цели',all:'Все программы',both:'Хочется и того и другого',
  rest:'Предлагаю начать с короткой практики расслабления.',aim:'Можем вместе выбрать приоритет и наметить первый шаг. Какой формат вам подходит?',
  choose:'Чем хочется заняться сегодня?',recommend:'Рекомендую',back:'Изменить выбор',plan:'План сессий',chooseProgram:'Выбрать программу',
  planned:'В разработке',unavailable:'Запуск пока недоступен',start:'Перейти к сессии',next:'Для голосового разговора понадобится отдельное согласие.',
  analysis:'Подготовить запрос на письменный анализ',practice:'Открыть самостоятельную практику',study:'Перейти к самостоятельным занятиям',
  offline:'Голосовой режим недоступен. Можно выполнить три упражнения самостоятельно в дневнике.',written:'Письменный анализ',self:'Самостоятельно',
  last:'Последняя сохранённая встреча',unfinished:'Не завершена',close:'Закрыть',empty:'У этого коуча пока нет доступных сессий для такого запроса.',
  switchCoach:'Выбрать другого коуча для отдыха',failed:'Не удалось открыть сессию. Попробуйте ещё раз.'
 },
 en:{
  free:'Free · Usually 1–2 minutes',relax:'Rest',goal:'Move toward a goal',all:'All programs',both:'I’d like both',
  rest:'I suggest starting with a short relaxation practice.',aim:'We can choose a priority and plan your first step. Which format suits you?',
  choose:'What would you like to do today?',recommend:'Suggested',back:'Change selection',plan:'Session plan',chooseProgram:'Choose program',
  planned:'In development',unavailable:'Not available yet',start:'Continue to session',next:'Voice requires your separate consent.',
  analysis:'Prepare a written review request',practice:'Open self-guided practice',study:'Open self-guided lessons',
  offline:'Voice is unavailable. You can try three exercises on your own in the Daybook.',written:'Written review',self:'Self-guided',
  last:'Last saved session',unfinished:'Unfinished',close:'Close',empty:'This coach has no available sessions for that request.',
  switchCoach:'Choose another coach for relaxation',failed:'Could not open this session. Please try again.'
 },
 es:{
  free:'Gratis · Normalmente 1–2 minutos',relax:'Descansar',goal:'Acercarme a una meta',all:'Todos los programas',both:'Quiero ambas cosas',
  rest:'Te propongo empezar con una práctica breve de relajación.',aim:'Podemos elegir una prioridad y planear tu primer paso. ¿Qué formato prefieres?',
  choose:'¿Qué te gustaría hacer hoy?',recommend:'Sugerencia',back:'Cambiar elección',plan:'Plan de sesiones',chooseProgram:'Elegir programa',
  planned:'En desarrollo',unavailable:'Aún no disponible',start:'Ir a la sesión',next:'La conversación por voz requiere tu consentimiento por separado.',
  analysis:'Preparar una solicitud de análisis escrito',practice:'Abrir práctica individual',study:'Abrir lecciones individuales',
  offline:'La voz no está disponible. Puedes hacer tres ejercicios por tu cuenta en el diario.',written:'Análisis escrito',self:'Por tu cuenta',
  last:'Última sesión guardada',unfinished:'Sin terminar',close:'Cerrar',empty:'Este coach no tiene sesiones disponibles para esa petición.',
  switchCoach:'Elegir otro coach para descansar',failed:'No se pudo abrir la sesión. Inténtalo de nuevo.'
 }
}
export default function MyCoachSmartStart({lang='en',personaId,name,history,options=[],programTree=[],contextScenarioId,accountId=null,textAvailable=false,voiceStartNotice=null,canStartVoice,standardVoiceNoticeFor,onDismiss,onNavigate,ref}){
 const w=words[lang]||words.en,c=smartStartCopy(lang),heading=useId()
 const voiceAvailable=Boolean(accountId&&voiceStartNotice)
 const [expanded,setExpanded]=useState(voiceAvailable),[portrait,setPortrait]=useState(true)
 const wave=useRef(null),guideVoice=useRef(null)
 useImperativeHandle(ref,()=>({start:trusted=>guideVoice.current?.start(trusted)===true}),[])
 const [motion,setMotion]=useState(null),[moving,setMoving]=useState(false)
 const [guide,setGuide]=useState(()=>voiceAvailable?'voice':null)
 const [manualOpen,setManualOpen]=useState(false),[voicePhase,setVoicePhase]=useState('idle')
 const fallback=({ru:{unavailable:'Голосовая сессия сейчас недоступна.',manual:'Список сессий',back:'К коучу'},en:{unavailable:'The voice session is not available right now.',manual:'Browse sessions',back:'Back to coach'},es:{unavailable:'La sesión de voz no está disponible en este momento.',manual:'Ver sesiones',back:'Volver al coach'}})[lang]
 const guideLabels=smartGuideLabels(lang)
 const actions={
  ru:{voice:'Начать новую голосовую сессию',start:'Начать новую сессию',clock:'У новой сессии свой таймер. Время выбора в неё не входит.',other:'Открыть без запуска микрофона'},
  en:{voice:'Start a new voice session',start:'Start a new session',clock:'The new session has its own timer. Selection time does not count.',other:'Open without starting the microphone'},
  es:{voice:'Iniciar una nueva sesión de voz',start:'Iniciar una nueva sesión',clock:'La nueva sesión tiene su propio temporizador. El tiempo de selección no cuenta.',other:'Abrir sin activar el micrófono'}
 }[lang]
 const [direction,setDirection]=useState(null),[picked,setPicked]=useState(null),[failed,setFailed]=useState(false),[expandedProgram,setExpandedProgram]=useState(null)
 const [typed,setTyped]=useState(''),[typeNotice,setTypeNotice]=useState(false)
 const record=smartStartHistory(history)
 const known=record.status==='available'?getCoachPersona(record.coachId):null
 const coachName=known?localCoachText(known.name,lang):''
 const previousDay=clarityCourseDay(record.scenarioId)
 const recordTitle=record.scenarioId===ANTI_STRESS_MINI_SESSION_ID?coachCourseTitle('express-relax',lang):
   previousDay?CLARITY_COURSE_GROUP.sessions[previousDay-1]?.title[lang]:record.status==='available'?(coachCourseTitle(record.scenarioId,lang)||standardScenarioTopic(record.scenarioId)?.title?.[lang]||options.find(row=>row.id===record.scenarioId||row.sessionId===record.scenarioId)?.title||''):''
 const rows=smartStartRankedOptions(options,direction,contextScenarioId)
 const practiceOnly=options.some(row=>row.kind==='practice')
 const chosen=picked?options.find(row=>row.id===picked.id&&row.sessionId===picked.sessionId&&row.kind===picked.kind&&row.href===picked.href&&row.duration===picked.duration):null
 const suggestion=direction!=='all'?rows.find(row=>row.credits===0&&row.href):null
 const visibleGroups=smartStartScopedProgramTree(programTree,rows,direction,suggestion)
 const summary=row=>[row.duration,row.kind==='written-analysis'?w.written:row.kind!=='session'?w.self:null,row.price.detail,!row.href?row.status||w.unavailable:null].filter(Boolean).join(' · ')
 const directVoice=row=>Boolean(row?.id==='express-relax'&&row.kind==='session'&&row.href&&row.credits===0&&voiceStartNotice&&canStartVoice?.(row))
 const standardNotice=chosen?standardVoiceNoticeFor?.(chosen):null
 const voiceLaunch=Boolean(standardNotice||chosen&&voiceStartNotice&&canStartVoice?.(chosen))
 const primary=chosen?.kind==='written-analysis'?w.analysis:['practice','guided-meditation'].includes(chosen?.kind)?w.practice:chosen?.kind==='self-guided'?w.study:voiceLaunch?actions.other:chosen?.sessionId?actions.start:w.start
 const step=chosen?'confirm':direction==='both'?'clarify':direction?'choose':'intent'
 const title=useRef(null),submitting=useRef(false)
 useEffect(()=>{
   if(guide==='voice')return
   title.current?.focus({preventScroll:true})
   if(step==='confirm')title.current?.scrollIntoView({block:'center'})
 },[step,guide])
 function confirm(event,startVoice=false){
   if(startVoice&&!voiceLaunch||!event.nativeEvent.isTrusted||submitting.current||!chosen?.href||chosen.credits!==0)return
   submitting.current=true
   if(!onNavigate(chosen.id,chosen.sessionId,event.nativeEvent.isTrusted,startVoice,null,standardNotice?event.nativeEvent:null)){submitting.current=false;setFailed(true)}
 }
 const typedCopy=({ru:{label:'Или напишите название сессии',send:'Выбрать',unknown:'Не удалось однозначно определить формат. Выберите его из списка.',preview:'Это переход к программе; отдельные условия доступа сохраняются.'},en:{label:'Or enter a session name',send:'Choose',unknown:'The format was not recognized unambiguously. Choose from the list.',preview:'This opens the program; its independent access conditions still apply.'},es:{label:'O escribe el nombre de una sesión',send:'Elegir',unknown:'No se ha reconocido el formato de forma inequívoca. Elígelo de la lista.',preview:'Esto abre el programa; se mantienen sus condiciones de acceso.'}})[lang]||{label:'Enter a session name',send:'Choose',unknown:'Choose from the list.',preview:'The program retains its access conditions.'}
 const change=()=>{setPicked(null);setFailed(false);setTypeNotice(false);setTyped('');if(voiceAvailable&&!manualOpen){setExpanded(true);setVoicePhase('idle');setGuide('voice')}}
 function submitSelection(event){
  event.preventDefault()
  const match=smartStartTextSelection(typed,lang,options)
  setTyped('');setFailed(false);setTypeNotice(!match)
  if(!match)return
  setExpandedProgram(null)
  if(match.kind==='direction'){setDirection(match.direction);setPicked(null)}
  else{setDirection('all');setPicked(options.find(row=>row.id===match.id&&row.sessionId===match.sessionId))}
 }
 const entries=options.filter(row=>row.href&&row.credits===0).map(row=>({
   id:row.sessionId||row.id,title:row.title,duration:row.duration,href:row.href,choice:row
 }))
 function pick(row){
   setExpanded(false);setVoicePhase('idle');setGuide(null);setDirection('all');setPicked(row)
 }
 function launchChoice(row,event,playback=null){
   if(!directVoice(row)||submitting.current)return false
   submitting.current=true
   if(onNavigate(row.id,row.sessionId,event?.isTrusted===true,true,playback))return true
   submitting.current=false;setFailed(true);return false
 }
 function selectChoice(row,event){if(!directVoice(row)){pick(row);return} if(!launchChoice(row,event.nativeEvent))pick(row)}
 const actionTitle=row=>directVoice(row)?({ru:'Голосом',en:'Voice',es:'Voz'})[lang]+' · '+row.title:row.title
 const directNotice=heading+'-direct-voice'
 function focusChoices(){
   title.current?.focus();title.current?.scrollIntoView({block:'start'})
 }
 // Keep the transport mounted in its dock while the user opens hints.
 function renderSession({microphone,timer,overlay,terms,content,closing=false,connecting=false,onSelect=selectChoice,onChat=focusChoices}){
   const exit=()=>{if(!closing)onDismiss()}
   return <CoachCallPanel className={styles.smartStartSession} data-coach-smart-start-session
     data-smart-guide={guide||undefined} aria-label="Smart Start">
    <CoachCallPortrait locale={lang} personaId={personaId} name={name} sessionName="Smart Start" programLabel={w.free}
      expanded={expanded} setExpanded={setExpanded} portraitVisible={portrait} setPortraitVisible={setPortrait}
      showLiveVideo={moving} hideVideo={({ru:'Скрыть видео',en:'Hide video',es:'Ocultar vídeo'})[lang]}
      media={dionVideoStyle=>portrait?<>{!moving&&<MyCoachMotionMedia personaId={personaId} phase={['speaking','listening','thinking'].includes(voicePhase)?voicePhase:'idle'} context="session" dionVideoStyle={dionVideoStyle}/>}
       {personaId==='caesar'&&guide==='voice'&&!closing&&motion&&['listening','speaking','thinking'].includes(voicePhase)&&
        <CaesarMotionPortrait source={motion} locale={lang} onLive={setMoving}/>}</>:
       <div className={styles.nativePortraitOff}><UserRound size={36}/></div>}
      picker={<NativeSessionTypePicker locale={lang} personaId={personaId} currentName="Smart Start"
        currentId={SMART_START_DESCRIPTOR.id} choices={entries} live={['speaking','listening','thinking'].includes(voicePhase)}
        badgeClass={styles.nativeHeroBadge} disabled={closing||connecting||!entries.length}
        onConfirm={(item,event)=>{const current=entries.find(entry=>entry.id===item.id&&entry.href===item.href);if(current)onSelect(current.choice,event)}}
        voiceNotice={voiceStartNotice} startsVoice={item=>directVoice(entries.find(entry=>entry.id===item.id&&entry.href===item.href)?.choice)}/>}
      onBack={exit} onHangup={exit} hangupDisabled={closing} hangupLabel={guideLabels.stop}
      openNativeChat={onChat} pending={closing||connecting} waveRef={wave} timer={timer} status={terms}
      microphone={microphone||<button type="button" className={styles.nativeCallMic} aria-label={w.chooseProgram} onClick={focusChoices}><ListChecks size={24}/></button>}>
      {(expanded||guide!=='voice')&&overlay}
    </CoachCallPortrait>
    {!expanded&&guide==='voice'&&<section className={styles.smartGuide} data-smart-start-inline-selector aria-label={guideLabels.ask}>
      <p role="status">{({ru:'В голосовом подборе расшифровка не включена. Вы можете продолжать говорить или выбрать программу по названию.',en:'Live voice selection has no transcript. You can keep talking or choose a program by name.',es:'La selección por voz no transcribe el diálogo. Puedes seguir hablando o elegir un programa por su nombre.'})[lang]}</p>
      <button type="button" className={styles.topicChoice} onClick={onChat}>{w.chooseProgram}</button>
      {overlay&&<div data-smart-start-inline-controls>{overlay}</div>}
    </section>}
    {content&&<div className={styles.topicGroups} data-smart-start-step={step}>
     <strong ref={title} tabIndex={-1} id={heading}>{SMART_START_DESCRIPTOR.subtitle[lang]}</strong>
     {content}
    </div>}
   </CoachCallPanel>
 }
 return guide?<MyCoachSmartGuide ref={guideVoice} key={guide} lang={lang} accountId={accountId} personaId={personaId} options={options} contextScenarioId={contextScenarioId} mode={guide} onVoicePhase={setVoicePhase} onCaesarMotion={setMotion}
   renderSession={renderSession} wave={wave} onPick={pick} directVoice={directVoice} actionTitle={actionTitle} destinationVoiceNotice={voiceStartNotice} onStartChoice={launchChoice}
   onBack={()=>{setExpanded(false);setVoicePhase('idle');setManualOpen(true);setGuide(null)}}/>:
   renderSession({content:!manualOpen&&!chosen?<div className={styles.smartGuide}>
      <p role="status">{fallback.unavailable}</p><button type="button" className={styles.topicChoice} data-smart-start-manual onClick={()=>setManualOpen(true)}>{fallback.manual}</button>
    </div>:<>
    <div aria-live="polite" style={{display:'grid',gap:8,minWidth:0,overflowWrap:'anywhere'}}>
      {!direction&&!chosen&&<><strong>{name}</strong>{coachName&&<p style={{margin:0,fontSize:13}}>{w.last}: {record.date} · {coachName}{recordTitle?' · '+recordTitle:''}{record.sessionStatus==='unfinished'?' · '+w.unfinished:''}</p>}<p style={{margin:0}}>{smartStartIntroduction(lang,personaId)} {c.intent}</p></>}
      {step==='clarify'&&<p style={{margin:0}}>{c.both}</p>}
      {step==='choose'&&<p style={{margin:0}}>{direction==='all'?w.choose:!suggestion?w.empty:direction==='relax'?w.rest:w.aim}</p>}
      {chosen&&<><strong>{chosen.title}</strong><p style={{margin:0}}>{chosen.description}</p>
       {chosen.kind==='practice'&&<p style={{margin:0}}>{w.offline}</p>}
       <p style={{margin:0}}>{[chosen.duration,chosen.price.detail].filter(Boolean).join(' · ')}</p>
       {chosen.href&&chosen.kind==='session'&&<p style={{margin:0}}>{actions.clock} {c.confirm}</p>}
       {!chosen.href&&<p role="status">{chosen.status||w.unavailable}</p>}</>}
    </div>
    {!chosen&&!direction&&accountId&&voiceStartNotice&&<button type="button" className={styles.smartStartPrimary} data-smart-voice onClick={()=>{setExpanded(true);setManualOpen(false);setGuide('voice')}}>{guideLabels.voice}</button>}
    {!chosen&&!direction&&accountId&&textAvailable&&<button type="button" className={styles.topicChoice} data-smart-chat onClick={()=>setGuide('text')}>{guideLabels.ask} · Gemini</button>}
    {(step==='intent'||step==='clarify')&&(step==='intent'?['relax','goal','both','all']:['relax','goal']).map(id=><button key={id} type="button" className={styles.topicChoice} data-smart-start-direction={id} onClick={()=>{change();setDirection(id)}}><span>{w[id]}</span><ChevronRight size={18} aria-hidden="true"/></button>)}
    {step==='intent'&&<form onSubmit={submitSelection} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto',gap:6}}><label style={{gridColumn:'1/-1'}} htmlFor={heading+'-selection'}>{typedCopy.label}</label><input id={heading+'-selection'} data-smart-start-text value={typed} onChange={event=>{setTyped(event.target.value);setTypeNotice(false)}} autoComplete="off" maxLength={160} style={{minWidth:0,minHeight:44,borderRadius:10,padding:'6px 9px',fontSize:16}}/><button type="submit" className={styles.topicChoice} data-smart-start-text-choose disabled={!typed.trim()}>{typedCopy.send}</button>{typeNotice&&<small role="status" style={{gridColumn:'1/-1'}}>{typedCopy.unknown}</small>}</form>}
    {step==='clarify'&&<button type="button" className={styles.topicChoice} onClick={()=>setDirection(null)}>{w.back}</button>}
    {step==='choose'&&<>
      {rows.some(directVoice)&&<p id={directNotice} className={styles.entryVoiceNotice}>{voiceStartNotice}</p>}
      {suggestion&&<button type="button" className={styles.topicChoice} data-smart-start-recommendation aria-describedby={directVoice(suggestion)?directNotice:undefined} onClick={event=>selectChoice(suggestion,event)}>
       <span>{w.recommend} · {actionTitle(suggestion)}<br/><small>{summary(suggestion)}</small></span><ChevronRight size={18} aria-hidden="true"/></button>}
      {direction==='relax'&&!suggestion&&<section><strong>{w.switchCoach}</strong>{PUBLIC_COACH_PERSONA_IDS.filter(id=>id!==personaId).map(id=>{
        const href=practiceOnly?expressRelaxExercisesHref(lang,id):expressRelaxSessionHref(lang,id)
        return href?<a key={id} className={styles.topicChoice} href={href} data-smart-start-other-coach={id}>{localCoachText(getCoachPersona(id).name,lang)} · {coachCourseTitle('express-relax',lang)}{practiceOnly?' · '+w.self:''}</a>:null
      })}</section>}
      {visibleGroups.map(group=><section key={group.id} data-smart-start-category={group.id} style={{display:'grid',gap:5}}><strong>{group.title}</strong>{group.programs.map(program=>{
       const expanded=expandedProgram===program.id,hasPlan=program.sections.length>0||program.options.length>1
       return <div key={program.id} data-smart-start-program={program.id}>
        <button type="button" className={styles.topicChoice} aria-expanded={hasPlan?expanded:undefined} aria-describedby={!hasPlan&&directVoice(program.options[0])?directNotice:undefined} onClick={event=>hasPlan?setExpandedProgram(expanded?null:program.id):selectChoice(program.options[0],event)}><span style={{textAlign:'start',minWidth:0}}>{!hasPlan&&directVoice(program.options[0])?actionTitle(program.options[0]):program.title}<br/><small>{program.options.length===1?summary(program.options[0]):program.price.detail}</small></span><ChevronRight size={18} aria-hidden="true"/></button>
        {expanded&&<div style={{display:'grid',gap:6,padding:'4px 12px 10px',fontSize:14,overflowWrap:'anywhere'}}>
         {program.options.map(row=><button key={row.id+':'+(row.sessionId||'')} type="button" className={styles.topicChoice} data-smart-start-option={row.sessionId||row.id} aria-describedby={directVoice(row)?directNotice:undefined} onClick={event=>selectChoice(row,event)}><span>{directVoice(row)?actionTitle(row):program.options.length===1?w.chooseProgram:row.title}<br/><small>{summary(row)}</small></span></button>)}
         {program.sections.length>0&&<details><summary>{w.plan}</summary>{program.sections.map((section,i)=><div key={section.id+':'+i} style={{margin:'7px 0'}}><strong>{section.title||w.plan}{section.status==='planned'?' · '+w.planned:''}{section.durationMinutes?' · '+section.durationMinutes+' '+(lang==='ru'?'мин':'min'):''}</strong>{section.lessons.map((lesson,j)=><p key={(lesson.id||'lesson')+':'+j} style={{margin:'4px 0'}}>{j+1}. {lesson.title}</p>)}</div>)}</details>}
        </div>}
       </div>
      })}</section>)}
      {direction!=='all'&&<button type="button" className={styles.topicChoice} data-smart-start-direction="all" onClick={()=>{setExpandedProgram(null);setDirection('all')}}>{w.all}</button>}
      <button type="button" className={styles.topicChoice} onClick={()=>{setDirection(null);setExpandedProgram(null);change()}}>{w.back}</button>
    </>}
    {chosen&&<>
      {chosen.credits===0&&chosen.href&&<>
        {standardNotice?<div data-smart-start-standard-confirm="true">
         <small id={heading+'-voice'} data-smart-start-standard-notice={chosen.sessionId}>{standardNotice}</small>
         <button type="button" className={styles.smartStartPrimary} data-smart-start-voice-confirm data-smart-start-standard-voice={chosen.sessionId} aria-describedby={heading+'-voice'} onClick={event=>confirm(event,true)}>{actions.voice}</button></div>:voiceLaunch&&<><small id={heading+'-voice'}>{voiceStartNotice}</small>
         <button type="button" className={styles.smartStartPrimary} data-smart-start-voice-confirm aria-describedby={heading+'-voice'} onClick={event=>confirm(event,true)}>{actions.voice}</button></>}
        <button type="button" className={voiceLaunch?styles.topicChoice:styles.smartStartPrimary} data-smart-start-confirm onClick={confirm}>{primary}<ChevronRight size={18} aria-hidden="true"/></button>{!voiceLaunch&&chosen.kind==='session'&&<small>{w.next}</small>}</>}
      {failed&&<p role="alert">{w.failed}</p>}
      <button type="button" className={styles.topicChoice} onClick={change}>{w.back}</button>
    </>}
    </>})
}
