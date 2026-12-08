'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {safePlaceScenario,safePlaceNextStage,safePlaceFieldValue,safePlaceCanFinish} from '@/lib/coaching/dreams-safe-place.mjs'
import s from './dreams-safe-place-practice.module.css'
const copy={
 ru:{mode:'Самостоятельная практика · без живого ИИ-диалога',privacy:'Ответы остаются только на этой странице до выхода или обновления. Микрофон, внешние ИИ и сохранение в кабинете не используются.',warning:'Только для взрослых в безопасной обстановке. Не за рулём. Не начинайте при остром кризисе, выраженной дезориентации или если вам трудно оставаться в настоящем. В такой ситуации обратитесь за поддержкой человека; при непосредственной опасности — к местной экстренной службе.',start:'Начать знакомство',agree:'Я нахожусь в подходящей обстановке и хочу попробовать',consent:'Хотите попробовать образную часть? Глаза можно оставить открытыми.',yes:'Да',no:'Нет, только возвращение',new:'Новая сессия',next:'Далее',stop:'Остановить имагинацию',exit:'Выйти из сессии',back:'К Dreams Coaching',coaches:'Выбрать другого коуча',quiet:'Начать тихую паузу',pause:'Прервать паузу',skip:'Пропустить',confirm:'Подтвердить ответ',edit:'Уточнить ответ',recorded:'Введён',verified:'Подтверждён вами',optional:'Ответы необязательны.',orientation:'Я вернулся(ась) вниманием в настоящее',support:'Мне нужно больше времени или поддержка',finish:'Да, готов(а) завершить',stay:'Ещё не готов(а)',thanks:'Спасибо за практику!',review:'Ваш локальный протокол',done:'Завершено по вашему подтверждению.',notSaved:'Данные не сохранены в личном кабинете.',time:'Ориентир',min:'мин',sec:'сек',ground:'Не нужно продолжать образ. Посмотрите вокруг; если трудно восстановиться, обратитесь к человеку рядом или специалисту.',skipped:'Пропущено',empty:'Не заполнено',noImage:'Образ не обязателен; можно опираться на реальный предмет.',prompt:'Ориентиры не являются диагностикой. Вы можете завершить раньше.'},
 en:{mode:'Self-guided practice · no live AI dialogue',privacy:'Answers stay on this page until you leave or reload. No microphone, external AI or account storage is used.',warning:'Adults only, in suitable surroundings. Not while driving. Do not begin during an acute crisis, marked disorientation or difficulty staying present. Seek human support; in immediate danger, contact local emergency services.',start:'Begin check-in',agree:'I am in suitable surroundings and wish to try',consent:'Would you like to try imagery? You can keep your eyes open.',yes:'Yes',no:'No, return to the present',new:'New session',next:'Next',stop:'Stop imagery',exit:'Leave session',back:'Back to Dreams Coaching',coaches:'Choose another coach',quiet:'Begin quiet pause',pause:'End pause',skip:'Skip',confirm:'Confirm answer',edit:'Edit answer',recorded:'Entered',verified:'Confirmed by you',optional:'Answers are optional.',orientation:'My attention is back in the present',support:'I need more time or support',finish:'Yes, I am ready to finish',stay:'Not ready yet',thanks:'Thank you for the practice!',review:'Your local protocol',done:'Finished with your confirmation.',notSaved:'Not saved to your private account.',time:'Guide',min:'min',sec:'sec',ground:'There is no need to continue the image. Look around; if it is hard to settle, reach out to someone nearby or a professional.',skipped:'Skipped',empty:'Unanswered',noImage:'An image is not required; a real object can be your focus.',prompt:'These are not diagnostic measures. You may finish early.'},
 es:{mode:'Práctica autónoma · sin diálogo de IA en vivo',privacy:'Las respuestas permanecen en esta página hasta salir o recargar. No se usa micrófono, IA externa ni almacenamiento en la cuenta.',warning:'Solo adultos, en un entorno adecuado. No mientras conduce. No comience durante una crisis aguda, desorientación marcada o dificultad para permanecer en el presente. Busque apoyo humano; ante peligro inmediato, contacte con emergencias locales.',start:'Comenzar',agree:'Estoy en un entorno adecuado y deseo probar',consent:'¿Desea probar la imaginación? Puede mantener los ojos abiertos.',yes:'Sí',no:'No, volver al presente',new:'Sesión nueva',next:'Siguiente',stop:'Detener la imaginación',exit:'Salir de la sesión',back:'Volver a Dreams Coaching',coaches:'Elegir otro coach',quiet:'Iniciar pausa tranquila',pause:'Terminar pausa',skip:'Omitir',confirm:'Confirmar respuesta',edit:'Editar respuesta',recorded:'Introducido',verified:'Confirmado por usted',optional:'Las respuestas son opcionales.',orientation:'Mi atención ha vuelto al presente',support:'Necesito más tiempo o apoyo',finish:'Sí, deseo terminar',stay:'Aún no',thanks:'¡Gracias por la práctica!',review:'Su protocolo local',done:'Finalizado con su confirmación.',notSaved:'No guardado en su cuenta privada.',time:'Orientación',min:'min',sec:'s',ground:'No necesita seguir con la imagen. Mire a su alrededor; si le cuesta estabilizarse, busque apoyo de alguien cercano o de un profesional.',skipped:'Omitido',empty:'Sin respuesta',noImage:'No necesita una imagen; puede centrarse en un objeto real.',prompt:'No son medidas diagnósticas. Puede terminar antes.'}
}
export default function DreamsSafePlacePractice({locale}){
 const t=copy[locale],scenario=safePlaceScenario(locale)
 const [stageId,setStageId]=useState(null),[agreed,setAgreed]=useState(false),[consented,setConsented]=useState(false)
 const [stopped,setStopped]=useState(false),[oriented,setOriented]=useState(false),[completed,setCompleted]=useState(false)
 const [values,setValues]=useState({}),[reviewed,setReviewed]=useState({}),[quiet,setQuiet]=useState(0),[waiting,setWaiting]=useState(false),[support,setSupport]=useState(false)
 const stage=scenario.stages.find(x=>x.id===stageId)
 const returnStage=()=>{setQuiet(0);setWaiting(false);setStageId('return');setOriented(false);setSupport(false)}
 useEffect(()=>{
  if(!waiting||quiet<=0)return
  const timer=setTimeout(()=>{if(document.visibilityState==='visible')setQuiet(n=>Math.max(0,n-1))},1000)
  // Tick while hidden too, but do not subtract quiet time until visible.
  const visibility=()=>{if(document.visibilityState==='hidden')setWaiting(false)}
  document.addEventListener('visibilitychange',visibility)
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',visibility)}
 },[waiting,quiet])
 useEffect(()=>{if(quiet===0)setWaiting(false)},[quiet])
 function mark(id,value){
  setValues(v=>({...v,[id]:value}));setReviewed(v=>({...v,[id]:true}))
 }
 function input(id,value){
  setValues(v=>({...v,[id]:value}));setReviewed(v=>({...v,[id]:false}))
 }
 function start(){
  if(!agreed)return
  mark('continuity',t.new);setStageId('contact')
 }
 function consent(yes){
  mark('practice_consent',yes?t.yes:t.no);setConsented(yes)
  if(!yes){setStopped(true);returnStage()}else setStageId('ground')
 }
 function next(){
  if(stageId==='request')return
  const nextId=safePlaceNextStage(stageId,{consented,stopped,oriented})
  if(nextId){setWaiting(false);setQuiet(0);setStageId(nextId)}
 }
 function stop(){
  setStopped(true);setConsented(false);returnStage()
 }
 function finish(){
  if(!safePlaceCanFinish({oriented,ready:true}))return
  mark('ready_to_finish',t.yes);setCompleted(true);setQuiet(0);setWaiting(false)
 }
 const fields=stage?scenario.fields.filter(f=>f.stage===stage.id&&f.kind!=='choice'):[]
 const back='/'+locale+'/my-coach/programs/dreams-coaching'
 return <main lang={locale} className={s.page} data-dreams-safe-place data-scenario-release={scenario.release}>
  <header className={s.hero}><Link href={back} prefetch={false}>{t.back}</Link><small>MY COACH · DREAMS SESSIONS · 30 {t.min}</small><h1>{scenario.title}</h1><p>{t.mode}</p></header>
  {!stageId?<section className={s.panel}><p>{scenario.description}</p><p>{t.privacy}</p><p>{t.warning}</p><label className={s.check}><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/>{t.agree}</label><button disabled={!agreed} onClick={start}>{t.start}</button></section>:completed?<section className={s.panel} data-safe-place-completion><h2>{t.thanks}</h2><p>{t.done} {t.notSaved}</p><h3>{t.review}</h3><dl>{scenario.fields.map(f=><div key={f.id}><dt>{f.label}</dt><dd>{reviewed[f.id]===true?(values[f.id]||t.skipped):t.empty}</dd></div>)}</dl><Link className={s.primary} href={back} prefetch={false}>{t.back}</Link><Link className={s.primary} href={'/'+locale+'/my-coach'} prefetch={false}>{t.coaches}</Link></section>:<section className={s.panel} data-safe-place-stage={stage.id}>
   <p className={s.timing}>{t.time}: {stage.start/60}–{stage.end/60} {t.min}</p><progress value={stage.start} max={scenario.durationSeconds} aria-label={stage.title}/><h2>{stage.title}</h2><p className={s.guide}>{stage.guide}</p>
   {stage.quiet>0&&<div className={s.quiet}>{waiting?<><span aria-live="off">{quiet} {t.sec}</span><button className={s.secondary} onClick={()=>setWaiting(false)}>{t.pause}</button></>:<button className={s.secondary} onClick={()=>{setQuiet(quiet||stage.quiet);setWaiting(true)}}>{t.quiet} · {quiet||stage.quiet} {t.sec}</button>}</div>}
   {!waiting&&<>{fields.length>0&&<p className={s.muted}>{t.optional}</p>}{fields.map(f=>{
    const v=values[f.id]||'',valid=safePlaceFieldValue(f,v)
    return <div className={s.field} key={f.id}><label htmlFor={'safe-'+f.id}>{f.label}</label>
    {f.kind==='rating'?<select id={'safe-'+f.id} value={v} disabled={reviewed[f.id]===true} onChange={e=>input(f.id,e.target.value)}><option value="">{t.skip}</option>{Array.from({length:11},(_,i)=><option key={i} value={String(i)}>{i}</option>)}</select>:<textarea id={'safe-'+f.id} maxLength={1200} value={v} disabled={reviewed[f.id]===true} onChange={e=>input(f.id,e.target.value)}/>}
    <p className={s.muted}>{valid!==null?'☑':'☐'} {t.recorded} · {reviewed[f.id]===true?'☑':'☐'} {t.verified}</p>
    {reviewed[f.id]===true?<button className={s.secondary} onClick={()=>setReviewed(r=>({...r,[f.id]:false}))}>{t.edit}</button>:<div className={s.actions}><button className={s.secondary} disabled={valid===null} onClick={()=>mark(f.id,valid)}>{t.confirm}</button><button className={s.secondary} onClick={()=>mark(f.id,'')}>{t.skip}</button></div>}</div>
   })}
   {stageId==='request'?<><p>{t.consent}</p><div className={s.actions}><button onClick={()=>consent(true)}>{t.yes}</button><button className={s.secondary} onClick={()=>consent(false)}>{t.no}</button></div></>:stageId==='return'?<><button onClick={()=>{setOriented(true);mark('orientation',t.orientation);setSupport(false);setStageId('integrate')}}>{t.orientation}</button><button className={s.secondary} onClick={()=>setSupport(true)}>{t.support}</button>{support&&<p role="status">{t.ground}</p>}</>:stageId==='finish'?<><button onClick={finish}>{t.finish}</button><button className={s.secondary} onClick={returnStage}>{t.stay}</button></>:<button onClick={next}>{t.next}</button>}</>}
   {stageId!=='return'&&stageId!=='finish'&&<button className={s.stop} onClick={stop}>{t.stop}</button>}
   <Link className={s.exit} href={back} prefetch={false}>{t.exit}</Link><p className={s.muted}>{t.prompt}</p>
  </section>}
 </main>
}
