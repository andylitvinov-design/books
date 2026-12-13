'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {X,ChevronRight} from 'lucide-react'
import {SMART_START_DESCRIPTOR,smartStartCopy,smartStartHistory,smartStartTextSelection} from '@/lib/coaching/scenario-modules/smart-start.mjs'
import {coachCreditLabel,coachCreditDetail,coachCreditMonthlyOffer} from '@/lib/coaching/coach-credit-tariff.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {standardScenarioTopic} from '@/lib/coaching/standard-scenario-public.mjs'
import styles from './my-coach-greeting-gate.module.css'

const words={
 ru:{free:'Бесплатно · 1–2 мин, при необходимости до 3',text:'Текстовый выбор сессии',relax:'Отдохнуть',goal:'Приблизиться к цели',all:'Уже знаю, чего хочу',rest:'Хорошо. Давайте выберем подходящий способ отдыха.',aim:'Хорошо. Давайте выберем формат работы с вашей целью.',choose:'Выберите подходящую сессию.',recommend:'Рекомендую',others:'Другие варианты',back:'Изменить выбор',credits:'0 кредитов',pending:'Запуск пока недоступен. Оплата не подключена.',plan:'План сессий',chooseProgram:'Выбрать программу',planned:'В разработке',unavailable:'Эта сессия пока недоступна для запуска.',start:'Перейти к началу сессии',next:'На следующем экране действуют обычные условия доступа и отдельное согласие на голос.',analysis:'Это бесплатная подготовка к письменному анализу, не живая голосовая сессия.',last:'Последняя сохранённая встреча',unfinished:'Незавершённая запись; её можно продолжить обычным способом.',close:'Закрыть',empty:'Пока нет доступных вариантов этого направления.',failed:'Не удалось открыть выбранную сессию. Выберите снова.'},
 en:{free:'Free · 1–2 min, up to 3 if needed',text:'Text session selection',relax:'Rest',goal:'Move toward a goal',all:'I already know what I want',rest:'Of course. Let’s choose a way to rest.',aim:'Of course. Let’s choose a format for your goal.',choose:'Choose a suitable session.',recommend:'Suggested',others:'Other options',back:'Change selection',credits:'0 credits',pending:'Starting is not available yet. Payment is not enabled.',plan:'Session plan',chooseProgram:'Choose program',planned:'In development',unavailable:'This session is not available to start yet.',start:'Continue to session start',next:'The next screen retains normal access checks and separate voice consent.',analysis:'This is free preparation for a written review, not a live voice session.',last:'Last saved encounter',unfinished:'Unfinished record; you can resume it through the usual controls.',close:'Close',empty:'No options for this direction are available yet.',failed:'Could not open the selected session. Choose again.'},
 es:{free:'Gratis · 1–2 min, hasta 3 si hace falta',text:'Selección de sesión por texto',relax:'Descansar',goal:'Acercarme a una meta',all:'Ya sé lo que quiero',rest:'De acuerdo. Elijamos una forma de descansar.',aim:'De acuerdo. Elijamos un formato para tu meta.',choose:'Elige una sesión adecuada.',recommend:'Sugerencia',others:'Otras opciones',back:'Cambiar elección',credits:'0 créditos',pending:'Aún no se puede iniciar. El pago no está habilitado.',plan:'Plan de sesiones',chooseProgram:'Elegir programa',planned:'En desarrollo',unavailable:'Esta sesión aún no está disponible para iniciar.',start:'Ir al inicio de la sesión',next:'La siguiente pantalla mantiene los controles de acceso y el consentimiento separado para la voz.',analysis:'Es una preparación gratuita para una revisión escrita, no una sesión de voz en directo.',last:'Último encuentro guardado',unfinished:'Registro sin terminar; puedes retomarlo con los controles habituales.',close:'Cerrar',empty:'Todavía no hay opciones para esta dirección.',failed:'No se pudo abrir la sesión elegida. Elige de nuevo.'}
}
export default function MyCoachSmartStart({lang='en',personaId,name,history,options=[],programTree=[],contextScenarioId,onDismiss,onNavigate}){
 const w=words[lang]||words.en,c=smartStartCopy(lang),heading=useId(),dialog=useRef(null)
 const [direction,setDirection]=useState(null),[picked,setPicked]=useState(null),[failed,setFailed]=useState(false),[expandedProgram,setExpandedProgram]=useState(null),[typed,setTyped]=useState(''),[typeNotice,setTypeNotice]=useState(false)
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
 const monthly=coachCreditMonthlyOffer(lang)
 const visibleGroups=programTree.map(group=>({...group,programs:group.programs.filter(program=>direction==='all'||group.id===direction||program.options.some(row=>row.direction===direction||row.direction==='both'))})).filter(group=>group.programs.length)
 const typedCopy=({ru:{label:'Или напишите название сессии',send:'Выбрать',unknown:'Не удалось однозначно определить формат. Выберите его из списка.',preview:'Это переход к программе; отдельные условия доступа сохраняются.'},en:{label:'Or enter a session name',send:'Choose',unknown:'The format was not recognized unambiguously. Choose from the list.',preview:'This opens the program; its independent access conditions still apply.'},es:{label:'O escribe el nombre de una sesión',send:'Elegir',unknown:'No se ha reconocido el formato de forma inequívoca. Elígelo de la lista.',preview:'Esto abre el programa; se mantienen sus condiciones de acceso.'}})[lang]||{label:'Enter a session name',send:'Choose',unknown:'Choose from the list.',preview:'The program retains its access conditions.'}
 const change=()=>{setPicked(null);setFailed(false);setTypeNotice(false);setTyped('')}
 function submitSelection(event){
  event.preventDefault()
  const match=smartStartTextSelection(typed,lang,options)
  setTyped('');setFailed(false);setTypeNotice(!match)
  if(!match)return
  setExpandedProgram(null)
  if(match.kind==='direction'){setDirection(match.direction);setPicked(null)}
  else{setDirection('all');setPicked({id:match.id,sessionId:match.sessionId})}
 }
 return <dialog ref={dialog} className={styles.topicDialog} data-coach-smart-start-dialog aria-labelledby={heading} onClose={onDismiss} onCancel={event=>{event.preventDefault();onDismiss()}}>
   <div className={styles.topicHeader}><div><h2 id={heading}>Smart Start · {SMART_START_DESCRIPTOR.subtitle[lang]||SMART_START_DESCRIPTOR.subtitle.en}</h2><p>{w.free} · {w.text}</p></div><button type="button" className={styles.topicClose} aria-label={w.close} onClick={()=>dialog.current?.close()}><X size={23} aria-hidden="true"/></button></div>
   <div className={styles.topicGroups} data-smart-start-step={chosen?'confirm':direction?'choose':'intent'}>
    <div aria-live="polite" style={{display:'grid',gap:8,minWidth:0,overflowWrap:'anywhere'}}>
      {!direction&&!chosen&&<><strong>{name}</strong>{coachName&&<p style={{margin:0,fontSize:13}}>{w.last}: {record.date} · {coachName}{recordTitle?' · '+recordTitle:''}{record.sessionStatus==='unfinished'?' · '+w.unfinished:''}</p>}<p style={{margin:0}}>{c.welcome} {c.intent}</p></>}
      {direction&&!chosen&&<p style={{margin:0}}>{direction==='relax'?w.rest:direction==='goal'?w.aim:w.choose}</p>}
      {chosen&&<><strong>{chosen.title}</strong><p style={{margin:0}}>{chosen.description}</p>{chosen.kind==='written-analysis'&&<p style={{margin:0}}>{w.analysis}</p>}{chosen.kind==='program-preview'&&<p style={{margin:0}}>{typedCopy.preview}</p>}<p style={{margin:0}}>{chosen.duration}{chosen.duration?' · ':''}{coachCreditDetail(chosen.tariff,lang)}</p><p style={{margin:0}}>{chosen.credits===0?c.confirm:chosen.status||w.pending}</p>{chosen.tariff?.access==='paid'&&<><strong>{monthly.label}</strong><small>{monthly.notice}</small></>}</>}
    </div>
    {!chosen&&<form onSubmit={submitSelection} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto',gap:6}}><label style={{gridColumn:'1/-1'}} htmlFor={heading+'-selection'}>{typedCopy.label}</label><input id={heading+'-selection'} data-smart-start-text value={typed} onChange={event=>{setTyped(event.target.value);setTypeNotice(false)}} autoComplete="off" maxLength={160} style={{minWidth:0,minHeight:44,borderRadius:10,padding:'6px 9px',fontSize:16}}/><button type="submit" className={styles.topicChoice} data-smart-start-text-choose disabled={!typed.trim()}>{typedCopy.send}</button>{typeNotice&&<small role="status" style={{gridColumn:'1/-1'}}>{typedCopy.unknown}</small>}</form>}
    {!direction&&!chosen&&['relax','goal','all'].map(id=><button key={id} type="button" className={styles.topicChoice} data-smart-start-direction={id} onClick={()=>setDirection(id)}><span>{w[id]}</span><ChevronRight size={18} aria-hidden="true"/></button>)}
    {direction&&!chosen&&<>
      {visibleGroups.length===0&&<p>{w.empty}</p>}
      {direction!=='all'&&rows[0]?.credits===0&&<button type="button" className={styles.topicChoice} data-smart-start-recommendation onClick={()=>setPicked({id:rows[0].id,sessionId:rows[0].sessionId})}><span>{w.recommend} · {rows[0].title}<br/><small>{rows[0].duration} · {coachCreditLabel(rows[0].tariff,lang)}</small></span><ChevronRight size={18} aria-hidden="true"/></button>}
      {visibleGroups.map(group=><section key={group.id} data-smart-start-category={group.id} style={{display:'grid',gap:5}}><strong>{group.title}</strong>{group.programs.map(program=>{
       const expanded=expandedProgram===program.id,hasPlan=program.sections.length>0||program.options.length>1
       return <div key={program.id} data-smart-start-program={program.id}>
        <button type="button" className={styles.topicChoice} aria-expanded={hasPlan?expanded:undefined} onClick={()=>hasPlan?setExpandedProgram(expanded?null:program.id):setPicked({id:program.options[0].id,sessionId:program.options[0].sessionId})}><span style={{textAlign:'start',minWidth:0}}>{program.title}<br/><small>{program.count?program.count+' · ':''}{coachCreditLabel(program.tariff,lang)}</small></span><ChevronRight size={18} aria-hidden="true"/></button>
        {expanded&&<div style={{display:'grid',gap:6,padding:'4px 12px 10px',fontSize:14,overflowWrap:'anywhere'}}>
         {program.options.map(row=><button key={row.id+':'+(row.sessionId||'')} type="button" className={styles.topicChoice} data-smart-start-option={row.sessionId||row.id} onClick={()=>setPicked({id:row.id,sessionId:row.sessionId})}><span>{program.options.length===1?w.chooseProgram:row.title}<br/><small>{row.duration}{row.duration?' · ':''}{coachCreditLabel(row.tariff,lang)}{!row.href?' · '+(row.status||w.unavailable):''}</small></span></button>)}
         {program.sections.length>0&&<details><summary>{w.plan}</summary>{program.sections.map((section,i)=><div key={section.id+':'+i} style={{margin:'7px 0'}}><strong>{section.title||w.plan}{section.status==='planned'?' · '+w.planned:''}{section.durationMinutes?' · '+section.durationMinutes+' '+(lang==='ru'?'мин':'min'):''}</strong>{section.lessons.map((lesson,j)=><p key={(lesson.id||'lesson')+':'+j} style={{margin:'4px 0'}}>{j+1}. {lesson.title}</p>)}</div>)}</details>}
        </div>}
       </div>
      })}</section>)}
      <button type="button" className={styles.topicChoice} onClick={()=>{setDirection(null);setExpandedProgram(null);change()}}>{w.back}</button>
    </>}
    {chosen&&<>
      {chosen.credits===0&&chosen.href&&<><button type="button" className={styles.topicChoice} data-smart-start-confirm onClick={event=>{if(event.nativeEvent.isTrusted&&!onNavigate(chosen.id,chosen.sessionId))setFailed(true)}}>{w.start}<ChevronRight size={18} aria-hidden="true"/></button><small>{w.next}</small></>}
      {failed&&<p role="alert">{w.failed}</p>}
      <button type="button" className={styles.topicChoice} onClick={change}>{w.back}</button>
    </>}
   </div>
 </dialog>
}
