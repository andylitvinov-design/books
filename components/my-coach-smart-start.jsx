'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {X,ChevronRight} from 'lucide-react'
import {SMART_START_DESCRIPTOR,smartStartCopy,smartStartHistory} from '@/lib/coaching/scenario-modules/smart-start.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {standardScenarioTopic} from '@/lib/coaching/standard-scenario-public.mjs'
import styles from './my-coach-greeting-gate.module.css'

const words={
 ru:{free:'Бесплатно · 1–2 мин, при необходимости до 3',text:'Текстовый выбор сессии',relax:'Отдохнуть',goal:'Приблизиться к цели',all:'Уже знаю, чего хочу',rest:'Хорошо. Давайте выберем подходящий способ отдыха.',aim:'Хорошо. Давайте выберем формат работы с вашей целью.',choose:'Выберите подходящую сессию.',recommend:'Рекомендую',others:'Другие варианты',back:'Изменить выбор',credits:'0 кредитов',pending:'Тариф в кредитах не подтверждён. Запуск пока недоступен.',unavailable:'Эта сессия пока недоступна для запуска.',start:'Перейти к началу сессии',next:'На следующем экране действуют обычные условия доступа и отдельное согласие на голос.',analysis:'Это бесплатная подготовка к письменному анализу, не живая голосовая сессия.',last:'Последняя сохранённая встреча',unfinished:'Незавершённая запись; её можно продолжить обычным способом.',close:'Закрыть',empty:'Пока нет доступных вариантов этого направления.',failed:'Не удалось открыть выбранную сессию. Выберите снова.'},
 en:{free:'Free · 1–2 min, up to 3 if needed',text:'Text session selection',relax:'Rest',goal:'Move toward a goal',all:'I already know what I want',rest:'Of course. Let’s choose a way to rest.',aim:'Of course. Let’s choose a format for your goal.',choose:'Choose a suitable session.',recommend:'Suggested',others:'Other options',back:'Change selection',credits:'0 credits',pending:'The credit tariff is not confirmed. Starting is not available yet.',unavailable:'This session is not available to start yet.',start:'Continue to session start',next:'The next screen retains normal access checks and separate voice consent.',analysis:'This is free preparation for a written review, not a live voice session.',last:'Last saved encounter',unfinished:'Unfinished record; you can resume it through the usual controls.',close:'Close',empty:'No options for this direction are available yet.',failed:'Could not open the selected session. Choose again.'},
 es:{free:'Gratis · 1–2 min, hasta 3 si hace falta',text:'Selección de sesión por texto',relax:'Descansar',goal:'Acercarme a una meta',all:'Ya sé lo que quiero',rest:'De acuerdo. Elijamos una forma de descansar.',aim:'De acuerdo. Elijamos un formato para tu meta.',choose:'Elige una sesión adecuada.',recommend:'Sugerencia',others:'Otras opciones',back:'Cambiar elección',credits:'0 créditos',pending:'La tarifa de créditos no está confirmada. Aún no se puede iniciar.',unavailable:'Esta sesión aún no está disponible para iniciar.',start:'Ir al inicio de la sesión',next:'La siguiente pantalla mantiene los controles de acceso y el consentimiento separado para la voz.',analysis:'Es una preparación gratuita para una revisión escrita, no una sesión de voz en directo.',last:'Último encuentro guardado',unfinished:'Registro sin terminar; puedes retomarlo con los controles habituales.',close:'Cerrar',empty:'Todavía no hay opciones para esta dirección.',failed:'No se pudo abrir la sesión elegida. Elige de nuevo.'}
}
export default function MyCoachSmartStart({lang='en',personaId,name,history,options=[],contextScenarioId,onDismiss,onNavigate}){
 const w=words[lang]||words.en,c=smartStartCopy(lang),heading=useId(),dialog=useRef(null)
 const [direction,setDirection]=useState(null),[picked,setPicked]=useState(null),[failed,setFailed]=useState(false)
 useEffect(()=>{if(dialog.current&&!dialog.current.open)dialog.current.showModal()},[])
 const record=smartStartHistory(history)
 const known=record.status==='available'?getCoachPersona(record.coachId):null
 const coachName=known?localCoachText(known.name,lang):''
 const recordTitle=record.status==='available'?(coachCourseTitle(record.scenarioId,lang)||standardScenarioTopic(record.scenarioId)?.title?.[lang]||options.find(row=>row.id===record.scenarioId||row.sessionId===record.scenarioId)?.title||''):''
 const rows=options.filter(row=>direction==='all'||row.direction===direction||row.direction==='both').slice().sort((a,b)=>{
  const rank=row=>(row.credits===0?0:10)+(row.id===contextScenarioId||row.sessionId===contextScenarioId?0:direction==='relax'&&row.id==='express-relax'?1:2)
  return rank(a)-rank(b)
 })
 const chosen=picked?options.find(row=>row.id===picked.id&&row.sessionId===picked.sessionId):null
 const change=()=>{setPicked(null);setFailed(false)}
 return <dialog ref={dialog} className={styles.topicDialog} data-coach-smart-start-dialog aria-labelledby={heading} onClose={onDismiss} onCancel={event=>{event.preventDefault();onDismiss()}}>
   <div className={styles.topicHeader}><div><h2 id={heading}>Smart Start · {SMART_START_DESCRIPTOR.subtitle[lang]||SMART_START_DESCRIPTOR.subtitle.en}</h2><p>{w.free} · {w.text}</p></div><button type="button" className={styles.topicClose} aria-label={w.close} onClick={()=>dialog.current?.close()}><X size={23} aria-hidden="true"/></button></div>
   <div className={styles.topicGroups} data-smart-start-step={chosen?'confirm':direction?'choose':'intent'}>
    <div aria-live="polite" style={{display:'grid',gap:8,minWidth:0,overflowWrap:'anywhere'}}>
      {!direction&&!chosen&&<><strong>{name}</strong>{coachName&&<p style={{margin:0,fontSize:13}}>{w.last}: {record.date} · {coachName}{recordTitle?' · '+recordTitle:''}{record.sessionStatus==='unfinished'?' · '+w.unfinished:''}</p>}<p style={{margin:0}}>{c.welcome} {c.intent}</p></>}
      {direction&&!chosen&&<p style={{margin:0}}>{direction==='relax'?w.rest:direction==='goal'?w.aim:w.choose}</p>}
      {chosen&&<><strong>{chosen.title}</strong><p style={{margin:0}}>{chosen.description}</p>{chosen.kind==='written-analysis'&&<p style={{margin:0}}>{w.analysis}</p>}<p style={{margin:0}}>{chosen.duration}{chosen.duration?' · ':''}{chosen.credits===0?w.credits:chosen.status||w.unavailable}</p><p style={{margin:0}}>{chosen.credits===0?c.confirm:w.pending}</p></>}
    </div>
    {!direction&&!chosen&&['relax','goal','all'].map(id=><button key={id} type="button" className={styles.topicChoice} data-smart-start-direction={id} onClick={()=>setDirection(id)}><span>{w[id]}</span><ChevronRight size={18} aria-hidden="true"/></button>)}
    {direction&&!chosen&&<>
      {rows.length===0&&<p>{w.empty}</p>}
      {rows.map((row,i)=><button key={row.id+':'+(row.sessionId||'')} type="button" className={styles.topicChoice} data-smart-start-option={row.sessionId||row.id} onClick={()=>setPicked({id:row.id,sessionId:row.sessionId})}><span style={{textAlign:'start',minWidth:0}}>{i===0&&row.credits===0&&<small>{w.recommend} · </small>}{row.title}<br/><small>{row.duration}{row.duration?' · ':''}{row.credits===0?w.credits:row.status||w.unavailable}</small></span><ChevronRight size={18} aria-hidden="true"/></button>)}
      <button type="button" className={styles.topicChoice} onClick={()=>{setDirection(null);change()}}>{w.back}</button>
    </>}
    {chosen&&<>
      {chosen.credits===0&&chosen.href&&<><button type="button" className={styles.topicChoice} data-smart-start-confirm onClick={event=>{if(event.nativeEvent.isTrusted&&!onNavigate(chosen.id,chosen.sessionId))setFailed(true)}}>{w.start}<ChevronRight size={18} aria-hidden="true"/></button><small>{w.next}</small></>}
      {failed&&<p role="alert">{w.failed}</p>}
      <button type="button" className={styles.topicChoice} onClick={change}>{w.back}</button>
    </>}
   </div>
 </dialog>
}
