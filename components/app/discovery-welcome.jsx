'use client'
import {Sprout} from 'lucide-react'
import AssessmentVoice from './assessment-voice'
import styles from './discovery-golden-frame.module.css'
const COPY={ru:{name:'Мира',coach:'ИИ-коуч',hello:'Приветствие',title:'Добро пожаловать!'},en:{name:'Mira',coach:'AI coach',hello:'Welcome',title:'Welcome!'},es:{name:'Mira',coach:'Coach IA',hello:'Bienvenida',title:'¡Te damos la bienvenida!'}}
export default function DiscoveryWelcome({locale='en',itemId,text,mode='text',onModeChange,enabled=true,children}){
 const t=COPY[locale]||COPY.en
 return <div className={styles.welcome} data-discovery-welcome>
  <div className={styles.coachPortrait} role="group" aria-label={t.coach+' '+t.name}>
   <div className={styles.coachName}><small>{t.coach}</small><strong>{t.name}</strong></div>
   {enabled&&<div className={styles.portraitAudio}><AssessmentVoice locale={locale} item={{id:itemId,locale,text}} mode={mode} onModeChange={onModeChange} enabled={enabled} variant="portrait"/></div>}
  </div>
  <section className={styles.welcomeText}><p className={styles.welcomeKicker}><Sprout size={20} aria-hidden="true"/>{t.hello}</p><h1>{t.title}</h1><p>{text}</p>{children}</section>
 </div>
}
