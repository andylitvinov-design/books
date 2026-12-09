'use client'
import {useState} from 'react'
import {Clock3,ListChecks,Globe2,ChevronDown} from 'lucide-react'
import Link from 'next/link'
import {nextV13Practice} from '@/lib/app/personality-v13-lesson-flow.mjs'
import {completedV13RailSlots,v13LessonRail} from '@/lib/app/personality-v13-lesson-rail.mjs'
import {v13LibraryHref,v13SourceQuery} from '@/lib/app/personality-v13-journey.mjs'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import DiscoveryWelcome from './discovery-welcome'
import {v13DiscoveryCoach,v13DiscoveryWelcome} from '@/lib/app/discovery-coach-profile.mjs'
import styles from './discovery-golden-frame.module.css'
import V13WhoResult from './v13-who-result'
import V13ExternalResult from './v13-external-result'
import {hasExternalForm,externalRecorded,nextExternalPractice} from '@/lib/app/v13-external-results.mjs'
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
export default function PersonalityV13LessonPlayer({row,locale,initialPractice=false,confirmed,progress,entries,busy,error,pending,onLaunch,onExit,owner,journalEntries,onWhoSaved}){
 const t=COPY[locale]||COPY.en,lesson=row.lesson
 const [welcomed,setWelcomed]=useState(initialPractice)
 const [selectedSlotId,setSelectedSlotId]=useState(null)
 const [skipped,setSkipped]=useState([])
 const [voiceMode,setVoiceMode]=useState('audio')
 const coachId=v13DiscoveryCoach(lesson.id),title=lesson.title[locale],automaticNext=nextV13Practice(lesson,progress,confirmed,locale,entries)
 const core=lesson.basicTests||lesson.tests
 const selectedIndex=lesson.tests.findIndex(slot=>slot.slotId===selectedSlotId)
 const selectedSlot=lesson.tests[selectedIndex]
 const selectedPins=selectedSlot?.pins.filter(p=>v13LibraryHref(selectedSlot,p,locale,entries[p.locale]||[]))||[]
 const selection=confirmed&&selectedSlot&&(selectedPins.length||hasExternalForm(selectedSlot))?{slot:selectedSlot,index:selectedIndex,record:progress.get(selectedSlot.slotId),pins:selectedPins,preferred:selectedPins.find(p=>p.locale===locale)||null}:null
 const next=selection?(selection.pins.length?selection:null):automaticNext
 const covered=confirmed?core.filter(s=>progress.get(s.slotId)?.measured.length||progress.get(s.slotId)?.history?.length).length:0
 const automaticExternal=confirmed&&!automaticNext?nextExternalPractice({...lesson,tests:core},journalEntries,skipped):null
 const external=selection?(next?null:selection.slot):automaticExternal
 const externalCount=confirmed?lesson.tests.filter(s=>externalRecorded(journalEntries,s)).length:0
 const externalCopy=({ru:{recorded:'Внешних результатов сохранено',form:'Внешняя методика',skip:'Пропустить'},en:{recorded:'External scores saved',form:'External form',skip:'Skip'},es:{recorded:'Resultados externos guardados',form:'Formulario externo',skip:'Omitir'}})[locale]
 const stage=!welcomed?1:next||external?2:3
 const skipExternal=()=>{setSkipped(old=>[...old,external.slotId]);setSelectedSlotId(null)}
 const savedExternal=entry=>{onWhoSaved(entry);setSelectedSlotId(null)}
 const renderExternal=(slot,onSkip)=><div key={slot.slotId}>{slot.definitionKey==='who-5'?<><V13WhoResult locale={locale} owner={owner} entries={journalEntries} onSaved={onSkip?savedExternal:onWhoSaved}/>{onSkip&&<button type="button" className={styles.secondary} onClick={onSkip}>{externalCopy.skip}</button>}</>:<V13ExternalResult slot={slot} locale={locale} owner={owner} entries={journalEntries} onSaved={onSkip?savedExternal:onWhoSaved} onSkip={onSkip}/>}</div>
 const pin=next?.pins.find(p=>pending?.slotId===next.slot.slotId&&pending.definitionId===p.id)||next?.preferred||next?.pins[0]
 const action=pin=>onLaunch(next.slot,pin,false)
 const available=pin=>!busy&&(!pending||pending.slotId===next.slot.slotId&&pending.definitionId===pin.id)
 const continueWelcome=()=>{setSelectedSlotId(null);setWelcomed(true)}
 const planCopy=({ru:{all:'Все тесты занятия',ready:'Доступен',measured:'Измерено',pending:'Требуется допуск методики или языковой версии',external:'Официальный бланк (вне курса)',externalNote:'Внешний результат не считается подтверждённым результатом курса.'},en:{all:'All lesson instruments',ready:'Available',measured:'Measured',pending:'Instrument or language version pending admission',external:'Official form (outside course)',externalNote:'External scores are not verified course results.'},es:{all:'Todas las pruebas de la lección',ready:'Disponible',measured:'Medida',pending:'Pendiente de aprobación de la prueba o del idioma',external:'Formulario oficial (fuera del curso)',externalNote:'Los resultados externos no se consideran resultados verificados del curso.'}})[locale]||{all:'All lesson instruments',ready:'Available',measured:'Measured',pending:'Instrument or language version pending admission',external:'Official form (outside course)',externalNote:'External scores are not verified course results.'}
 const plan=lesson.tests.map(slot=>({slot,results:confirmed?Array.from(new Map([...(progress.get(slot.slotId)?.measured||[]),...(progress.get(slot.slotId)?.history||[])].map(r=>[r.id,r])).values()):[],pins:slot.pins.filter(p=>v13LibraryHref(slot,p,locale,entries[p.locale]||[]))}))
 const planList=(showResults=false)=><div data-v13-lesson-plan>{plan.map(({slot,results,pins})=><div key={slot.slotId} data-v13-planned-slot={slot.slotId}><strong>{slot.name}</strong> <small>{slot.tier==='A'?'Basic A':'Advanced B'}</small><small style={{display:'block'}}>{slot.scales[locale]} · {slot.expectedQuestionCount} {t.questions}</small><small style={{display:'block'}}>{results.length?planCopy.measured:pins.length?planCopy.ready+' · '+pins.map(p=>p.locale.toUpperCase()).join(' / '):externalRecorded(journalEntries,slot)?externalCopy.recorded:hasExternalForm(slot)?externalCopy.form:planCopy.pending}</small>{showResults&&results.map(result=><Link className={styles.secondary} key={result.id} href={'/'+(result.instrumentLocale==='es'?'en':result.instrumentLocale)+'/app/results/'+encodeURIComponent(result.id)+'?'+v13SourceQuery(locale,row.number)} prefetch={false}>{t.result} ({result.instrumentLocale.toUpperCase()}) →</Link>)}{showResults&&slot.definitionKey==='phq-9'&&<small style={{display:'block'}}>{({ru:'Самопроверка настроения, не диагноз. Включает вопрос о безопасности; ответы не отслеживаются специалистом в реальном времени. Можно остановиться.',en:'Mood self-check, not a diagnosis. Includes a safety question; responses are not monitored in real time. You may stop.',es:'Autoevaluación, no diagnóstico. Incluye una pregunta de seguridad; las respuestas no se supervisan en tiempo real. Puedes detenerte.'})[locale]}</small>}{showResults&&pins.length>0&&<button type="button" className={styles.secondary} disabled={busy||Boolean(pending&&pending.slotId!==slot.slotId)} onClick={()=>void onLaunch(slot,pins.find(p=>p.id===pending?.definitionId)||pins.find(p=>p.locale===locale)||pins[0],false)}>{results.length?({ru:'Повторить',en:'Retake',es:'Repetir'})[locale]:t.start}</button>}{showResults&&hasExternalForm(slot)&&<details><summary>{externalCopy.form}</summary>{renderExternal(slot)}</details>}</div>)}</div>

 const instrumentLanguage={ru:'Русский',en:'English',es:'Español'}
 const intro=INTRO_COPY[locale]||INTRO_COPY.en
 const rail=v13LessonRail(lesson,locale,{welcomed,activeSlotId:next?.slot.slotId||external?.slotId,completedSlotIds:completedV13RailSlots(lesson,progress,confirmed,slot=>externalRecorded(journalEntries,slot))})
 const selectableStages=busy||pending?[]:[1,...(welcomed&&confirmed?plan.flatMap(({slot,pins},i)=>pins.length||hasExternalForm(slot)?[i+2]:[]):[]),...(welcomed&&!automaticNext&&!automaticExternal?[rail.labels.length]:[])]
 const selectStage=index=>{
  if(!selectableStages.includes(index))return
  if(index===1){setSelectedSlotId(null);setWelcomed(false);return}
  setSelectedSlotId(index===rail.labels.length?null:lesson.tests[index-2].slotId)
 }
 const footer=<><progress className={styles.progress} max={core.length||1} value={covered} aria-label={t.results}/>{stage===1?<button type="button" className={styles.primary} disabled={!confirmed||busy} onClick={continueWelcome}>{t.next} →</button>:stage===2&&pin?<button type="button" className={styles.primary} disabled={!available(pin)} onClick={()=>void action(pin)}>{busy?t.wait:next.record?.started?.length?t.resume:t.start} →</button>:stage===3?<button type="button" className={styles.primary} onClick={onExit}>{t.back} →</button>:null}</>
 return <DiscoveryGoldenFrame locale={locale} title={row.number+'/16 · '+title} stage={rail.stage} stageLabels={rail.labels} completed={rail.completed} namedSteps onStageSelect={selectStage} selectableStages={selectableStages} stepKey={stage+':'+(next?.slot.slotId||external?.slotId||'')} footer={footer} compactCourse onExit={onExit} exitLabel={t.back} exitDisabled={busy}>
  {!welcomed?<DiscoveryWelcome coachId={coachId} locale={locale} itemId={lesson.id+':welcome'} text={v13DiscoveryWelcome(lesson,locale)} mode={voiceMode} onModeChange={setVoiceMode} portraitOverlay/>:next?<section className={styles.testIntro} data-v14-test-intro>
   <div className={styles.testIntroArt} aria-hidden="true" style={{backgroundImage:'linear-gradient(180deg,#102f2010,#102f2070),url(/images/holistic-house/'+TEST_INTRO_ART[row.moduleIndex]+')'}}><span>{next.slot.tier==='B'?intro.advanced:intro.basic} · {rail.stage-1}/{lesson.tests.length}</span></div>
   <h1>{next.slot.scales[locale]||next.slot.scales.en}</h1>
   <p className={styles.testIntroMethod}>{next.slot.name}</p>
   <p className={styles.testIntroDescription}>{next.slot.definitionKey==='ipip-via-r-zest-4'?intro.zest:intro.intro}</p>
   <div className={styles.testIntroMeta}><span><ListChecks size={17} aria-hidden="true"/>{next.slot.expectedQuestionCount} {t.questions}</span><span><Clock3 size={17} aria-hidden="true"/>{next.slot.min}–{next.slot.max} {t.min}</span>{pin&&<span><Globe2 size={17} aria-hidden="true"/>{intro.language}: {instrumentLanguage[pin.locale]||pin.locale.toUpperCase()}</span>}</div>
   {pin?.translationVersion.includes('unvalidated')&&<small>{intro.unvalidated}</small>}{next.slot.definitionKey==='phq-9'&&<p>{({ru:'Самопроверка настроения, не диагноз. Включает вопрос о безопасности; ответы не отслеживаются специалистом в реальном времени. Можно остановиться.',en:'Mood self-check, not a diagnosis. Includes a safety question; responses are not monitored in real time. You may stop.',es:'Autoevaluación, no diagnóstico. Incluye una pregunta de seguridad; las respuestas no se supervisan en tiempo real. Puedes detenerte.'})[locale]}</p>}<details className={styles.testIntroDetails}><summary><span>{planCopy.all} · {lesson.tests.length}</span><ChevronDown size={18} aria-hidden="true"/></summary>{planList()}</details></section>:external?<><p className={styles.kicker}>{externalCopy.form}</p><h1>{external.name}</h1><p>{external.scales[locale]}</p>{renderExternal(external,skipExternal)}</>:<><h1>{t.results}</h1>{confirmed?<><p>Basic A · {covered}/{core.length}</p><p>{covered===core.length&&!lesson.provisional?({ru:'Базовые показатели измерены',en:'Basic measures recorded',es:'Medidas básicas registradas'})[locale]:t.partial}</p>{!covered&&<p>{t.no}</p>}<p>{({ru:'Дополнительные тесты B добровольны. Сохранённые сопоставимые результаты используются повторно без обязательного тестирования.',en:'Advanced B tests are voluntary. Saved comparable results are reused without a mandatory retake.',es:'Las pruebas avanzadas B son voluntarias. Se reutilizan resultados comparables sin repetir obligatoriamente.'})[locale]}</p>{externalCount>0&&<p data-v13-external-count>{externalCopy.recorded}: {externalCount}/{lesson.tests.filter(hasExternalForm).length}</p>}{planList(true)}</>:<p>{t.notConfirmed}</p>}</>}
  {error&&<p role="alert">{t.error}</p>}
 </DiscoveryGoldenFrame>
}
