'use client'
import {useState} from 'react'
import Link from 'next/link'
import {starGeometry} from '@/lib/app/personality-star.mjs'
import {v16SourceQuery} from '@/lib/app/personality-v16-source-route.mjs'
import styles from './personality-v16-passports.module.css'
const groupNames=['Стресс и энергия','Любовь и отношения','Личность и опора','Цели и самореализация']
const colors=['#176e6e','#aa4068','#7753b1','#966a1f']
const statusCopy={'not-in-plan':'Не входит в назначенную редакцию',unavailable:'Методика пока недоступна','not-measured':'Не измерено','in-progress':'Тест начат',unverified:'Требует проверки',measured:'Измерено'}
const coords=points=>points.map(p=>p.join(',')).join(' ')
export default function PersonalityV16Star({star}){
 const [expanded,setExpanded]=useState(false)
 const axes=star.axes.filter(a=>expanded||a.main)
 const g=starGeometry(axes),measured=axes.filter(a=>a.value!==null).length
 return <section className={styles.card} data-personality-star={star.version}>
  <h2>Звезда личности</h2>
  <div className={styles.starSwitch}><button type="button" aria-pressed={!expanded} onClick={()=>setExpanded(false)}>16 основных</button><button type="button" aria-pressed={expanded} onClick={()=>setExpanded(true)}>48 подробных</button></div>
  <p aria-live="polite"><strong>{measured} из {axes.length}</strong> лучей измерено</p>
  <svg data-v16-personality-star-chart viewBox="0 0 240 240" className={styles.starChart} role="img" aria-label={'Звезда личности: '+measured+' из '+axes.length+' отдельных характеристик измерено'}>
   {g.rings.map((ring,i)=><polygon key={i} points={coords(ring)} fill="none" stroke={i===1?'#8b8b82':'#e9dfd1'} strokeDasharray={i===1?'3 3':undefined} strokeWidth=".8"/>)}
   {g.points.map(a=><line key={a.id} x1="120" y1="120" x2={a.outer[0]} y2={a.outer[1]} stroke={colors[a.group]} strokeOpacity={a.main?.8:.35} strokeWidth={a.main?1.1:.7}/>)}
   {g.complete&&<polygon points={coords(g.points.map(a=>a.point))} fill="#067a671b"/>}
   {g.segments.map((s,i)=><polyline key={i} points={coords(s)} fill="none" stroke="#067a67" strokeWidth="1.6"/>)}
   {g.points.map(a=>a.point&&<circle key={a.id} cx={a.point[0]} cy={a.point[1]} r={expanded?1.7:2.7} fill="#067a67"><title>{a.label}: {Math.round(a.value)}/100</title></circle>)}
   {g.points.map(a=>a.main&&<text key={a.id} x={120+(a.outer[0]-120)*1.10} y={120+(a.outer[1]-120)*1.10} textAnchor="middle" dominantBaseline="central" fontSize="7" fill={colors[a.group]}>{a.lesson}</text>)}
  </svg>
  <div className={styles.starLegend}>{groupNames.map((s,i)=><span key={s}><i style={{background:colors[i]}}/>{s}</span>)}</div>
  <p className={styles.meta}>Положение каждого луча — математическое преобразование собственного диапазона шкалы в 0–100, не процентиль, не клиническая норма и не рейтинг. 50 — середина шкалы. Более высокий балл не всегда лучше. Пустые лучи не равны нулю.</p>
  <p className={styles.meta}>Клинические и контекстные показатели, полный межличностный циркумплекс и шкалы выражения эмоций представлены отдельно в паспортах. Исторические тесты вне курса не заполняют эту звезду.</p>
  <details><summary>Характеристики и исходные значения</summary>{groupNames.map((group,i)=><section key={group}><h3>{group}</h3>{axes.filter(a=>a.group===i).map(a=><details key={a.id} className={styles.starAxis}><summary><strong>{a.label}</strong><span>{a.value===null?statusCopy[a.status]||'Не измерено':Math.round(a.value)+'/100'}</span></summary>{a.raw?<><p>Исходный балл: {a.raw.value} (диапазон {a.raw.min}–{a.raw.max}) · RU</p>{a.interpretation?.summary&&<p>{a.interpretation.summary}</p>}{a.interpretation?.steps?.length>0&&<ul>{a.interpretation.steps.map((s,j)=><li key={j}>{s}</li>)}</ul>}<Link href={'/ru/app/results/'+encodeURIComponent(a.source.id)+'?'+v16SourceQuery(a.assignedLesson)} prefetch={false}>Открыть исходный результат</Link></>:<p>Нет подтверждённого измерения из назначенного курса.</p>}</details>)}</section>)}</details>
 </section>
}
