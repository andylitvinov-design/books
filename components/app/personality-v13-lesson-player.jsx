'use client'
import AssessmentTranslationNote from './assessment-translation-note'
import {useId,useState} from 'react'
import {Clock3,ListChecks,Globe2,ChevronDown,CheckCircle2,BarChart3,ClipboardList,RotateCcw} from 'lucide-react'
import {ScoreGauge} from './assessment-gauge'
import {gaugeModel} from '@/lib/assessments/dashboard-gauges'
import {lessonCardResult,lessonCardDimensions} from '@/lib/app/personality-v13-result-cards.mjs'
import dynamic from 'next/dynamic'
import {nextV13Practice} from '@/lib/app/personality-v13-lesson-flow.mjs'
import {v13LanguagePins,v13LaunchPin,v13ForeignPin,v13CanLaunchPin,v13HasSavedMeasurement} from '@/lib/app/personality-v13-language.mjs'
import {completedV13RailSlots,v13LessonRail} from '@/lib/app/personality-v13-lesson-rail.mjs'
import {v13LibraryHref} from '@/lib/app/personality-v13-journey.mjs'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import DiscoveryWelcome from './discovery-welcome'
import useDiscoveryVoiceMode from './use-discovery-voice-mode'
import {v13DiscoveryCoach,v13DiscoveryWelcome} from '@/lib/app/discovery-coach-profile.mjs'
import styles from './discovery-golden-frame.module.css'
import V13WhoResult from './v13-who-result'
import V13ExternalResult from './v13-external-result'
import {hasExternalForm,externalRecorded,nextExternalPractice,externalRecords,displayedExternalValues} from '@/lib/app/v13-external-results.mjs'
const InlineResultReport=dynamic(()=>import('./personal-result-report').then(module=>module.PersonalResultReport))
const COPY={
 ru:{welcome:title=>'Сегодня мы исследуем тему «'+title+'». Вы можете отвечать в своём темпе. Выбирайте ответы, которые подходят именно вам. Здесь нет правильных и неправильных ответов.',next:'Продолжить',back:'К курсу',practice:'Практика',language:'Язык вопросов',questions:'вопросов',start:'Начать тест',resume:'Продолжить тест',results:'Результаты занятия',partial:'Часть методик ещё недоступна. Незаполненные показатели не считаются измеренными.',notConfirmed:'Сохранённые прохождения пока не подтверждены.',error:'Не удалось открыть тест. Повторите тот же выбор.',wait:'Открываем тест…',result:'Открыть результат',no:'Пока нет подтверждённых результатов',done:'Все методики занятия измерены',min:'мин'},
 en:{welcome:title=>'Today we will explore “'+title+'”. Take your time. Choose the answers that fit your experience. There are no right or wrong answers.',next:'Continue',back:'Back to course',practice:'Practice',language:'Questionnaire language',questions:'questions',start:'Start test',resume:'Resume test',results:'Lesson results',partial:'Some instruments are not available yet. Missing measures are not counted.',notConfirmed:'Saved attempts are not confirmed yet.',error:'Could not open the test. Retry the same selection.',wait:'Opening the test…',result:'Open result',no:'No verified results yet',done:'All lesson instruments measured',min:'min'},
 es:{welcome:title=>'Hoy exploraremos «'+title+'». Responde a tu ritmo. Elige lo que mejor refleje tu experiencia. No hay respuestas correctas ni incorrectas.',next:'Continuar',back:'Volver al curso',practice:'Práctica',language:'Idioma del cuestionario',questions:'preguntas',start:'Empezar prueba',resume:'Continuar prueba',results:'Resultados de la lección',partial:'Algunas pruebas aún no están disponibles. Las medidas ausentes no se cuentan.',notConfirmed:'Los intentos guardados aún no se han confirmado.',error:'No se pudo abrir la prueba. Reintenta la misma selección.',wait:'Abriendo la prueba…',result:'Abrir resultado',no:'Aún no hay resultados verificados',done:'Todas las pruebas de la lección medidas',min:'min'}
}
const TEST_INTRO_ART=['reiki-week-sunrise-approved.webp','my-page-course-stones.webp','reiki-week-world-tree-approved.webp','my-page-mountain-sunrise.webp']
const INTRO_COPY={
 ru:{basic:'Базовый тест',advanced:'Дополнительный тест',intro:'Ответьте на утверждения, ориентируясь на свой опыт. Здесь нет правильных или неправильных ответов.',zest:'Насколько вам свойственны энергия, интерес и увлечённость жизнью? Короткий опросник поможет заметить эту сторону вашего характера.',language:'Язык',unvalidated:'Перевод HH: независимая психометрическая валидация не подтверждена.'},
 en:{basic:'Core assessment',advanced:'Optional assessment',intro:'Answer the statements based on your own experience. There are no right or wrong answers.',zest:'How much energy, interest and enthusiasm do you bring to life? This short questionnaire helps you reflect on this character strength.',language:'Language',unvalidated:'HH translation: independent psychometric validation has not been established.'},
 es:{basic:'Prueba básica',advanced:'Prueba opcional',intro:'Responde según tu propia experiencia. No hay respuestas correctas ni incorrectas.',zest:'¿Con cuánta energía, interés y entusiasmo vives? Este cuestionario breve te ayuda a explorar esta fortaleza de carácter.',language:'Idioma',unvalidated:'Traducción HH: no se ha confirmado la validación psicométrica independiente.'}
}
const RESULT_COPY={
 ru:{summary:'Ваши результаты',measured:'Измерено',remaining:'Не измерено',details:'Подробнее',retake:'Повторить',history:'Другие результаты',external:'Внешний результат',noScore:'Нет числовой шкалы',more:'Все шкалы в отчёте',optional:'Дополнительные тесты добровольны. Сохранённые сопоставимые результаты используются повторно.',core:'Базовые',language:'Язык результата',unmeasured:'Не измерено',notAvailable:'Пока недоступно',fromHistory:'Из личной истории',inLesson:'В этом занятии',externalNote:'Самостоятельно введённый внешний результат не подтверждает прохождение теста в курсе.'},
 en:{summary:'Your results',measured:'Measured',remaining:'Not measured',details:'Details',retake:'Retake',history:'Other results',external:'External score',noScore:'No numeric scale',more:'All scales in report',optional:'Optional tests are voluntary. Saved comparable results are reused.',core:'Core',language:'Result language',unmeasured:'Not measured',notAvailable:'Not available yet',fromHistory:'From personal history',inLesson:'In this lesson',externalNote:'A self-entered external score is not verified course completion.'},
 es:{summary:'Tus resultados',measured:'Medidas',remaining:'Sin medir',details:'Detalles',retake:'Repetir',history:'Otros resultados',external:'Resultado externo',noScore:'Sin escala numérica',more:'Todas las escalas en el informe',optional:'Las pruebas opcionales son voluntarias. Se reutilizan resultados comparables guardados.',core:'Básicas',language:'Idioma del resultado',unmeasured:'Sin medir',notAvailable:'Aún no disponible',fromHistory:'Del historial personal',inLesson:'En esta lección',externalNote:'Un resultado externo autorregistrado no acredita la finalización del curso.'}
}
const PHQ_NOTICE={ru:'Самопроверка настроения, не диагноз. Включает вопрос о безопасности; ответы не отслеживаются специалистом в реальном времени. Можно остановиться.',en:'Mood self-check, not a diagnosis. Includes a safety question; responses are not monitored in real time. You may stop.',es:'Autoevaluación, no diagnóstico. Incluye una pregunta de seguridad; las respuestas no se supervisan en tiempo real. Puedes detenerte.'}
function EmptyResultGauge({label}){
 return <div className={styles.lessonEmptyGauge} aria-label={label}><svg viewBox="0 0 120 68" aria-hidden="true" focusable="false"><path d="M 12 58 A 48 48 0 0 1 108 58" fill="none" stroke="#d8d0c2" strokeWidth="10" strokeLinecap="round" strokeDasharray="20 4"/><text x="60" y="53" textAnchor="middle" fill="#6f6457" fontSize="24">—</text></svg><small>{label}</small></div>
}
export default function PersonalityV13LessonPlayer({row,locale,initialPractice=false,confirmed,progress,entries,busy,error,pending,onLaunch,onExit,owner,journalEntries,onWhoSaved}){
 const t=COPY[locale]||COPY.en,lesson=row.lesson
 const [welcomed,setWelcomed]=useState(initialPractice)
 const [selectedSlotId,setSelectedSlotId]=useState(null)
 const [skipped,setSkipped]=useState([])
 const [openedResult,setOpenedResult]=useState(null)
 const detailsId=useId()
 const [voiceMode,setVoiceMode]=useDiscoveryVoiceMode(lesson.id,'audio')
 const languageCopy=({ru:{missing:'Русская версия пока недоступна. Этот вариант содержит вопросы на английском языке.',retry:'Есть незавершённая попытка на английском. Её можно продолжить; сохранённые ответы не изменятся.',open:'Открыть на английском',skip:'Пропустить пока'},en:{missing:'This questionnaire is not available in the selected language.',retry:'An unfinished attempt is available in the previously selected edition.',open:'Open in English',skip:'Skip for now'},es:{missing:'La versión en español aún no está disponible. Esta prueba está en inglés.',retry:'Hay un intento sin terminar en inglés. Puedes continuarlo; tus respuestas guardadas no cambian.',open:'Abrir en inglés',skip:'Omitir por ahora'}})[locale]||{missing:'This questionnaire is not available in the selected language.',retry:'An unfinished attempt is available in the previously selected edition.',open:'Open in English',skip:'Skip for now'}
 const coachId=v13DiscoveryCoach(lesson.id),title=lesson.title[locale],automaticNext=nextV13Practice(lesson,progress,confirmed,locale,entries,skipped)
 const core=lesson.basicTests||lesson.tests
 const selectedIndex=lesson.tests.findIndex(slot=>slot.slotId===selectedSlotId)
 const selectedSlot=lesson.tests[selectedIndex]
 const selectedPins=v13LanguagePins(selectedSlot?.pins.filter(p=>v13LibraryHref(selectedSlot,p,locale,entries[p.locale]||[])),locale)
 const selection=confirmed&&selectedSlot&&(selectedPins.length||hasExternalForm(selectedSlot))?{slot:selectedSlot,index:selectedIndex,record:progress.get(selectedSlot.slotId),pins:selectedPins,preferred:selectedPins.find(p=>p.locale===locale)||null}:null
 const reviewing=Boolean(confirmed&&selectedSlot&&v13HasSavedMeasurement(progress.get(selectedSlot.slotId)))
 const next=reviewing?null:selection?(selection.pins.length?selection:null):automaticNext
 const covered=confirmed?core.filter(s=>progress.get(s.slotId)?.measured.length||progress.get(s.slotId)?.history?.length).length:0
 const automaticExternal=confirmed&&!automaticNext?nextExternalPractice({...lesson,tests:core},journalEntries,skipped):null
 const external=reviewing?null:selection?(next?null:selection.slot):automaticExternal
 const externalCount=confirmed?lesson.tests.filter(s=>externalRecorded(journalEntries,s)).length:0
 const externalCopy=({ru:{recorded:'Внешних результатов сохранено',form:'Внешняя методика',skip:'Пропустить'},en:{recorded:'External scores saved',form:'External form',skip:'Skip'},es:{recorded:'Resultados externos guardados',form:'Formulario externo',skip:'Omitir'}})[locale]
 const stage=!welcomed?1:next||external?2:3
 const skipExternal=()=>{setSkipped(old=>[...old,external.slotId]);setSelectedSlotId(null)}
 const savedExternal=entry=>{onWhoSaved(entry);setSelectedSlotId(null)}
 const renderExternal=(slot,onSkip)=><div key={slot.slotId}>{slot.definitionKey==='who-5'?<><V13WhoResult locale={locale} owner={owner} entries={journalEntries} onSaved={onSkip?savedExternal:onWhoSaved}/>{onSkip&&<button type="button" className={styles.secondary} onClick={onSkip}>{externalCopy.skip}</button>}</>:<V13ExternalResult slot={slot} locale={locale} owner={owner} entries={journalEntries} onSaved={onSkip?savedExternal:onWhoSaved} onSkip={onSkip}/>}</div>
 const pin=next?v13LaunchPin(next.pins,locale,next.slot.slotId,pending,next.record):null
 const applicabilityNotice=next&&pin?entries[pin.locale]?.find(entry=>entry.key===next.slot.definitionKey)?.catalog?.applicabilityNotice:null
 const resuming=Boolean(pin&&next.record?.startedDefinitionIds?.includes(pin.id))
 const canDefer=Boolean(applicabilityNotice||resuming&&(next.slot.tier==='B'||next.record.measured?.length||next.record.history?.length))
 const foreign=v13ForeignPin(pin,locale)
 const languageNotice=(candidate,pins)=>v13ForeignPin(candidate,locale)?(pins.some(p=>p.locale===locale)?languageCopy.retry:languageCopy.missing):null
 const skipForeign=()=>{if((foreign||canDefer)&&!busy&&!pending){setSkipped(old=>[...new Set([...old,next.slot.slotId])]);setSelectedSlotId(null)}}
 const action=pin=>onLaunch(next.slot,pin,false)
 const available=pin=>!busy&&v13CanLaunchPin(next.pins,locale,next.slot.slotId,pending,pin)
 const continueWelcome=()=>{setSelectedSlotId(null);setWelcomed(true)}
 const planCopy=({ru:{all:'Все тесты занятия',ready:'Доступен',measured:'Измерено',pending:'Требуется допуск методики или языковой версии',external:'Официальный бланк (вне курса)',externalNote:'Внешний результат не считается подтверждённым результатом курса.'},en:{all:'All lesson instruments',ready:'Available',measured:'Measured',pending:'Instrument or language version pending admission',external:'Official form (outside course)',externalNote:'External scores are not verified course results.'},es:{all:'Todas las pruebas de la lección',ready:'Disponible',measured:'Medida',pending:'Pendiente de aprobación de la prueba o del idioma',external:'Formulario oficial (fuera del curso)',externalNote:'Los resultados externos no se consideran resultados verificados del curso.'}})[locale]||{all:'All lesson instruments',ready:'Available',measured:'Measured',pending:'Instrument or language version pending admission',external:'Official form (outside course)',externalNote:'External scores are not verified course results.'}
 const plan=lesson.tests.map(slot=>{const pins=v13LanguagePins(slot.pins.filter(p=>v13LibraryHref(slot,p,locale,entries[p.locale]||[])),locale);return {slot,results:confirmed?Array.from(new Map([...(progress.get(slot.slotId)?.measured||[]),...(progress.get(slot.slotId)?.history||[])].map(r=>[r.id,r])).values()):[],pins,launchPin:v13LaunchPin(pins,locale,slot.slotId,pending,progress.get(slot.slotId))}})
 const rc=RESULT_COPY[locale]||RESULT_COPY.en
 const cardRows=plan.map(item=>({...item,result:lessonCardResult(item.results,owner,locale)}))
 const measuredCount=cardRows.filter(item=>item.result).length
 const planList=()=> <div data-v13-lesson-plan>{plan.map(({slot,results,pins,launchPin})=><div key={slot.slotId} data-v13-planned-slot={slot.slotId}><strong>{slot.name}</strong> <small>{slot.tier==='A'?'Basic A':'Advanced B'}</small><small style={{display:'block'}}>{slot.scales[locale]} · {slot.expectedQuestionCount} {t.questions}</small><small style={{display:'block'}}>{results.length?planCopy.measured:pins.length?planCopy.ready+' · '+pins.map(p=>p.locale.toUpperCase()).join(' / '):externalRecorded(journalEntries,slot)?externalCopy.recorded:hasExternalForm(slot)?externalCopy.form:planCopy.pending}</small>{!results.length&&v13ForeignPin(launchPin,locale)&&<small data-v13-language-fallback style={{display:'block'}}>{languageNotice(launchPin,pins)}</small>}</div>)}</div>
 const resultsList=()=> <section className={styles.lessonResults} data-v13-lesson-results>
  <div className={styles.lessonResultsHero} aria-hidden="true" style={{backgroundImage:'linear-gradient(90deg,#143c2da6,#2c2a1b15),url(/images/holistic-house/'+TEST_INTRO_ART[row.moduleIndex]+')'}}><BarChart3 size={25}/></div>
  <h1>{t.results}</h1>
  <div className={styles.lessonResultsStats}>
   <div><CheckCircle2 size={18} aria-hidden="true"/><span><b>{covered}/{core.length}</b><small>{rc.core} · A</small></span></div>
   <div><BarChart3 size={18} aria-hidden="true"/><span><b>{measuredCount}/{lesson.tests.length}</b><small>{rc.measured}</small></span></div>
   <div><ClipboardList size={18} aria-hidden="true"/><span><b>{lesson.tests.length-measuredCount}</b><small>{rc.remaining}</small></span></div>
  </div>
  <p className={styles.lessonResultsNote}>{covered===core.length&&!lesson.provisional?rc.optional:t.partial}</p>
  {externalCount>0&&<p className={styles.lessonResultsNote} data-v13-external-count>{externalCopy.recorded}: {externalCount}/{lesson.tests.filter(hasExternalForm).length}. {rc.externalNote}</p>}
  <div className={styles.lessonResultList} data-v13-lesson-plan>{cardRows.map(({slot,result,results,pins,launchPin})=>{
   const externalForm=hasExternalForm(slot)
   const savedExternal=externalForm?externalRecords(journalEntries,slot.definitionKey)[0]:null
   const externalDimensions=savedExternal?(slot.definitionKey==='who-5'?[{key:'who-5',label:{ru:'Благополучие',en:'Well-being',es:'Bienestar'},value:savedExternal.score,min:0,max:100,direction:'higher-reported-resource'}]:displayedExternalValues(savedExternal)):[]
   const numeric=lessonCardDimensions(result).filter(d=>gaugeModel(d,result,locale))
   const externalDimension=externalDimensions[0]?{...externalDimensions[0],sourceConstruct:externalDimensions[0].label[locale]}:null
   const dimension=numeric[0]||externalDimension
   const isExternal=!result&&Boolean(savedExternal)
   const canLaunch=Boolean(launchPin)
   const resume=Boolean(launchPin&&progress.get(slot.slotId)?.startedDefinitionIds?.includes(launchPin.id))
   const status=result?rc.measured:isExternal?rc.external:pins.length||externalForm?rc.unmeasured:rc.notAvailable
   const previous=results.filter(r=>r.id!==result?.id&&r.accountId===owner)
   const scope=lesson.id+':'+owner+':'+locale+':'+slot.slotId+':'
   const opened=openedResult?.startsWith(scope)?[result,...previous].find(r=>r?.accountId===owner&&scope+r.id===openedResult):null
   const panelId=detailsId+'-'+slot.slotId
   const toggleDetails=id=>setOpenedResult(current=>current===scope+id?null:scope+id)
   return <article className={styles.lessonResultCard} key={slot.slotId} data-v13-planned-slot={slot.slotId} data-v13-result-state={result?'measured':isExternal?'external':'missing'}>
    <div className={styles.lessonResultTop}>
     <div className={styles.lessonResultInfo}>
      <div className={styles.lessonResultTitle}><span className={styles.lessonResultIcon}>{result?<CheckCircle2 size={19} aria-hidden="true"/>:<ClipboardList size={19} aria-hidden="true"/>}</span><span><strong>{slot.name}</strong><small>{slot.tier==='A'?'Basic A':'Advanced B'}</small></span></div>
      <p>{slot.scales[locale]||slot.scales.en} · {slot.expectedQuestionCount} {t.questions}</p>
      <span className={styles.lessonResultStatus}>{status}{result?' · '+result.instrumentLocale.toUpperCase():pins.length?' · '+pins.map(p=>p.locale.toUpperCase()).join(' / '):''}</span>
      {result&&<small className={styles.lessonResultOrigin}>{progress.get(slot.slotId)?.measured?.some(r=>r.id===result.id)?rc.inLesson:rc.fromHistory}</small>}
     </div>
     <div className={styles.lessonResultGauge} data-v13-card-gauge={dimension?'score':'empty'}>
      {dimension?<><ScoreGauge dimension={dimension} result={result} locale={locale} compact showLegend={false} showScaleNote={false} showAnswerAnchors={false}/>{numeric.length>1||externalDimensions.length>1?<small>{dimension.sourceConstruct||dimension.label||dimension.key} · {rc.more}</small>:null}</>:<EmptyResultGauge label={result?rc.noScore:status}/>}
     </div>
    </div>
    {slot.definitionKey==='phq-9'&&!result&&<p className={styles.lessonSafetyNotice}>{PHQ_NOTICE[locale]||PHQ_NOTICE.en}</p>}
    {v13ForeignPin(launchPin,locale)&&<small data-v13-language-fallback>{languageNotice(launchPin,pins)}</small>}
    {isExternal&&<small>{rc.externalNote}</small>}
    <div className={styles.lessonResultActions}>
     {result&&<button type="button" className={styles.lessonResultDetails} aria-controls={panelId} aria-expanded={opened?.id===result.id} onClick={()=>toggleDetails(result.id)}>{rc.details} <ChevronDown size={16} aria-hidden="true"/></button>}
     {canLaunch&&<button type="button" className={styles.lessonResultAction} disabled={busy||!v13CanLaunchPin(pins,locale,slot.slotId,pending,launchPin)} onClick={()=>void onLaunch(slot,launchPin,false)}>{result&&!resume&&<RotateCcw size={15} aria-hidden="true"/>}{resume?t.resume+' · '+launchPin.locale.toUpperCase():v13ForeignPin(launchPin,locale)?languageCopy.open:result?rc.retake:t.start}</button>}
    </div>
    {previous.length>0&&<details className={styles.lessonResultDisclosure}><summary>{rc.history} · {previous.length}</summary>{previous.map(r=><button type="button" key={r.id} className={styles.lessonResultHistoryLink} aria-controls={panelId} aria-expanded={opened?.id===r.id} onClick={()=>toggleDetails(r.id)}>{rc.details} · {r.instrumentLocale.toUpperCase()} · {new Date(r.measurementAt).toLocaleDateString(locale)}</button>)}</details>}
    {(result||previous.length>0)&&<div id={panelId} className={styles.lessonInlineReport} hidden={!opened} data-v13-inline-report>{opened&&<><p className={styles.lessonResultsNote}>{rc.language}: {opened.instrumentLocale.toUpperCase()} · <time dateTime={opened.measurementAt}>{new Date(opened.measurementAt).toLocaleDateString(locale)}</time></p><InlineResultReport key={opened.id} result={opened} locale={locale} previous={results.filter(r=>r.id!==opened.id&&r.accountId===owner&&Date.parse(r.measurementAt)<Date.parse(opened.measurementAt)).sort((a,b)=>Date.parse(b.measurementAt)-Date.parse(a.measurementAt)).find(r=>r.definitionId===opened.definitionId&&r.instrumentLocale===opened.instrumentLocale)||null} inDiscoveryCourse/></>}</div>}
    {externalForm&&<details className={styles.lessonResultDisclosure}><summary>{savedExternal?rc.details:externalCopy.form}</summary>{renderExternal(slot)}</details>}
   </article>
  })}</div>
 </section>

 const instrumentLanguage={ru:'Русский',en:'English',es:'Español'}
 const intro=INTRO_COPY[locale]||INTRO_COPY.en
 const rail=v13LessonRail(lesson,locale,{welcomed,activeSlotId:next?.slot.slotId||external?.slotId,completedSlotIds:completedV13RailSlots(lesson,progress,confirmed,slot=>externalRecorded(journalEntries,slot))})
 const selectableStages=busy||pending?[]:[1,...(welcomed&&confirmed?plan.flatMap(({slot,pins,results},i)=>results.length||pins.length||hasExternalForm(slot)?[i+2]:[]):[]),...(welcomed&&!automaticNext&&!automaticExternal?[rail.labels.length]:[])]
 const selectStage=index=>{
  if(!selectableStages.includes(index))return
  if(index===1){setSelectedSlotId(null);setWelcomed(false);return}
  setSelectedSlotId(index===rail.labels.length?null:lesson.tests[index-2].slotId)
 }
 const footer=<><progress className={styles.progress} max={core.length||1} value={covered} aria-label={t.results}/>{stage===1?<button type="button" className={styles.primary} disabled={!confirmed||busy} onClick={continueWelcome}>{t.next} →</button>:stage===2&&pin?<button type="button" className={styles.primary} disabled={!available(pin)} onClick={()=>void action(pin)}>{busy?t.wait:resuming?t.resume+' · '+pin.locale.toUpperCase():foreign?languageCopy.open:t.start} →</button>:stage===3?<button type="button" className={styles.primary} onClick={reviewing?()=>setSelectedSlotId(null):onExit}>{reviewing?t.next:t.back} →</button>:null}</>
 return <DiscoveryGoldenFrame locale={locale} title={row.number+'/16 · '+title} stage={rail.stage} stageLabels={rail.labels} completed={rail.completed} namedSteps onStageSelect={selectStage} selectableStages={selectableStages} stepKey={stage+':'+(next?.slot.slotId||external?.slotId||'')} footer={footer} compactCourse onExit={onExit} exitLabel={t.back} exitDisabled={busy}>
  {!welcomed?<DiscoveryWelcome coachId={coachId} locale={locale} itemId={lesson.id+':welcome'} text={v13DiscoveryWelcome(lesson,locale)} mode={voiceMode} onModeChange={setVoiceMode} portraitOverlay/>:next?<section className={styles.testIntro} data-v14-test-intro>
   <div className={styles.testIntroArt} aria-hidden="true" style={{backgroundImage:'linear-gradient(180deg,#102f2010,#102f2070),url(/images/holistic-house/'+TEST_INTRO_ART[row.moduleIndex]+')'}}><span>{next.slot.tier==='B'?intro.advanced:intro.basic} · {rail.stage-1}/{lesson.tests.length}</span></div>
   <h1>{next.slot.scales[locale]||next.slot.scales.en}</h1>
   <p className={styles.testIntroMethod}>{next.slot.name}</p>
   <p className={styles.testIntroDescription}>{next.slot.definitionKey==='ipip-via-r-zest-4'?intro.zest:intro.intro}</p>
   {applicabilityNotice&&<p data-assessment-applicability>{applicabilityNotice[locale]||applicabilityNotice.en}</p>}
   <div className={styles.testIntroMeta}><span><ListChecks size={17} aria-hidden="true"/>{next.slot.expectedQuestionCount} {t.questions}</span><span><Clock3 size={17} aria-hidden="true"/>{next.slot.min}–{next.slot.max} {t.min}</span>{pin&&<span><Globe2 size={17} aria-hidden="true"/>{intro.language}: {instrumentLanguage[pin.locale]||pin.locale.toUpperCase()}</span>}{pin?.translationVersion.includes('unvalidated')&&<AssessmentTranslationNote key={pin.id} locale={locale} languageNote={intro.unvalidated}/>}</div>
   {foreign&&<p data-v13-language-fallback role="status">{languageNotice(pin,next.pins)}</p>}
   {(foreign||canDefer)&&!pending&&<button type="button" className={styles.secondary} disabled={busy} onClick={skipForeign}>{languageCopy.skip}</button>}
   {next.slot.definitionKey==='phq-9'&&<p>{({ru:'Самопроверка настроения, не диагноз. Включает вопрос о безопасности; ответы не отслеживаются специалистом в реальном времени. Можно остановиться.',en:'Mood self-check, not a diagnosis. Includes a safety question; responses are not monitored in real time. You may stop.',es:'Autoevaluación, no diagnóstico. Incluye una pregunta de seguridad; las respuestas no se supervisan en tiempo real. Puedes detenerte.'})[locale]}</p>}<details className={styles.testIntroDetails}><summary><span>{planCopy.all} · {lesson.tests.length}</span><ChevronDown size={18} aria-hidden="true"/></summary>{planList()}</details></section>:external?<><p className={styles.kicker}>{externalCopy.form}</p><h1>{external.name}</h1><p>{external.scales[locale]}</p>{renderExternal(external,skipExternal)}</>:confirmed?resultsList():<><h1>{t.results}</h1><p>{t.notConfirmed}</p></>}
  {error&&<p role="alert">{t.error}</p>}
 </DiscoveryGoldenFrame>
}
