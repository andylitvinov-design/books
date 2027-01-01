'use client'
import {useState,useEffect} from 'react'
import styles from './coach-card-workspace.module.css'
const copy={
 ru:{title:'Карты и подсказки',accept:'Выбрать карты',decline:'Не сейчас',choose:'Выбери карты',draw:'Выбери за меня',reveal:'Открыть карты',close:'Закрыть панель',cancel:'Завершить расклад',extra:'Уточняющая карта',card:'Карта',symbolic:'Символическая интерпретация, не прогноз.',open:'Открыть изображение',back:'Вернуться к раскладу'},
 en:{title:'Cards & Oracle',accept:'Choose cards',decline:'Not now',choose:'Choose cards',draw:'Choose for me',reveal:'Reveal cards',close:'Collapse panel',cancel:'End reading',extra:'Clarifier card',card:'Card',symbolic:'Symbolic reflection, not a prediction.',open:'View image',back:'Back to spread'},
 es:{title:'Cartas y oráculo',accept:'Elegir cartas',decline:'Ahora no',choose:'Elige las cartas',draw:'Elige por mí',reveal:'Revelar cartas',close:'Minimizar panel',cancel:'Terminar tirada',extra:'Carta aclaratoria',card:'Carta',symbolic:'Reflexión simbólica, no una predicción.',open:'Ver imagen',back:'Volver a la tirada'}
}
// Presentation only. Parent must supply a verified server projection and submit authorized actions.
// Mount immediately ABOVE the existing fixed voice dock; do not alter the dock itself.
export default function CoachCardWorkspace({state,locale='en',pending=false,onAction,onCollapse}){
 const t=copy[locale]||copy.en,[expanded,setExpanded]=useState(null)
 useEffect(()=>{setExpanded(null)},[state?.id,state?.status])
 if(!state||!['offered','selecting','revealed','completed'].includes(state.status)||typeof onAction!=='function')return null
 const action=(type,extra={})=>onAction({type,...extra})
 return <section className={styles.sheet} data-coach-card-workspace aria-label={t.title}>
  <header className={styles.header}><strong>{t.title}</strong>{state.status==='selecting'&&<span role="status">{state.selection.length}/{state.count}</span>}{onCollapse&&<button type="button" aria-label={t.close} onClick={onCollapse}>−</button>}</header>
  {state.status==='offered'&&<div className={styles.actions}><button type="button" disabled={pending} onClick={()=>action('accept')}>{t.accept}</button><button type="button" disabled={pending} onClick={()=>action('decline')}>{t.decline}</button></div>}
  {state.status==='selecting'&&<>
   <p>{t.choose}: {state.count}</p>
   <div className={styles.rail} aria-label={t.choose}>{state.slots.map(slot=>{const n=state.selection.indexOf(slot.slotId);return <button key={slot.slotId} type="button" className={styles.card} aria-label={slot.card?.title||t.card+' '+slot.number} aria-pressed={n>=0} disabled={pending||n<0&&state.selection.length>=state.count} onClick={()=>action(n>=0?'deselect':'select',{slotId:slot.slotId})}>{slot.card?<img src={slot.card.asset} alt={slot.card.alt} loading="lazy"/>:<span className={styles.back} aria-hidden="true">◇</span>}<span className={styles.number}>{n>=0?'✓ '+(n+1):slot.number}</span></button>})}</div>
   <div className={styles.actions}><button type="button" disabled={pending||state.selection.length===state.count} onClick={()=>action('drawForMe')}>{t.draw}</button><button type="button" disabled={pending||state.selection.length!==state.count} onClick={()=>action('reveal')}>{t.reveal}</button></div>
  </>}
  {['revealed','completed'].includes(state.status)&&<>
   <div className={styles.rail}>{state.revealed.map((r,i)=><button key={r.positionId} type="button" className={styles.face} aria-pressed={state.focus===i} aria-label={t.open+': '+r.position+' · '+r.card.title} onClick={()=>{setExpanded(r.positionId);if(state.status==='revealed'&&!pending&&state.focus!==i)action('focus',{index:i})}}><small>{r.position}</small><img src={r.card.asset} alt={r.card.alt}/><span>{r.card.title}</span></button>)}</div>
   {expanded&&state.revealed.some(r=>r.positionId===expanded)&&<div className={styles.expanded}><button type="button" onClick={()=>setExpanded(null)}>{t.back}</button>{state.revealed.filter(r=>r.positionId===expanded).map(r=><img key={r.positionId} src={r.card.asset} alt={r.card.alt}/>)}</div>}
   <small>{t.symbolic}</small>
   {state.status==='revealed'&&<div className={styles.actions}>{state.canClarify&&<button type="button" disabled={pending} onClick={()=>action('clarifyCard')}>{t.extra}</button>}<button type="button" disabled={pending} onClick={()=>action('complete')}>{t.cancel}</button></div>}
  </>}
  {state.status==='selecting'&&<button type="button" disabled={pending} className={styles.cancel} onClick={()=>action('cancel')}>{t.cancel}</button>}
 </section>
}
export function CoachCardAttachment({state,locale='en'}){
 if(!state||!['revealed','completed'].includes(state.status)||!state.revealed?.length)return null
 const t=copy[locale]||copy.en
 return <details className={styles.attachment}><summary>{t.title} · {state.revealed.length}</summary><div className={styles.rail}>{state.revealed.map(r=><figure key={r.positionId}><img src={r.card.asset} alt={r.card.alt} loading="lazy"/><figcaption>{r.position} · {r.card.title}</figcaption></figure>)}</div><small>{t.symbolic}</small></details>
}
