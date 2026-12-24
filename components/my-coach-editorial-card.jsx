'use client'

import {useEffect,useRef,useState} from 'react'
import {observeDirectoryMedia} from '@/lib/public-coach-directory-media.mjs'
import {Sparkles} from 'lucide-react'
import {coachProfileHref} from '@/lib/coaching/coach-profile-navigation.mjs'
import styles from './my-coach-catalog.module.css'
import heroStyles from './my-coach-mira-landing.module.css'
import {stagedAuditionHref,selectStagedAuditionPersona} from '@/lib/coaching/staged-audition-navigation.mjs'

const copy={
 ru:{intro:'Знакомство',show:'О коуче',close:'Свернуть',status:'Живые сессии пока недоступны',archetype:'Архетип',style:'Стиль',work:'Подход',listen:'Аудиоприветствие',unavailable:'Запись пока недоступна. Текст приветствия — ниже.',textOnly:'На этом языке пока доступен только текст.'},
 en:{intro:'Introduction',show:'About the coach',close:'Close',status:'Live sessions are not available yet',archetype:'Archetype',style:'Style',work:'Approach',listen:'Recorded greeting',unavailable:'The recording is not available yet. Read the greeting below.',textOnly:'Only the text is available in this language for now.'},
 es:{intro:'Presentación',show:'Sobre el coach',close:'Cerrar',status:'Las sesiones en directo aún no están disponibles',archetype:'Arquetipo',style:'Estilo',work:'Enfoque',listen:'Saludo grabado',unavailable:'La grabación aún no está disponible. Lee el saludo abajo.',textOnly:'Por ahora solo está disponible el texto en este idioma.'}
}
// The original gated archive portrait remains the fallback. Both public card
// surfaces use one lightweight derivative rather than the large archive JPEG.
function useDirectoryPortrait(preview){
 const [compactPortraitFailed,setCompactPortraitFailed]=useState(false)
 const [failed,setFailed]=useState(false)
 const compactPortrait=!compactPortraitFailed&&preview.directoryPortrait
 const portrait=compactPortrait||preview.portrait
 return {portrait:failed?null:portrait,onError:()=>compactPortrait?setCompactPortraitFailed(true):setFailed(true)}
}
// Both placements use the same URL. Native lazy loading reaches beyond the
// horizontal picker and several screens down, so gate both on their real box.
function usePortraitSlot(portrait){
 const slot=useRef(null)
 const [visible,setVisible]=useState(false)
 useEffect(()=>{
  if(!portrait||visible||!slot.current)return
  return observeDirectoryMedia(slot.current,()=>setVisible(true))
 },[portrait,visible])
 return {slot,visible}
}
export function MyCoachEditorialShortcut({preview,locale,onOpen}){
 const c=copy[locale]||copy.en
 const {portrait,onError}=useDirectoryPortrait(preview)
 const {slot,visible}=usePortraitSlot(portrait)
 const image=portrait&&<img src={portrait} width={136} height={152} loading="lazy" decoding="async" fetchPriority="low" alt="" onError={onError}/>
 return <a href={'#my-coach-editorial-'+preview.id} className={heroStyles.railCard+' '+styles.editorialShortcut}
  onClick={event=>{event.preventDefault();onOpen()}} aria-label={c.intro+': '+preview.name} title={preview.name+' · '+c.intro} data-my-coach-editorial-shortcut={preview.id}>
  <span ref={slot} className={heroStyles.railPortrait+' '+styles.editorialShortcutPortrait} aria-hidden="true">{preview.symbol}{visible?image:<noscript>{image}</noscript>}</span>
  <strong>{preview.name}</strong>
 </a>
}
// Only load original first-party silent media after the visitor opens the card.
// The greeting plays once; listening loops independently of audio playback.
function EditorialMotion({preview}){
 const [allowed,setAllowed]=useState(false)
 const [listening,setListening]=useState(false)
 const [failed,setFailed]=useState(false)
 useEffect(()=>{
  const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)')
  const sync=()=>setAllowed(!preference?.matches)
  sync()
  preference?.addEventListener?.('change',sync)
  return()=>preference?.removeEventListener?.('change',sync)
 },[])
 if(!preview.motion||!allowed||failed)return null
 return <video key={listening?'listening':'opening'} data-editorial-motion={preview.id}
  src={listening?preview.motion.listening:preview.motion.opening} poster={preview.portrait||undefined}
  muted playsInline autoPlay loop={listening} preload="metadata"
  onEnded={()=>setListening(true)} onError={()=>{if(!listening)setListening(true);else setFailed(true)}}
  aria-hidden="true" style={{width:'100%',maxHeight:320,aspectRatio:'1 / 1',objectFit:'cover',borderRadius:12,display:'block',marginBottom:12}}/>
}

// Only query the existing verified-owner discovery endpoint when an editorial
// profile is expanded. Never infer authorization from the URL or show a
// public-session CTA for a held character. No mint or mic on card open.
function OwnerAuditionLink({locale,personaId}){
 const href=stagedAuditionHref(locale,personaId)
 const [allowed,setAllowed]=useState(false)
 useEffect(()=>{
  if(!href)return
  const controller=new AbortController()
  setAllowed(false)
  fetch('/api/app/my-coach/native-live-token?mode=coach-audition',{credentials:'same-origin',cache:'no-store',signal:controller.signal})
   .then(async response=>response.ok?response.json():null)
   .then(data=>{if(!controller.signal.aborted&&data?.accountId&&selectStagedAuditionPersona(data.choices?.[locale],personaId)===personaId)setAllowed(true)})
   .catch(()=>{})
  return()=>controller.abort()
 },[href,locale,personaId])
 if(!href||!allowed)return null
 return <p><a className={styles.cardButton} href={href} data-my-coach-owner-audition={personaId}>{locale==='ru'?'Пробный живой диалог (владелец)':'Live voice test (owner)'}</a></p>
}

export default function MyCoachEditorialCard({preview,locale,categories,open=false,onToggle}){
 const c=copy[locale]||copy.en
 const {portrait,onError}=useDirectoryPortrait(preview)
 const {slot,visible}=usePortraitSlot(portrait)
 const image=portrait&&<img src={portrait} alt={preview.studio ? preview.alt : ""} width={136} height={152} loading="lazy" decoding="async" fetchPriority="low" onError={onError}
  style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover'}}/>
 const [audioFailed,setAudioFailed]=useState(false)
 const id='my-coach-editorial-'+preview.id
 const profileHref = preview.studio ? null : coachProfileHref(locale,preview.id)
 return <article className={styles.card} data-my-coach-editorial-card={preview.id} id={id}>
  <div ref={slot} className={styles.cardPortrait} style={{position:'relative',display:'grid',placeItems:'center',background:preview.id==='carmen'?'#f5e1e4':'#f3e7cd'}} aria-hidden={preview.studio ? undefined : true}>
   <span style={{fontSize:42}} aria-hidden="true">{preview.symbol}</span>
   {visible?image:<noscript>{image}</noscript>}
  </div>
  <div className={styles.cardBody}>
   <h2>{profileHref ? <a href={profileHref} style={{color:'inherit'}}>{preview.name}</a> : preview.name}</h2><p className={styles.role}>{preview.role}</p>
   {!preview.studio && <div className={styles.cardTags}>{[preview.topic,...preview.related.slice(0,2)].map(topic=><span key={topic}>{categories[topic]}</span>)}</div>}
   <p className={styles.cardMeta}><Sparkles size={13} aria-hidden="true"/>{c.intro}</p>
   <div className={styles.cardFooter}><button type="button" className={styles.cardButton} id={id+'-toggle'} aria-expanded={open} aria-controls={id+'-profile'} onClick={onToggle}>{open?c.close:c.show}</button></div>
   <p className={styles.cardMeta} style={{marginTop:8}}>{profileHref && <><a href={profileHref} style={{color:'inherit'}}>{({ru:'Профиль коуча',en:'Coach profile',es:'Perfil del coach'})[locale]}</a> · </>}{c.status}</p>
  </div>
  {open&&<section className={styles.profile} id={id+'-profile'} aria-label={preview.name}>
   {preview.studio
    ? <img src={preview.portrait} alt={preview.alt} width={600} height={800} loading="lazy"
       style={{display:'block',maxWidth:'100%',width:300,height:'auto',borderRadius:12}}/>
    : <EditorialMotion key={preview.id} preview={preview}/>}
   <p className={styles.profileAbout}>{preview.description}</p>
   <div className={styles.profileFacts}>
    {preview.studio ? <>
      <div><h3>{c.work}</h3><p>{preview.approach}</p></div>
      <p>{preview.suitable}</p><blockquote>{preview.quote}</blockquote>
    </> : <>
      <div><h3>{c.archetype}</h3><p>{preview.archetype}</p></div>
      <div><h3>{c.style}</h3><p>{preview.style}</p></div>
      <div><h3>{c.work}</h3><p>{preview.workStyle}</p></div>
    </>}
   </div>
   <div className={styles.opening}>
    <span>{preview.studio ? ({ru:'Приветствие',en:'Greeting',es:'Saludo'})[locale] : c.listen}</span>
    {preview.audio&&!audioFailed?<audio controls preload="none" src={preview.audio} onError={()=>setAudioFailed(true)} aria-label={c.listen} style={{width:'100%',maxWidth:'100%',marginTop:8}}/>:<p>{audioFailed?c.unavailable:c.textOnly}</p>}
    <p>{preview.greeting}</p>
   </div>
   {!preview.studio && <OwnerAuditionLink key={locale+':'+preview.id} locale={locale} personaId={preview.id}/>}
   <p className={styles.sessionNote}>{c.status}</p>
  </section>}
 </article>
}
