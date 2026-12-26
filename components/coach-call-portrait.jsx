'use client'
import {useRef,useState} from 'react'
import {dionCallVideoOptions,dionCallVideoChoice} from '@/lib/coaching/dion-call-video-variants.mjs'
import {coachTranscriptSwipe} from '@/lib/coaching/coach-transcript-gesture.mjs'
import {ArrowLeft,Minimize2,Maximize2,MessageCircle,UserRound,EyeOff,Video,PhoneOff} from 'lucide-react'
import styles from './my-coach-greeting-gate.module.css'

// Both registered courses and short selectors mount the same entry panel.
// The native markers also suppress the presentation header and duplicate Chat.
export function CoachCallPanel({children,...props}){
 return <div data-coach-native-entry-panel {...props}>
  <section className={styles.nativeRehearsal} data-coach-call-dock-restored data-native-immersive-call>
   {children}
  </section>
 </div>
}

// Shared two-thumbnail visual-only control, also used by the legacy live call.
export function DionCallVideoSelector({locale,options,selected,onSelect,className=''}){
 const dionCopy=({ru:{group:'Вид видео Диона',seated:'Дион сидит',standing:'Дион у дерева'},en:{group:'Dion video style',seated:'Dion seated',standing:'Dion by the tree'},es:{group:'Estilo de vídeo de Dion',seated:'Dion sentado',standing:'Dion junto al árbol'}})[locale]||{group:'Dion video style',seated:'Dion seated',standing:'Dion by the tree'}
 if(!selected||options.length!==2)return null
 return <div className={[styles.nativeDionVisualOptions,className].filter(Boolean).join(' ')} role="group" aria-label={dionCopy.group} data-dion-video-options>
  {options.map(option=><button key={option.style} type="button" data-dion-video-style={option.style} aria-label={dionCopy[option.style]} aria-pressed={selected.style===option.style} onClick={()=>onSelect(option.style)}><img src={option.poster} alt="" draggable={false}/></button>)}
 </div>
}

// Shared visual frame. The caller retains the single player, clock and protocol.
export default function CoachCallPortrait({
 locale,personaId,name,sessionName,seconds,unit,programLabel,expanded,setExpanded,portraitVisible,setPortraitVisible,
 media,picker,timer,microphone,status,wideStatus,waveRef,onBack,openNativeChat,onTranscriptSwipe=openNativeChat,
 showLiveVideo=false,hideVideo,hangupDisabled,hangupLabel,onHangup,pending=false,swipeTranscript=false,chatOpen=false,children
}){
 const backLabel=({ru:'К выбору сессий',en:'Back to session selection',es:'Volver a las sesiones'})[locale]
 const portraitLabels=({ru:['Портрет','Показать портрет коуча','Скрыть портрет коуча'],en:['Portrait','Show coach portrait','Hide coach portrait'],es:['Retrato','Mostrar retrato del coach','Ocultar retrato del coach']})[locale]
 const dockCopy=({ru:{chat:'Чат',video:'Видео',open:'Открыть чат текущей сессии'},en:{chat:'Chat',video:'Video',open:'Open current session chat'},es:{chat:'Chat',video:'Vídeo',open:'Abrir el chat de la sesión actual'}})[locale]||{chat:'Chat',video:'Video',open:'Open current session chat'}
 const [dionVideoStyle,setDionVideoStyle]=useState('seated')
 const dionOptions=dionCallVideoOptions(personaId)
 const selectedDion=dionCallVideoChoice(dionOptions,dionVideoStyle)

 const touch=useRef(null)
 const swipeEnabled=swipeTranscript&&!pending&&!chatOpen&&Boolean(onTranscriptSwipe)
 function startSwipe(event){
  const target=event.target
  if(!swipeEnabled||event.touches.length!==1||target?.closest?.('button,a,input,select,textarea,summary,dialog,[role="button"],[data-relax-first-screen-rating]')){
   touch.current=null;return
  }
  const t=event.touches[0]
  touch.current={id:t.identifier,x:t.clientX,y:t.clientY}
 }
 function endSwipe(event){
  const start=touch.current
  touch.current=null
  if(!start||!swipeEnabled||event.touches.length!==0||event.changedTouches.length!==1)return
  const t=event.changedTouches[0]
  if(coachTranscriptSwipe(start,{id:t.identifier,x:t.clientX,y:t.clientY}))onTranscriptSwipe()
 }
 const expandButton=<button type="button" className={styles.nativeHeroIcon} data-native-hero-expand aria-label={expanded?({ru:'Свернуть экран коуча',en:'Collapse coach view',es:'Contraer vista del coach'})[locale]:({ru:'Развернуть экран коуча',en:'Expand coach view',es:'Ampliar vista del coach'})[locale]} aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={21}/>:<Maximize2 size={21}/>}</button>
 return <div className={styles.nativePracticePortrait} inert={chatOpen||undefined} data-coach-swipe-transcript={swipeEnabled?'true':undefined}
  onTouchStart={swipeEnabled?startSwipe:undefined} onTouchEnd={swipeEnabled?endSwipe:undefined} onTouchCancel={()=>{touch.current=null}} data-coach-video-visible={portraitVisible?'true':'false'} data-native-hero-expanded={expanded?'true':'false'}>
   {typeof media==='function'?media(selectedDion?.style):media}
   <div className={styles.nativeHeroShade} aria-hidden="true"/>
   <div className={styles.nativeHeroTop}>
    {onBack&&<button type="button" data-native-hero-back className={styles.nativeHeroIcon} onClick={onBack} aria-label={backLabel}><ArrowLeft size={20} aria-hidden="true"/></button>}
    {picker}
    {portraitVisible&&!showLiveVideo&&selectedDion?<div className={styles.nativeHeroVisualControls}>
     {expandButton}
     <DionCallVideoSelector locale={locale} options={dionOptions} selected={selectedDion} onSelect={setDionVideoStyle}/>
    </div>:expandButton}
   </div>
   <div className={styles.nativeHeroCopy}><h1>{name}</h1></div>
   <div className={styles.nativeHeroProgram}>{programLabel??<>{sessionName} · {seconds/60} {unit}</>}</div>
   {timer}
   {children}
   <div className={styles.nativeCallDock} data-native-call-wide-status={wideStatus?'true':undefined} ref={waveRef} data-coach-call-dock>
   <button type="button" className={styles.nativeCallSide} aria-label={dockCopy.open} disabled={pending} onClick={openNativeChat} aria-expanded={swipeTranscript?chatOpen:undefined} data-coach-dock-chat><MessageCircle size={20} aria-hidden="true"/></button>
   <div className={styles.nativeWave} data-coach-live-wave aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} style={{'--wave-gain':.45+(i%4)*.18}}/>)}</div>
   {microphone}
   <div className={styles.nativeWave} data-coach-wave-side="right" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} style={{'--wave-gain':.45+(i%4)*.18}}/>)}</div>
   <button type="button" className={styles.nativeCallSide} aria-label={showLiveVideo?hideVideo:portraitLabels[portraitVisible?2:1]} aria-pressed={portraitVisible} onClick={()=>setPortraitVisible(v=>!v)} data-coach-dock-video>{showLiveVideo?<Video size={20}/>:portraitVisible?<UserRound size={20}/>:<EyeOff size={20}/>}</button>
   <button type="button" className={styles.nativeCallEnd} disabled={hangupDisabled} onClick={onHangup} aria-label={hangupLabel} data-coach-native-hangup><PhoneOff size={20}/></button>
   <span className={styles.nativeCallLabel} data-coach-dock-label="chat" aria-hidden="true">{dockCopy.chat}</span>
   <span className={styles.nativeCallLabel} data-coach-dock-label="video" aria-hidden="true">{showLiveVideo?dockCopy.video:portraitLabels[0]}</span>
   {status}
  </div>
 </div>
}
