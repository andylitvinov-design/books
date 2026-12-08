'use client'
import {Sprout} from 'lucide-react'
import {useEffect,useState} from 'react'
import AssessmentVoice from './assessment-voice'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {DISCOVERY_COACH_IDS} from '@/lib/app/discovery-coach-profile.mjs'
import {protectedCoachPresence} from '@/lib/coaching/coach-reaction-v4-registry.mjs'
import {REACTION_V4_RELEASED} from '@/lib/coaching/coach-reaction-v4-release.mjs'
import {qualityScreenedPublicPresence} from '@/lib/coaching/coach-reaction-quality.mjs'
import {stagedV8Presentation} from '@/lib/coaching/coach-reaction-v8.mjs'
import styles from './discovery-golden-frame.module.css'
const COPY={ru:{coach:'ИИ-коуч',hello:'Приветствие',title:'Добро пожаловать!',visual:'Видеоряд коуча, отдельное аудио'},en:{coach:'AI coach',hello:'Welcome',title:'Welcome!',visual:'Coach visuals, separate narration'},es:{coach:'Coach IA',hello:'Bienvenida',title:'¡Te damos la bienvenida!',visual:'Vídeo del coach, narración aparte'}}
// Course narration is independent of the approved HD neutral presence.
 // Use the same source-quality policy as My Coach; never fall back to old SD loops.
function CoachVisual({coachId}){
 const [motion,setMotion]=useState(false),[failed,setFailed]=useState(false)
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setMotion(!media.matches&&document.visibilityState!=='hidden');update();media.addEventListener?.('change',update);document.addEventListener('visibilitychange',update);return()=>{media.removeEventListener?.('change',update);document.removeEventListener('visibilitychange',update)}},[])
 const pinned=protectedCoachPresence(coachId,REACTION_V4_RELEASED)
 const presence=stagedV8Presentation(coachId,REACTION_V4_RELEASED,qualityScreenedPublicPresence(coachId,REACTION_V4_RELEASED,pinned))
 const hd=presence&&Math.min(presence.width,presence.height)>=1080
 const poster=hd?presence.poster:pinned&&Math.min(pinned.width,pinned.height)>=1080?pinned.poster:null
 if(!poster)return null
 return motion&&!failed&&hd?<video className={styles.coachVisual} src={presence.src} poster={poster} muted autoPlay loop playsInline preload="metadata" aria-hidden="true" onLoadedMetadata={event=>{const video=event.currentTarget;if(video.videoWidth!==presence.width||video.videoHeight!==presence.height)setFailed(true)}} onError={()=>setFailed(true)}/>:<img className={styles.coachVisual} src={poster} alt="" decoding="async"/>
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
