'use client'
import {Activity,BookOpen,Check,Compass,DoorOpen,Feather,Heart,Leaf,Lightbulb,MessageCircle,Shield,Sparkles,Sun,Target,Users} from 'lucide-react'
import styles from './discovery-golden-frame.module.css'
const icons=[Sun,Leaf,Heart,Compass,Sparkles,Users,BookOpen,Target,MessageCircle,Feather,Shield,Lightbulb]
const colors=['#dbeadf','#f9e4a7','#dce5f3','#eadcec','#f3c9bc','#e7d8c9','#d6e5e0','#f0dfb9','#e5e1d9','#f6ecd9','#eadfc7','#dddeeb','#e8e6e0']
const COPY={ru:{front:'Спереди',back:'Сзади',me:'Я',other:'Другой',map:'Условная карта, не медицинская схема',wheel:'Выбор сферы, не оценка здоровья',my:'Мой вклад',their:'Другой',circumstances:'Обстоятельства',fact:'Факт',assumption:'Предположение',resource:'Ресурс',selected:'Выбрано',answer:'Ваш ответ (необязательно)',illustration:'Условная иллюстрация'},en:{front:'Front',back:'Back',me:'Me',other:'Other',map:'Illustrative map, not a medical diagram',wheel:'Choose an area, not a health score',my:'My contribution',their:'Other person',circumstances:'Circumstances',fact:'Fact',assumption:'Assumption',resource:'Resource',selected:'Selected',answer:'Your answer (optional)',illustration:'Illustration'},es:{front:'Frente',back:'Espalda',me:'Yo',other:'Otra persona',map:'Mapa ilustrativo, no diagrama médico',wheel:'Elige un área, no una puntuación de salud',my:'Mi aporte',their:'Otra persona',circumstances:'Circunstancias',fact:'Hecho',assumption:'Suposición',resource:'Recurso',selected:'Elegido',answer:'Tu respuesta (opcional)',illustration:'Ilustración'}}
function BodyMap({question,selected,onChoose,disabled,locale}){
 const t=COPY[locale]||COPY.en
 const areas=[
  <circle key="head" cx="50" cy="22" r="15"/>,<rect key="neck" x="42" y="37" width="16" height="18" rx="6"/>,
  <path key="shoulders" d="M42 52 Q25 52 23 68 L34 75 L66 75 L77 68 Q75 52 58 52Z"/>,
  <rect key="chest" x="34" y="72" width="32" height="24" rx="7"/>,<path key="belly" d="M35 96H65L69 119Q50 129 31 119Z"/>,
  <rect key="back" x="33" y="66" width="34" height="54" rx="9"/>,
  <path key="arms" d="M23 69 L33 75 23 118 13 116Z M77 69 L67 75 77 118 87 116Z"/>,
  <path key="legs" d="M31 119L49 125 47 178 33 182Z M51 125L69 119 67 182 53 178Z"/>
 ]
 const face=(back)=>{const indexes=back?[0,1,2,5,6,7]:[0,1,2,3,4,6,7];return <div className={styles.bodySide}><svg viewBox="0 0 100 190" aria-hidden="true">
  {indexes.map(i=><g key={i} className={styles.bodyArea} data-selected={selected.includes(i)} onClick={()=>{if(!disabled)onChoose(i)}}><title>{question.options[i][locale]}</title>{areas[i]}</g>)}
 </svg><small>{back?t.back:t.front}</small></div>}
 return <div className={styles.visualPanel}><div className={styles.bodyPair}>{face(false)}{face(true)}</div><small>{t.map}</small></div>
}
function Wheel({question,selected,onChoose,disabled,locale}){
 const n=question.options.length,point=(i,r)=>{const a=(-90+i*360/n)*Math.PI/180;return [100+Math.cos(a)*r,100+Math.sin(a)*r]}
 const ring=r=>Array.from({length:n},(_,i)=>point(i,r).join(',')).join(' ')
 return <div className={styles.visualPanel}><svg className={styles.wheel} viewBox="0 0 200 200" aria-hidden="true">
  {[24,45,66].map(r=><polygon key={r} points={ring(r)} fill="none" stroke="#ddc59e"/>)}
  {question.options.map((o,i)=>{const [x,y]=point(i,66),[a,b]=point(i,82);return <g key={i} onClick={()=>{if(!disabled)onChoose(i)}} className={styles.wheelPoint} data-selected={selected.includes(i)}><title>{o[locale]}</title><line x1="100" y1="100" x2={x} y2={y} stroke={selected.includes(i)?'#146c48':'#d8c19c'} strokeWidth={selected.includes(i)?3:1}/><circle cx={a} cy={b} r="12"/><text x={a} y={b} textAnchor="middle" dominantBaseline="central">{i+1}</text></g>})}
 </svg><small>{(COPY[locale]||COPY.en).wheel}</small></div>
}
function Scene({visual,part,selected,locale,distanceValues}){
 const t=COPY[locale]||COPY.en
 if(visual==='distance'||visual==='circles'){
  const gap=visual==='distance'&&Array.isArray(distanceValues)?distanceValues[selected[0]]??54:54
  return <div className={styles.visualPanel}><svg viewBox="0 0 270 106" className={styles.scene} aria-hidden="true">
   <circle cx="135" cy="53" r="46" fill="none" stroke="#d5bc8e" strokeDasharray="4 4"/><circle cx="135" cy="53" r="30" fill="none" stroke="#e5d5b7"/>
   <circle cx={135-gap/2} cy="40" r="13" fill="#a3bda4" stroke="#507e5e"/><path d={`M${135-gap/2-18} 75q18 -30 36 0`} fill="#b9d4bf" stroke="#507e5e"/>
   <circle cx={135+gap/2} cy="40" r="13" fill="#e8c689" stroke="#a57c3c"/><path d={`M${135+gap/2-18} 75q18 -30 36 0`} fill="#eedab5" stroke="#a57c3c"/>
   <text x={135-gap/2} y="95" textAnchor="middle">{t.me}</text><text x={135+gap/2} y="95" textAnchor="middle">{t.other}</text>
  </svg><small>{t.illustration}</small></div>
 }
 if(visual==='responsibility'||visual==='triad'){
  const labels=visual==='responsibility'?[t.my,t.their,t.circumstances]:[t.fact,t.assumption,t.resource]
  return <div className={styles.triad} aria-hidden="true">{labels.map((label,i)=><div key={i} data-selected={part===i}><span>{i+1}</span><small>{label}</small></div>)}</div>
 }
 if(visual==='doors')return <div className={styles.visualPanel} aria-hidden="true"><div className={styles.doorRow}>{[0,1,2,3].map(i=><div key={i} data-selected={selected.includes(i)}><DoorOpen size={30}/></div>)}</div></div>
 if(visual==='practice')return <div className={styles.practiceArt} aria-hidden="true"><Leaf size={36}/><span>20–30 s</span></div>
 return null
}
export default function DiscoveryExerciseInput({question,value,onChoose,onText,disabled,locale}){
 const t=COPY[locale]||COPY.en,selected=Array.isArray(value)?value:[]
 const visual=question.visual||'plain',cards=['mosaic','cards','palette','body','wheel','compass','doors','circles','distance'].includes(visual),compact=visual==='scale'
 return <>
 {visual==='body'&&<BodyMap question={question} selected={selected} onChoose={onChoose} disabled={disabled} locale={locale}/>}
 {visual==='wheel'&&<Wheel question={question} selected={selected} onChoose={onChoose} disabled={disabled} locale={locale}/>}
 <Scene visual={visual} part={question.part} selected={selected} locale={locale} distanceValues={question.distanceValues}/>
 {question.options?<div className={styles.choices+' '+(compact?styles.scaleGrid:cards?styles.cardChoices:'')} role="group" aria-label={question.prompt[locale]}>
 {question.options.map((o,i)=>{const Icon=icons[i%icons.length],chosen=selected.includes(i);return <button key={i} type="button" aria-pressed={chosen} disabled={disabled} className={compact?styles.scaleChoice:cards?styles.optionCard:undefined} onClick={()=>onChoose(i)}>
  {!compact&&<span className={styles.choiceIcon} aria-hidden="true" style={visual==='palette'?{backgroundColor:colors[i%colors.length]}:undefined}>{chosen?<Check size={17}/>:visual==='wheel'?i+1:visual==='body'?<Activity size={16}/>:visual==='doors'?<DoorOpen size={19}/>:visual==='compass'?<Compass size={19}/>:cards?<Icon size={19}/>:<span>○</span>}</span>}
  <span>{o[locale]}</span>{compact&&chosen&&<Check size={13} aria-hidden="true"/>}
 </button>})}</div>:<label className={styles.answerLabel}>{t.answer}<textarea maxLength={350} rows={4} value={typeof value==='string'?value:''} disabled={disabled} onChange={e=>onText(e.target.value)}/></label>}
 {selected.length>0&&question.max>1&&<small className={styles.selectionCount}>{t.selected}: {selected.length}/{question.max}</small>}
 </>
}
