'use client'
import {Sprout} from 'lucide-react'
import {useEffect,useState} from 'react'
import AssessmentVoice from './assessment-voice'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {DISCOVERY_COACH_IDS} from '@/lib/app/discovery-coach-profile.mjs'
import styles from './discovery-golden-frame.module.css'
const COPY={ru:{coach:'ИИ-коуч',hello:'Приветствие',title:'Добро пожаловать!',visual:'Видеоряд коуча, отдельное аудио'},en:{coach:'AI coach',hello:'Welcome',title:'Welcome!',visual:'Coach visuals, separate narration'},es:{coach:'Coach IA',hello:'Bienvenida',title:'¡Te damos la bienvenida!',visual:'Vídeo del coach, narración aparte'}}
const MEDIA={
 mira:['mira-natural-calm-v2.mp4','mira-natural-calm-v2.webp'],max:['max-natural-calm-v2.mp4','max-natural-calm-v2.webp'],
 sofia:['sofia-natural-calm-v2.mp4','sofia-natural-calm-v2.webp'],alex:['alex-natural-calm-v2.mp4','alex-natural-calm-v2.webp'],
 merlin:['merlin-greeting-real-v2.mp4','merlin-greeting-real-v2.webp'],harry:['harry-soft-calm.mp4','harry-soft-calm.webp'],
 genie:['genie-natural-encourage-v2.mp4','genie-calm-loop-poster.webp']
}
const ROOT='/images/holistic-house/my-coach-motion/'
function CoachVisual({coachId}){
 const [motion,setMotion]=useState(false),[failed,setFailed]=useState(false)
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setMotion(!media.matches&&document.visibilityState!=='hidden');update();media.addEventListener?.('change',update);document.addEventListener('visibilitychange',update);return()=>{media.removeEventListener?.('change',update);document.removeEventListener('visibilitychange',update)}},[])
 const [video,poster]=MEDIA[coachId]
 return motion&&!failed?<video className={styles.coachVisual} src={ROOT+video} poster={ROOT+poster} muted autoPlay loop playsInline preload="metadata" aria-hidden="true" onError={()=>setFailed(true)}/>:<img className={styles.coachVisual} src={ROOT+poster} alt="" decoding="async"/>
}
export default function DiscoveryWelcome({locale='en',itemId,text,mode='text',onModeChange,enabled=true,coachId,children,displayText=text,compact=false,portraitOverlay=false}){
 const t=COPY[locale]||COPY.en
 const coach=DISCOVERY_COACH_IDS.includes(coachId)?coachId:null
 const name=coach?localCoachText(getCoachPersona(coach)?.name,locale):null
 return <div className={styles.welcome} data-discovery-welcome data-portrait-overlay={portraitOverlay?"true":undefined} data-compact={compact?'true':undefined}>
  {coach&&<div className={styles.coachPortrait} data-discovery-coach={coach} role="group" aria-label={t.coach+' '+name}>
   <CoachVisual key={coach} coachId={coach}/>
   <div className={styles.coachName}><small>{t.coach}</small><strong>{name}</strong><small>{t.visual}</small></div>
   {portraitOverlay&&enabled&&<AssessmentVoice locale={locale} item={{id:itemId,locale,text}} mode={mode} onModeChange={onModeChange} enabled={enabled} coachId={coach} variant="portraitOverlay"/>}
  </div>}
  {coach&&enabled&&!portraitOverlay&&<div className={styles.portraitAudio}><AssessmentVoice locale={locale} item={{id:itemId,locale,text}} mode={mode} onModeChange={onModeChange} enabled={enabled} coachId={coach} variant="portrait"/></div>}
  <section className={styles.welcomeText}><p className={styles.welcomeKicker}><Sprout size={20} aria-hidden="true"/>{t.hello}</p><h1>{t.title}</h1><p>{displayText}</p>{children}</section>
 </div>
}
