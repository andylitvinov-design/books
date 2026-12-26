'use client'

import {useEffect,useRef,useState} from 'react'
import {beginPrivateCoachRecallSpeech,coachRecoveryCommand,createLocalCoachRecognition,localCoachRecognitionAvailable,privateCoachRecoveryText} from '@/lib/coaching/coach-private-greeting.mjs'

const labels={
  en:{
    listen:'Listen with the device voice',stop:'Stop recap',unavailable:'A local voice is unavailable. You can read the recap above.',
    command:'Use a command',entry:'Recovery command',submit:'Confirm command',mic:'Say command on this device',
    listening:'Listening for your choice',stopMic:'Stop listening',
    invalid:'Use one of the choices shown above.',micError:'Voice input is unavailable. Type a command or use the buttons.',
  },
  ru:{
    listen:'Прослушать голосом устройства',stop:'Остановить озвучивание',unavailable:'Локальный голос недоступен. Резюме можно прочитать выше.',
    command:'Ввести команду',entry:'Команда восстановления',submit:'Подтвердить команду',mic:'Произнести команду на устройстве',
    listening:'Слушаю ваш выбор',stopMic:'Остановить запись',
    invalid:'Укажите один из вариантов выше.',micError:'Голосовой ввод недоступен. Введите команду или выберите кнопку.',
  },
  es:{
    listen:'Escuchar con la voz del dispositivo',stop:'Detener el resumen',unavailable:'No hay una voz local disponible. Puedes leer el resumen arriba.',
    command:'Usar un comando',entry:'Comando de recuperación',submit:'Confirmar comando',mic:'Decir el comando en el dispositivo',
    listening:'Escuchando tu elección',stopMic:'Dejar de escuchar',
    invalid:'Usa una de las opciones que aparecen arriba.',micError:'La entrada por voz no está disponible. Escribe un comando o usa los botones.',
  },
}

/**
 * @template {string} Mode
 * @param {{locale: string, choices: {id: Mode, label: string, className?: string}[],
 *   onChoose: (mode: Mode) => void, facts?: string[], pendingQuestion?: string|null,
 *   salutation?: string, previousCoachName?: string, previousMeetingAt?: string|null,
 *   secondsSincePreviousMeeting?: number|null, nextEncounter?: boolean, elapsedSeconds?: number|null, remainingSeconds?: number|null, disabled?: boolean, muted?: boolean, compact?: boolean}} props
 */
export default function CoachRecoveryActions({locale,choices,onChoose,facts,pendingQuestion,salutation,previousCoachName,previousMeetingAt,
  secondsSincePreviousMeeting,nextEncounter=false,elapsedSeconds,remainingSeconds,disabled=false,muted=false,compact=false}){
  const copy=labels[locale]||labels.en
  const modes=choices.map(({id})=>id)
  const canRead=modes.includes('continue')
  const canRestart=modes.includes('restart')
  const canCommand=canRead||canRestart
  const {context,time,confirmed,review,decision,speech}=privateCoachRecoveryText({locale,salutation,previousCoachName,previousMeetingAt,
    secondsSincePreviousMeeting,nextEncounter,elapsedSeconds,remainingSeconds,facts,pendingQuestion,canRestart})
  const active=useRef(null)
  const [status,setStatus]=useState('idle')
  const [command,setCommand]=useState('')
  const [commandStatus,setCommandStatus]=useState('')
  const [localRecognition,setLocalRecognition]=useState(null)

  function cancel(){
    const playback=active.current
    active.current=null
    playback?.cancel()
  }
  useEffect(()=>{
    setStatus('idle')
    setCommandStatus('')
    const hide=()=>{if(document.visibilityState==='hidden'){cancel();setStatus('idle');setCommandStatus('')}}
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      cancel()
    }
  },[speech,disabled,muted,canRead,canRestart])

  useEffect(()=>{
    let current=true
    setLocalRecognition(null)
    if(canCommand&&window.isSecureContext){
      const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
      void localCoachRecognitionAvailable(Recognition,locale).then(available=>{
        if(current&&available)setLocalRecognition({locale,Recognition})
      })
    }
    return ()=>{current=false}
  },[locale,canCommand])

  function stop(){
    cancel()
    setStatus('idle')
    setCommandStatus('')
  }
  function choose(mode){
    if(disabled||!modes.includes(mode))return
    stop()
    setCommand('')
    onChoose(mode)
  }
  function submit(event){
    event.preventDefault()
    if(disabled)return
    const mode=coachRecoveryCommand(command,locale,modes)
    if(mode)choose(mode)
    else setCommandStatus('invalid')
  }

  function listen(){
    if(disabled||document.visibilityState==='hidden')return
    stop()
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

  const canUseMic=localRecognition?.locale===locale
  function recognize(){
    if(disabled||!canUseMic||document.visibilityState==='hidden')return
    stop()
    const recognizer=createLocalCoachRecognition(localRecognition.Recognition,locale)
    if(!recognizer){setCommandStatus('micError');return}
    let mode=null,timer
    const capture={cancel(){
      clearTimeout(timer)
      recognizer.onresult=recognizer.onerror=recognizer.onend=null
      try{recognizer.abort()}catch{}
    }}
    const finish=(result,accepted=null)=>{
      if(active.current!==capture)return
      if(accepted){choose(accepted);return}
      stop()
      setCommandStatus(result)
    }
    recognizer.onresult=event=>{
      const result=event.results?.[0]
      const alternative=result?.[0]
      mode=event.results?.length===1&&result?.isFinal&&result.length===1&&alternative?.confidence>=0.65?
        coachRecoveryCommand(alternative.transcript,locale,modes):null
    }
    recognizer.onerror=()=>finish('micError')
    recognizer.onend=()=>finish('invalid',mode)
    active.current=capture
    setStatus('listening')
    timer=setTimeout(()=>finish('micError'),8000)
    try{recognizer.start()}catch{finish('micError')}
  }

  const recap=<>
    {context&&<p>{context}</p>}
    {confirmed.map((fact,index)=><p key={index}>{fact}</p>)}
    {pendingQuestion&&<p>{pendingQuestion}</p>}
    {time&&<p>{time}</p>}
    {canRead&&<>
      {review&&<p>{review}</p>}
      <p>{decision}</p>
      <button type="button" disabled={disabled||muted} onClick={status==='playing'?stop:listen}>
        {status==='playing'?copy.stop:copy.listen}
      </button>
      {status==='unavailable'&&<p role="status">{copy.unavailable}</p>}
    </>}
  </>
  const voiceChoice=canUseMic&&<button type="button" disabled={disabled} onClick={status==='listening'?stop:recognize}>
    {status==='listening'?copy.stopMic:copy.mic}
  </button>
  const choiceButtons=choices.map(({id,label,className})=><button key={id} type="button" className={className} disabled={disabled}
    onClick={()=>choose(id)}>{label}</button>)
  return <>
    {compact?<p>{decision||({ru:'Продолжим прежний разговор или начнём заново?',en:'Continue the conversation or start again?',es:'¿Continuamos la conversación o empezamos de nuevo?'})[locale]||''}</p>:recap}
    {compact?<div data-coach-first-screen-suggestions data-coach-recovery-hints>
      {choiceButtons}{voiceChoice}
    </div>:choiceButtons}
    {compact&&(status==='listening'||commandStatus)&&<p role="status">{status==='listening'?copy.listening:copy[commandStatus]}</p>}
    {compact&&<details onToggle={event=>{if(!event.currentTarget.open&&status==='playing')stop()}}>
      <summary>{({ru:'Контекст прошлой сессии',en:'Previous session context',es:'Contexto de la sesión anterior'})[locale]||'Previous session context'}</summary>{recap}
    </details>}
    {canCommand&&<details onToggle={event=>{
      if(!compact&&!event.currentTarget.open&&status==='listening')stop()
    }}>
      <summary>{copy.command}</summary>
      <form onSubmit={submit}>
        <label>{copy.entry}<input type="text" value={command} maxLength={80} disabled={disabled||status==='listening'}
          autoComplete="off" onChange={event=>{setCommand(event.target.value);setCommandStatus('')}}/></label>
        <button type="submit" disabled={disabled||!command.trim()||status==='listening'}>{copy.submit}</button>
        {!compact&&voiceChoice}
      </form>
      {!compact&&status==='listening'&&<p role="status">{copy.listening}</p>}
      {!compact&&commandStatus&&<p role="status">{copy[commandStatus]}</p>}
    </details>}
  </>
}
