'use client'
import {useState,useMemo,useRef} from 'react'
import {buildPersonalityStar,starGeometry,PERSONALITY_STAR_VERSION,personalityStarAssessmentHref} from '@/lib/app/personality-star.mjs'
import styles from './personality-star.module.css'
const copy={
 ru:{title:'Звезда личности',basic:'Базовая · 16',expanded:'Расширенная · 48',current:'Текущий уровень',mean:'Личное среднее прошлых измерений',reference:'Середина шкалы · 50/100',note:'50 — математическая середина диапазона, не среднее по населению и не клиническая норма. Лучи показывают отдельные конструкты; больше не всегда лучше. Это профиль самооценки, не диагноз.',unmeasured:'Не измерено',reserved:'Уточняющая ось ещё не утверждена',count:'Измерено',sources:'Оси с зарегистрированным источником',printBlocked:'Браузер заблокировал отдельное окно отчёта. Разрешите всплывающие окна и повторите. Личный кабинет не будет отправлен на печать.',lang:'Язык измерений',details:'Показатели и исходные баллы',waiting:'Звезда появится после подтверждённых измерений. Пропуски не заменяются нулями.',groups:['Тело и энергия','Любовь и отношения','Личность и развитие','Работа и самореализация'],date:'Дата измерения'},
 en:{title:'Personality star',basic:'Basic · 16',expanded:'Expanded · 48',current:'Current level',mean:'Personal mean of past measurements',reference:'Scale midpoint · 50/100',note:'50 is the mathematical scale midpoint, not a population mean or clinical norm. Rays show separate constructs; higher is not always better. Self-assessment profile, not a diagnosis.',unmeasured:'Not measured',reserved:'Additional axis not yet approved',count:'Measured',sources:'Axes with a registered source',printBlocked:'The browser blocked the separate report window. Allow pop-ups and try again. The private cabinet will not be printed.',lang:'Measurement language',details:'Measures and original scores',waiting:'Your star develops as verified measurements are completed. Missing scores are not treated as zero.',groups:['Body and energy','Love and relationships','Personality and growth','Work and self-realization'],date:'Measurement date'},
 es:{title:'Estrella de personalidad',basic:'Básica · 16',expanded:'Ampliada · 48',current:'Nivel actual',mean:'Media personal de mediciones anteriores',reference:'Punto medio · 50/100',note:'50 es el punto medio matemático de la escala, no una media poblacional ni una norma clínica. Los ejes representan constructos distintos; más no siempre es mejor. Autoevaluación, no diagnóstico.',unmeasured:'Sin medir',reserved:'Eje adicional aún no aprobado',count:'Medidos',sources:'Ejes con fuente registrada',printBlocked:'El navegador bloqueó la ventana del informe. Permite las ventanas emergentes e inténtalo de nuevo. No se imprimirá el área privada.',lang:'Idioma de medición',details:'Medidas y puntuaciones originales',waiting:'La estrella se desarrolla con mediciones verificadas. Los datos ausentes no se convierten en cero.',groups:['Cuerpo y energía','Amor y relaciones','Personalidad y desarrollo','Trabajo y autorrealización'],date:'Fecha de medición'}
}
const colors=['#438e81','#b77b8c','#6188b1','#b99a58']
const coords=points=>points.map(p=>p.join(',')).join(' ')
export default function PersonalityStar({locale='en',progress,confirmed,results,owner,verify,entries,renderGroups,testCoverage}){
 const t=copy[locale]||copy.en
 const [expanded,setExpanded]=useState(false),[language,setLanguage]=useState('all')
 const courseResultIds=useMemo(()=>new Set(confirmed?Array.from(progress.values()).flatMap(p=>p.measured.map(r=>r.id)):[]),[confirmed,progress])
 const fullAxes=useMemo(()=>buildPersonalityStar(results,{expanded:true,instrumentLocale:language,owner,verify,courseResultIds}),[results,language,owner,verify,courseResultIds])
 const axes=expanded?fullAxes:fullAxes.filter(a=>a.main)
 const messages={
 ru:{version:'V14.1 · рабочая карта профиля',registered:'Зарегистрировано',review:'Ожидает проверки методики',candidate:'Кандидат: не допущен',course:'Из курса',history:'Из личной истории',open:'Открыть тест',norm:'Популяционная средняя не установлена для данной версии и языка.',export:'Печать / сохранить PDF',origin:'Звезда использует подтверждённые результаты курса и личной библиотеки; это не отметка о завершении занятия.'},
 en:{version:'V14.1 · draft profile map',registered:'Registered',review:'Instrument review pending',candidate:'Candidate: not admitted',course:'Course',history:'Personal history',open:'Open test',norm:'A population mean has not been established for this version and language.',export:'Print / save PDF',origin:'The star uses verified course and personal library results; it is not evidence of lesson completion.'},
 es:{version:'V14.1 · mapa de perfil provisional',registered:'Registrado',review:'Revisión pendiente',candidate:'Candidato: no admitido',course:'Curso',history:'Historial personal',open:'Abrir prueba',norm:'No se ha establecido una media poblacional para esta versión e idioma.',export:'Imprimir / guardar PDF',origin:'La estrella usa resultados verificados del curso y la biblioteca personal; no acredita la finalización de una lección.'}
 }[locale]||{}
 const allLabel=({ru:'Все языки',en:'All languages',es:'Todos los idiomas'})[locale]||'All languages'
 const eligible=a=>language==='all'?([locale,'en','ru','es'].map(lang=>personalityStarAssessmentHref(a,lang,entries)).find(Boolean)||null):personalityStarAssessmentHref(a,language,entries)
 const [detailOpen,setDetailOpen]=useState(false),[printBlocked,setPrintBlocked]=useState(false)
 const cardRef=useRef(null)
 function printReport(){
  // A local print document contains only this report, never the surrounding private cabinet.
  const card=cardRef.current
  if(!card)return
  setPrintBlocked(false)
  const w=window.open('','_blank')
  // Never fall back to printing the surrounding authenticated cabinet.
  if(!w){setPrintBlocked(true);return}
  w.opener=null
  const doc=w.document
  doc.title=t.title+' — Holistic House'
  doc.documentElement.lang=locale
  const style=doc.createElement('style')
  style.textContent='@page{margin:15mm}body{font:14px system-ui,sans-serif;color:#24382d;margin:20px}h2{font-size:22px}h3{margin-top:18px}svg{display:block;width:100%;max-width:330px;height:auto;margin:0 auto}p{line-height:1.5}table{border-collapse:collapse;width:100%}td,th{padding:7px;text-align:left;border-bottom:1px solid #ddd;vertical-align:top}tr{break-inside:avoid}small{display:block;color:#526155}button{padding:8px 15px}@media print{button{display:none}body{margin:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}}'
  doc.head.append(style)
  const append=(tag,value,parent=doc.body)=>{const el=doc.createElement(tag);el.textContent=value;parent.append(el);return el}
  append('h2',t.title+' — '+(expanded?t.expanded:t.basic))
  append('p',messages.version+' · '+(language==='all'?allLabel:language.toUpperCase())+' · '+t.count+': '+count+'/'+axes.length)
  append('p',t.sources+': '+sourceCount+'/'+axes.length)
  const svg=card.querySelector('svg')
  if(svg)doc.body.append(doc.importNode(svg,true))
  append('p',t.current+' · '+t.mean+' · '+t.reference)
  append('p',t.note+' '+messages.norm+' '+messages.origin)
  const table=doc.createElement('table');doc.body.append(table)
  for(const [i,group] of t.groups.entries()){
   const row=table.insertRow();const title=doc.createElement('th');title.colSpan=2;title.textContent=group;row.append(title)
   for(const a of axes.filter(a=>a.group===i)){
    const row=table.insertRow(),left=row.insertCell(),right=row.insertCell()
    append('strong',name(a),left)
    append('small',a.source?messages[a.source.origin]+' · '+a.key+' · '+a.raw.value+' ('+a.raw.min+'–'+a.raw.max+') · '+a.source.locale.toUpperCase()+' · '+new Date(a.source.date).toLocaleDateString(locale):a.key+' · '+messages[a.status],left)
    append('strong',a.value===null?t.unmeasured:Math.round(a.value)+'/100',right)
    if(a.personalMean!==null)append('small',t.mean+': '+Math.round(a.personalMean)+'/100 · n='+a.meanCount,right)
   }
  }
  const print=append('button',messages.export);print.type='button';print.onclick=()=>w.print()
  w.focus();w.print()
 }
 const g=starGeometry(axes),count=axes.filter(a=>a.value!==null).length
 const sourceCount=axes.filter(a=>a.pins.some(p=>language==='all'||p.locale===language)).length
 const name=a=>a.label?.[locale]||a.label?.en||t.reserved
 const groupAxes=i=>axes.filter(a=>a.group===i)
 const renderAxis=a=><div className={styles.row} key={a.id}><div><strong>{a.main?a.lesson+'. ':''}{name(a)}</strong>{a.source&&<small>{messages[a.source.origin]} · {a.key} · {a.raw.value} ({a.raw.min}–{a.raw.max}) · {a.source.locale.toUpperCase()} · {t.date}: {new Date(a.source.date).toLocaleDateString(locale)}</small>}{!a.source&&<small>{a.key} · {messages[a.status]}{eligible(a)&&<> · <a href={eligible(a)}>{messages.open}</a></>}</small>}</div><b>{a.value===null?t.unmeasured:Math.round(a.value)+'/100'}{a.personalMean!==null&&<small>{t.mean}: {Math.round(a.personalMean)}/100 · n={a.meanCount}</small>}</b></div>
 return <><section ref={cardRef} className={styles.card} data-personality-star={PERSONALITY_STAR_VERSION}>
  <h2>{t.title}</h2><p className={styles.note}>{messages.version}</p>
  <div className={styles.switch}><button type="button" aria-pressed={!expanded} onClick={()=>setExpanded(false)}>{t.basic}</button><button type="button" aria-pressed={expanded} onClick={()=>setExpanded(true)}>{t.expanded}</button></div>
  <label className={styles.language}>{t.lang}<select value={language} onChange={e=>setLanguage(e.target.value)}><option value="all">{allLabel}</option><option value="en">English</option><option value="ru">Русский</option><option value="es">Español</option></select></label>
  <p className={styles.count} aria-live="polite">{t.count}: {count} / {axes.length}</p>
  <p className={styles.note} aria-live="polite">{t.sources}: {sourceCount} / {axes.length}</p>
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
  {Number.isInteger(testCoverage)&&<p className={styles.note}>{({ru:'Тесты с результатами',en:'Tests with results',es:'Pruebas con resultados'})[locale]}: {testCoverage}</p>}
  {!count&&(!expanded&&fullAxes.some(a=>a.value!==null)?<button type="button" className={styles.print} onClick={()=>setExpanded(true)}>{({ru:'Показать измеренные дополнительные оси',en:'Show measured additional rays',es:'Mostrar ejes adicionales medidos'})[locale]}</button>:<p>{testCoverage>0?({ru:'Результаты тестов уже есть. В выбранной звезде пока нет подтверждённых измерений соответствующих осей. Смотрите баллы в сферах ниже.',en:'Test results are available. The selected star has no verified measurements of matching rays yet. See scores in the groups below.',es:'Hay resultados de pruebas. La estrella seleccionada aún no tiene mediciones verificadas de los ejes correspondientes. Consulta las puntuaciones en los grupos inferiores.'})[locale]:t.waiting}</p>)}
  <details className={styles.details}><summary>{({ru:"Как читать звезду",en:"How to read the star",es:"Cómo leer la estrella"})[locale]}</summary><p className={styles.note}>{t.note} {messages.norm}</p><p className={styles.note}>{messages.origin}</p><p className={styles.note}>{({ru:"В режиме «Все языки» каждый луч показывает последнее подтверждённое измерение своей шкалы. Средние по разным языковым версиям не объединяются. Контекстные тесты без соответствующего луча показаны в группах ниже.",en:"All languages shows the latest verified measurement of each ray, without averaging across language editions. Contextual tests without a matching ray appear in the groups below.",es:"Todos los idiomas muestra la última medición verificada de cada eje sin promediar versiones de distintos idiomas. Las pruebas contextuales sin eje correspondiente aparecen en los grupos inferiores."})[locale]}</p></details><button type="button" className={styles.print} disabled={!count} onClick={printReport}>{messages.export}</button>
  {printBlocked&&<p role="alert" className={styles.note}>{t.printBlocked}</p>}
  {!renderGroups&&<details className={styles.details} open={detailOpen} onToggle={e=>setDetailOpen(e.currentTarget.open)}><summary>{t.details}</summary>{t.groups.map((group,i)=><section key={group}><h3>{group}</h3>{groupAxes(i).map(renderAxis)}</section>)}</details>}
 </section>
 {renderGroups?.({axes,groupAxes,renderAxis,expanded})}
 </>
}
