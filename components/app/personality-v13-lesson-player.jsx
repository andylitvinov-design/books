'use client'
import {useState} from 'react'
import PersonalityV13Reflection from './personality-v13-reflection'
import {V13_REFLECTION_COPY} from '@/lib/app/personality-v13-reflection.mjs'
import Link from 'next/link'
import {nextV13Practice} from '@/lib/app/personality-v13-lesson-flow.mjs'
import {v13SourceQuery} from '@/lib/app/personality-v13-journey.mjs'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import DiscoveryWelcome from './discovery-welcome'
import AssessmentVoice from './assessment-voice'
import useDiscoveryVoiceMode from './use-discovery-voice-mode'
import {v13DiscoveryCoach,v13DiscoveryWelcome} from '@/lib/app/discovery-coach-profile.mjs'
import styles from './discovery-golden-frame.module.css'
const COPY={
 ru:{welcome:title=>'Сегодня мы исследуем тему «'+title+'». Вы можете отвечать в своём темпе. Выбирайте ответы, которые подходят именно вам. Здесь нет правильных и неправильных ответов.',stages:['Приветствие','Практики','Результаты'],next:'Продолжить',back:'К курсу',practice:'Практика',language:'Язык вопросов',questions:'вопросов',start:'Начать тест',resume:'Продолжить тест',results:'Результаты занятия',partial:'Часть методик ещё недоступна. Незаполненные показатели не считаются измеренными.',notConfirmed:'Сохранённые прохождения пока не подтверждены.',error:'Не удалось открыть тест. Повторите тот же выбор.',wait:'Открываем тест…',result:'Открыть результат',no:'Пока нет подтверждённых результатов',done:'Все методики занятия измерены',min:'мин'},
 en:{welcome:title=>'Today we will explore “'+title+'”. Take your time. Choose the answers that fit your experience. There are no right or wrong answers.',stages:['Welcome','Practices','Results'],next:'Continue',back:'Back to course',practice:'Practice',language:'Questionnaire language',questions:'questions',start:'Start test',resume:'Resume test',results:'Lesson results',partial:'Some instruments are not available yet. Missing measures are not counted.',notConfirmed:'Saved attempts are not confirmed yet.',error:'Could not open the test. Retry the same selection.',wait:'Opening the test…',result:'Open result',no:'No verified results yet',done:'All lesson instruments measured',min:'min'},
 es:{welcome:title=>'Hoy exploraremos «'+title+'». Responde a tu ritmo. Elige lo que mejor refleje tu experiencia. No hay respuestas correctas ni incorrectas.',stages:['Bienvenida','Prácticas','Resultados'],next:'Continuar',back:'Volver al curso',practice:'Práctica',language:'Idioma del cuestionario',questions:'preguntas',start:'Empezar prueba',resume:'Continuar prueba',results:'Resultados de la lección',partial:'Algunas pruebas aún no están disponibles. Las medidas ausentes no se cuentan.',notConfirmed:'Los intentos guardados aún no se han confirmado.',error:'No se pudo abrir la prueba. Reintenta la misma selección.',wait:'Abriendo la prueba…',result:'Abrir resultado',no:'Aún no hay resultados verificados',done:'Todas las pruebas de la lección medidas',min:'min'}
}
export default function PersonalityV13LessonPlayer({row,locale,initialPractice=false,initialAudio=false,confirmed,progress,entries,busy,error,pending,onLaunch,onExit,accountId,reflectionRecord,onReflectionSaved,onSessionLost}){
 const t=COPY[locale]||COPY.en,lesson=row.lesson
 const [welcomed,setWelcomed]=useState(initialPractice)
 const [voiceMode,setVoiceMode]=useDiscoveryVoiceMode(lesson.id,initialAudio?'audio':'text')
 const coachId=v13DiscoveryCoach(lesson.id),title=lesson.title[locale],next=nextV13Practice(lesson,progress,confirmed,locale,entries)
 const measured=confirmed?lesson.tests.filter(s=>progress.get(s.slotId)?.measured.length).length:0
 const stage=!welcomed?1:next?2:3
 const action=pin=>onLaunch(next.slot,pin,voiceMode==='audio')
 const available=pin=>!busy&&(!pending||pending.slotId===next.slot.slotId&&pending.definitionId===pin.id)
 const continueWelcome=()=>{setWelcomed(true);if(voiceMode!=='audio'&&next?.preferred&&available(next.preferred))void action(next.preferred)}
 const footer=<><progress className={styles.progress} max={lesson.tests.length||1} value={measured} aria-label={t.results}/>{stage===1?<button type="button" className={styles.primary} disabled={!confirmed||busy} onClick={continueWelcome}>{t.next} →</button>:stage===2&&next.preferred?<button type="button" className={styles.primary} disabled={!available(next.preferred)} onClick={()=>void action(next.preferred)}>{busy?t.wait:next.record?.started?.length?t.resume:t.start} →</button>:stage===3?<button type="button" className={styles.primary} onClick={onExit}>{t.back} →</button>:null}<div className={styles.footerRow}><button type="button" disabled={busy} onClick={onExit}>‹ {t.back}</button><small>{measured}/{lesson.tests.length} · {t.stages[stage-1]}</small></div></>
 return <DiscoveryGoldenFrame locale={locale} title={row.number+'/16 · '+title} stage={stage} stageLabels={t.stages} completed={stage>1?[1,...(measured===lesson.tests.length&&!lesson.provisional?[2]:[])]:[]} stepKey={stage+':'+(next?.slot.slotId||'')} footer={footer}>
  {welcomed&&<PersonalityV13Reflection key={accountId+':'+lesson.id+':'+locale} lessonId={lesson.id} locale={locale} accountId={accountId} record={reflectionRecord} onSaved={onReflectionSaved} onSessionLost={onSessionLost} disabled={busy}/>}
  {!welcomed?<DiscoveryWelcome coachId={coachId} locale={locale} itemId={lesson.id+':welcome'} text={v13DiscoveryWelcome(lesson,locale)} mode={voiceMode} onModeChange={setVoiceMode}/>:next?<><p className={styles.kicker}>{t.practice} {next.index+1}/{lesson.tests.length}</p><h1>{next.slot.name}</h1><p>{next.slot.scales[locale]}</p><AssessmentVoice coachId={coachId} locale={locale} item={{id:next.slot.slotId+':intro',locale,text:next.slot.scales[locale]}} mode={voiceMode} onModeChange={setVoiceMode} enabled={!busy}/><p>{next.slot.expectedQuestionCount} {t.questions} · {next.slot.min}–{next.slot.max} {t.min}</p><p>{t.language}</p><div className={styles.choices}>{next.pins.map(pin=><button key={pin.id} type="button" disabled={!available(pin)} onClick={()=>void action(pin)}>{pin.locale.toUpperCase()} · {busy?t.wait:next.record?.started?.length?t.resume:t.start}</button>)}</div></>:<><h1>{t.results}</h1>{confirmed?<><p>{measured}/{lesson.tests.length}</p><p>{measured===lesson.tests.length&&!lesson.provisional?t.done:t.partial}</p>{!measured&&<p>{t.no}</p>}{lesson.tests.flatMap(s=>progress.get(s.slotId)?.measured||[]).map(result=><Link className={styles.secondary} key={result.id} href={'/'+result.instrumentLocale+'/app/results/'+encodeURIComponent(result.id)+'?'+v13SourceQuery(locale,row.number)} prefetch={false}>{t.result} · {result.definitionKey} ({result.instrumentLocale.toUpperCase()}) →</Link>)}</>:<p>{t.notConfirmed}</p>}</>}
  {!welcomed&&accountId&&<button type="button" className={styles.secondary} disabled={!confirmed||busy} onClick={()=>setWelcomed(true)}>{(V13_REFLECTION_COPY[locale]||V13_REFLECTION_COPY.en).heading} →</button>}
  {row.number===1&&locale==='ru'&&stage!==2&&<><Link className={styles.secondary} href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>Отдельная практика «Моё самочувствие» →</Link><small>Её отчёт не заменяет подтверждённые результаты тестов курса. К тестам можно вернуться из ленты занятий.</small></>}
  {error&&<p role="alert">{t.error}</p>}
 </DiscoveryGoldenFrame>
}
