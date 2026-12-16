'use client'
import {useEffect,useRef} from 'react'
import {Flower2,ChevronLeft} from 'lucide-react'
import styles from './discovery-golden-frame.module.css'
const COPY={en:['Self Discovery','Discover','Explore','Deep Insight'],ru:['Самопознание','Открытие','Исследование','Профиль'],es:['Autoconocimiento','Descubrir','Explorar','Profundizar']}
export default function DiscoveryGoldenFrame({locale,title,courseTitle=null,stage,completed=[],children,footer,runner=false,stepKey=null,stageLabels=null,compactCourse=false,onExit,exitLabel,exitDisabled=false,namedSteps=false,onStageSelect,selectableStages=[],contentTone=null}){
 const t=COPY[locale]||COPY.en
 const labels=stageLabels||t.slice(1)
 const card=useRef(null),rail=useRef(null)
 useEffect(()=>{if(!namedSteps||!rail.current)return;const list=rail.current,active=list.querySelector('[aria-current="step"]');if(!active)return;const outer=list.getBoundingClientRect(),inner=active.getBoundingClientRect();if(inner.left<outer.left||inner.right>outer.right)list.scrollLeft+=inner.left-outer.left-(outer.width-inner.width)/2},[stage,namedSteps,labels.length])
 useEffect(()=>{if(stepKey!==null&&card.current){card.current.scrollTop=0;const heading=card.current.querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}},[stepKey])
 return <section className={styles.frame} data-discovery-golden="v1" data-discovery-mobile-v2 data-discovery-stage={stage} data-compact-course={compactCourse?"true":undefined} data-content-tone={contentTone||undefined}>
  <div className={styles.inner}><header className={styles.header}>{!compactCourse&&<div className={styles.mobileBrand}><Flower2 size={23} aria-hidden="true"/><span>Holistic House</span></div>}{compactCourse?<div className={styles.courseTitle}>{onExit&&<button type="button" className={styles.courseExit} onClick={onExit} disabled={exitDisabled} aria-label={exitLabel}><ChevronLeft size={22} aria-hidden="true"/></button>}<p>{courseTitle||t[0]} · {title}</p></div>:<p>{courseTitle||t[0]} · {title}</p>}
  <ol ref={rail} className={styles.rail+(namedSteps?' '+styles.namedRail:'')} style={{gridTemplateColumns:"repeat("+labels.length+",minmax("+(namedSteps?'66px':'0')+",1fr))"}}>{labels.map((label,i)=><li key={i} aria-current={stage===i+1?'step':undefined} data-complete={completed.includes(i+1)?'true':undefined}>{namedSteps&&onStageSelect?<button type="button" className={styles.railStep} disabled={!selectableStages.includes(i+1)} onClick={()=>onStageSelect(i+1)}><span aria-hidden="true">{completed.includes(i+1)?'✓':i+1}</span><small>{label}</small></button>:<><span>{completed.includes(i+1)?'✓':i+1}</span><small>{label}</small></>}</li>)}</ol></header>
  <div ref={card} className={styles.card+(runner?' '+styles.runnerCard:'')}>{children}</div>
  {footer&&<footer className={styles.footer}>{footer}</footer>}</div>
 </section>
}
