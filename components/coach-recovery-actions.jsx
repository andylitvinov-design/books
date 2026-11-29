'use client'

import {useEffect,useRef,useState} from 'react'
import {beginPrivateCoachRecallSpeech,privateCoachRecoveryText} from '@/lib/coaching/coach-private-greeting.mjs'

const labels={
  en:{listen:'Listen to the recap',stop:'Stop recap',unavailable:'A local voice is unavailable. You can read the recap above.'},
  ru:{listen:'Прослушать резюме',stop:'Остановить озвучивание',unavailable:'Локальный голос недоступен. Резюме можно прочитать выше.'},
  es:{listen:'Escuchar el resumen',stop:'Detener el resumen',unavailable:'No hay una voz local disponible. Puedes leer el resumen arriba.'},
}

export default function CoachRecoveryActions({locale,choices,onChoose,facts,pendingQuestion,disabled=false,muted=false}){
  const copy=labels[locale]||labels.en
  const canRead=choices.some(({id})=>id==='continue')
  const canRestart=choices.some(({id})=>id==='restart')
  const {decision,speech}=privateCoachRecoveryText({locale,facts,pendingQuestion,canRestart})
  const active=useRef(null)
  const [status,setStatus]=useState('idle')

  function cancel(){
    const playback=active.current
    active.current=null
    playback?.cancel()
  }
  useEffect(()=>{
    setStatus('idle')
    const hide=()=>{if(document.visibilityState==='hidden'){cancel();setStatus('idle')}}
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      cancel()
    }
  },[speech,disabled,muted,canRead])

  function listen(){
    if(document.visibilityState==='hidden')return
    const playback=beginPrivateCoachRecallSpeech({text:speech,locale,muted,
      synthesis:window.speechSynthesis,Utterance:window.SpeechSynthesisUtterance})
    active.current=playback
    setStatus('playing')
    void playback.done.then(result=>{
      if(active.current!==playback)return
      active.current=null
      setStatus(result==='spoken'?'idle':'unavailable')
    })
  }

  return <>
    {canRead&&<>
      <p>{decision}</p>
      <button type="button" disabled={disabled||muted} onClick={status==='playing'?()=>{cancel();setStatus('idle')}:listen}>
        {status==='playing'?copy.stop:copy.listen}
      </button>
      {status==='unavailable'&&<p role="status">{copy.unavailable}</p>}
    </>}
    {choices.map(({id,label,className})=><button key={id} type="button" className={className} disabled={disabled}
      onClick={()=>{cancel();setStatus('idle');onChoose(id)}}>{label}</button>)}
  </>
}
