'use client'
import {useEffect,useRef} from 'react'
import styles from './discovery-golden-frame.module.css'
const COPY={en:['Self Discovery','Discover','Explore','Deep Insight'],ru:['Самопознание','Открытие','Исследование','Профиль'],es:['Autoconocimiento','Descubrir','Explorar','Profundizar']}
export default function DiscoveryGoldenFrame({locale,title,stage,completed=[],children,footer,runner=false,stepKey=null}){
 const t=COPY[locale]||COPY.en
 const card=useRef(null)
 useEffect(()=>{if(stepKey!==null&&card.current){card.current.scrollTop=0;const heading=card.current.querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}},[stepKey])
 return <section className={styles.frame} data-discovery-golden="v1" data-discovery-stage={stage}>
  <div className={styles.inner}><header className={styles.header}><p>{t[0]} · {title}</p>
  <ol className={styles.rail}>{t.slice(1).map((label,i)=><li key={i} aria-current={stage===i+1?'step':undefined} data-complete={completed.includes(i+1)?'true':undefined}><span>{completed.includes(i+1)?'✓':i+1}</span><small>{label}</small></li>)}</ol></header>
  <div ref={card} className={styles.card+(runner?' '+styles.runnerCard:'')}>{children}</div>
  {footer&&<footer className={styles.footer}>{footer}</footer>}</div>
 </section>
}
