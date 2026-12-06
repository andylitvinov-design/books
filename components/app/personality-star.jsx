'use client'
import {useState,useMemo} from 'react'
import {buildPersonalityStar,starGeometry,PERSONALITY_STAR_VERSION} from '@/lib/app/personality-star.mjs'
import styles from './personality-star.module.css'
const copy={
 ru:{title:'Звезда личности',basic:'Базовая · 16',expanded:'Расширенная · 48',current:'Текущий уровень',mean:'Личное среднее прошлых измерений',reference:'Середина шкалы · 50/100',note:'50 — математическая середина диапазона, не среднее по населению и не клиническая норма. Лучи показывают отдельные конструкты; больше не всегда лучше. Это профиль самооценки, не диагноз.',unmeasured:'Не измерено',reserved:'Уточняющая ось ещё не утверждена',count:'Измерено',lang:'Язык измерений',details:'Показатели и исходные баллы',waiting:'Звезда появится по мере прохождения подтверждённых тестов курса. Пропуски не заменяются нулями.',groups:['Тело и энергия','Отношения','Личность','Самореализация'],date:'Дата измерения'},
 en:{title:'Personality star',basic:'Basic · 16',expanded:'Expanded · 48',current:'Current level',mean:'Personal mean of past measurements',reference:'Scale midpoint · 50/100',note:'50 is the mathematical scale midpoint, not a population mean or clinical norm. Rays show separate constructs; higher is not always better. Self-assessment profile, not a diagnosis.',unmeasured:'Not measured',reserved:'Additional axis not yet approved',count:'Measured',lang:'Measurement language',details:'Measures and original scores',waiting:'Your star develops as verified course tests are completed. Missing scores are not treated as zero.',groups:['Body and energy','Relationships','Personality','Self-realization'],date:'Measurement date'},
 es:{title:'Estrella de personalidad',basic:'Básica · 16',expanded:'Ampliada · 48',current:'Nivel actual',mean:'Media personal de mediciones anteriores',reference:'Punto medio · 50/100',note:'50 es el punto medio matemático de la escala, no una media poblacional ni una norma clínica. Los ejes representan constructos distintos; más no siempre es mejor. Autoevaluación, no diagnóstico.',unmeasured:'Sin medir',reserved:'Eje adicional aún no aprobado',count:'Medidos',lang:'Idioma de medición',details:'Medidas y puntuaciones originales',waiting:'La estrella se desarrolla al completar pruebas verificadas. Los datos ausentes no se convierten en cero.',groups:['Cuerpo y energía','Relaciones','Personalidad','Autorrealización'],date:'Fecha de medición'}
}
const colors=['#438e81','#b77b8c','#6188b1','#b99a58']
const coords=points=>points.map(p=>p.join(',')).join(' ')
export default function PersonalityStar({locale='en',progress,confirmed}){
 const t=copy[locale]||copy.en
 const [expanded,setExpanded]=useState(false),[language,setLanguage]=useState('en')
 const axes=useMemo(()=>buildPersonalityStar(confirmed?progress:null,{expanded,instrumentLocale:language}),[confirmed,progress,expanded,language])
 const g=starGeometry(axes),count=axes.filter(a=>a.value!==null).length
 const name=a=>a.label?.[locale]||a.label?.en||t.reserved
 return <section className={styles.card} data-personality-star={PERSONALITY_STAR_VERSION}>
  <h2>{t.title}</h2>
  <div className={styles.switch}><button type="button" aria-pressed={!expanded} onClick={()=>setExpanded(false)}>{t.basic}</button><button type="button" aria-pressed={expanded} onClick={()=>setExpanded(true)}>{t.expanded}</button></div>
  <label className={styles.language}>{t.lang}<select value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="ru">Русский</option></select></label>
  <p className={styles.count} aria-live="polite">{t.count}: {count} / {axes.length}</p>
  <svg viewBox="0 0 240 240" className={styles.chart} role="img" aria-label={t.title+' · '+t.count+' '+count+' / '+axes.length}>
   {g.rings.map((ring,i)=><polygon key={i} points={coords(ring)} fill="none" stroke={i===1?'#7d827d':'#d6dcd4'} strokeDasharray={i===1?'3 3':undefined} strokeWidth={i===1?1.25:.65}/>)}
   {g.points.map(a=><line key={a.id} x1="120" y1="120" x2={a.outer[0]} y2={a.outer[1]} stroke={colors[a.group]} strokeOpacity={a.main ? 0.75 : 0.4} strokeWidth={a.main?1.15:.65}/>)}
   {g.complete&&<polygon points={coords(g.points.map(a=>a.point))} fill="#438e812b" stroke="none"/>}
   {g.meanSegments.map((s,i)=><polyline key={'mean'+i} points={coords(s)} fill="none" stroke="#b38a42" strokeWidth="1.7" strokeDasharray="3 2"/>)}
   {g.points.map(a=>a.meanPoint&&<circle key={'mean'+a.id} cx={a.meanPoint[0]} cy={a.meanPoint[1]} r="1.8" fill="#b38a42"/>)}
   {g.segments.map((s,i)=><polyline key={i} points={coords(s)} fill="none" stroke="#246e5c" strokeWidth="1.7" strokeLinejoin="round"/>)}
   {g.points.map((a,i)=>a.point&&<circle key={a.id} cx={a.point[0]} cy={a.point[1]} r={expanded?1.5:2.5} fill="#246e5c"><title>{name(a)}: {Math.round(a.value)}/100</title></circle>)}
   {g.points.map((a,i)=>a.main&&<text key={a.id} x={120+(a.outer[0]-120)*1.10} y={120+(a.outer[1]-120)*1.10} textAnchor="middle" dominantBaseline="central" fontSize="6.8" fill={colors[a.group]}>{expanded?Math.floor(i/3)+1:i+1}</text>)}
  </svg>
  <div className={styles.legend}><span><i className={styles.current}/>{t.current}</span>{axes.some(a=>a.personalMean!==null)&&<span><i style={{background:'#b38a42'}}/>{t.mean}</span>}<span><i className={styles.reference}/>{t.reference}</span></div>
  <div className={styles.legend}>{t.groups.map((label,i)=><span key={label}><i style={{background:colors[i]}}/>{label}</span>)}</div>
  {!count&&<p>{t.waiting}</p>}
  <p className={styles.note}>{t.note}</p>
  <details className={styles.details}><summary>{t.details}</summary>{t.groups.map((group,i)=><section key={group}><h3>{group}</h3>{axes.filter(a=>a.group===i).map(a=><div className={styles.row} key={a.id}><div><strong>{a.main?((i*4+axes.filter(b=>b.group===i&&b.main).findIndex(b=>b.id===a.id))+1)+'. ':''}{name(a)}</strong>{a.source&&<small>{a.key} · {a.raw.value} ({a.raw.min}–{a.raw.max}) · {a.source.locale.toUpperCase()} · {t.date}: {new Date(a.source.date).toLocaleDateString(locale)}</small>}</div><b>{a.value===null?t.unmeasured:Math.round(a.value)+'/100'}{a.personalMean!==null&&<small>{t.mean}: {Math.round(a.personalMean)}/100 · n={a.meanCount}</small>}</b></div>)}</section>)}</details>
 </section>
}
