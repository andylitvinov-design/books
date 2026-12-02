'use client'
import {useEffect,useRef,useState} from 'react'
import MyCoachGeminiLive from './my-coach-gemini-live'
import MyCoachMotionMedia from './my-coach-motion-media'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import styles from './my-coach-greeting-gate.module.css'
import dialogue from './my-coach-live-dialogue.module.css'
const paths=Object.freeze({'anti-stress':'/api/app/my-coach/live-relay?mode=anti-stress-native',clarity:'/api/app/my-coach/live-relay?mode=clarity-native',acquaintance:'/api/app/my-coach/live-relay?mode=acquaintance-native'})
const words={
 en:{title:'Anti-Stress · native Gemini Live Free',notice:'18+ · Free Gemini may use audio to improve its models. Use only nonpersonal, nonconfidential speech.',agree:'I am 18+ and will use only nonpersonal speech.',start:'Start live microphone',stop:'End',connecting:'Connecting…',listening:'Listening',speaking:'Speaking',ended:'Ended',error:'Live unavailable',topics:['Mini relaxation','Grounding','Calm','Resources']},
 ru:{title:'Антистресс · Gemini Live Free Audio-to-Audio',notice:'18+ · Gemini Free может использовать аудио для улучшения моделей. Только неперсональная, неконфиденциальная речь.',agree:'Мне 18+; буду говорить только неперсональные фразы.',start:'Начать живой разговор',stop:'Завершить',connecting:'Подключение…',listening:'Слушаю',speaking:'Коуч говорит',ended:'Завершено',error:'Живой голос недоступен',topics:['Мини-расслабление','Опора','Спокойствие','Ресурсы']}
}
const topics=Object.freeze({'anti-stress':['anti_stress_mini','anti_stress_ground','anti_stress_calm','anti_stress_resource'],clarity:['clarity_day_1','clarity_day_2','clarity_day_3'],acquaintance:['acquaintance_public']})
const clarityWords=Object.freeze({
 en:{...words.en,title:'Goal Clarity · native Gemini Live Free',notice:'18+ · Free Gemini may use audio to improve its models. Use fictional goals only.',topics:['Discover yourself (fictional)','Find direction and support (fictional)','Define a goal (fictional)']},
 ru:{...words.ru,title:'Ясность цели · Gemini Live Free Audio-to-Audio',notice:'18+ · Gemini Free может использовать аудио для улучшения моделей. Только вымышленные цели.',topics:['Познать себя (пример)','Понять себя и найти опору (пример)','Определить цель (пример)']}
})
const acquaintanceWords=Object.freeze({
 en:{...words.en,title:'Meet your coach · Gemini Live Free',notice:'18+ · Free Gemini may use audio to improve its models. General coaching topics only.',topics:['General introduction to the coach']},
 ru:{...words.ru,title:'Знакомство · Gemini Live Free',notice:'18+ · Gemini Free может использовать аудио для улучшения моделей. Только общие темы коучинга.',topics:['Общее знакомство с коучем']}
})
const unavailableCopy={
 en:{feature_disabled:'The existing Free Gemini voice configuration is unavailable.',allowance_unavailable:'The shared Free Live allowance is unavailable.',connection_check_failed:'Could not check the voice connection.'},
 ru:{feature_disabled:'Недоступна существующая конфигурация бесплатного голоса Gemini.',allowance_unavailable:'Общий бесплатный лимит Gemini Live недоступен.',connection_check_failed:'Не удалось проверить голосовое соединение.'}
}

export default function AntiStressNativeRehearsal({accountId,personaId,locale,program='anti-stress',initialTopic=null}){
 const t=(program==='clarity'?clarityWords:program==='acquaintance'?acquaintanceWords:words)[locale]
 const ids=topics[program],path=paths[program]
 const speech=useRef(null),feed=useRef(null)
 const [attempt,setAttempt]=useState(0),[capability,setCapability]=useState(null)
 const [agree,setAgree]=useState(false),[topic,setTopic]=useState(ids?.includes(initialTopic)?initialTopic:ids?.[0])
 const [phase,setPhase]=useState('idle'),[turns,setTurns]=useState([]),[input,setInput]=useState(''),[output,setOutput]=useState('')
 const voice=lockedCoachSessionVoice(personaId,locale)
 const available=capability?.available===true&&capability.model==='gemini-3.1-flash-live-preview'&&Boolean(voice)
 const active=phase!=='idle'&&phase!=='paused',running=phase!=='idle'
 const ru=locale==='ru'
 useEffect(()=>{
  setCapability(null);setAgree(false);setPhase('idle');setTurns([]);setInput('');setOutput('')
  if(!accountId||!t||!path||!ids?.length)return
  const abort=new AbortController()
  fetch(path,{credentials:'same-origin',cache:'no-store',signal:abort.signal})
   .then(r=>r.ok?r.json():{available:false,reason:'connection_check_failed'})
   .then(v=>{if(!abort.signal.aborted&&v?.reason!=='owner_required')setCapability(v)})
   .catch(()=>{if(!abort.signal.aborted)setCapability({available:false,reason:'connection_check_failed'})})
  return ()=>{abort.abort();speech.current?.stop?.()}
 },[accountId,personaId,locale,program,t,path,ids,attempt])
 useEffect(()=>{if(feed.current)feed.current.scrollTop=feed.current.scrollHeight},[turns,input,output])
 if(!capability||!t||!ids)return null
 const reason=unavailableCopy[locale]?.[capability.reason]
 if(!available)return reason?<section className={styles.nativeRehearsal} data-coach-native-rehearsal={program}><strong>{t.title}</strong><p role="status">{reason}</p><button type="button" onClick={()=>setAttempt(n=>n+1)}>{ru?'Проверить голос снова':'Check voice again'}</button></section>:null
 const add=(role,value)=>{if(typeof value==='string'&&value.trim())setTurns(rows=>[...rows.slice(-79),{role,value:value.slice(0,2000)}])}
 return <section className={styles.nativeRehearsal} data-coach-native-rehearsal={program} data-coach-owner-direct-practice>
  <div className={styles.nativePortrait}><MyCoachMotionMedia personaId={personaId} context="session" phase={phase==='loading'?'thinking':phase}/></div>
  <strong>{t.title}</strong>
  {program!=='acquaintance'&&<select value={topic} disabled={running} onChange={e=>{setTopic(e.target.value);setTurns([]);setInput('');setOutput('')}} aria-label={t.title}>
   {ids.map((id,i)=><option key={id} value={id}>{t.topics[i]}</option>)}
  </select>}
  {!running&&<><p>{t.notice}</p><label><input type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)}/>{t.agree}</label>
   <details><summary>{ru?'Условия бесплатного голоса':'Free voice details'}</summary><p>{ru?'Не сообщайте имя, сведения о здоровье, реальные личные обстоятельства или данные клиентов. Это неклиническая практика. Тариф подтверждён владельцем, но биллинг автоматически не проверяется. Зарезервированное время учитывается целиком; личный профиль, проверенное время курса и протокол не создаются.':'Do not share names, health information, personal circumstances or client data. Nonclinical practice only. The owner confirms Free Tier; billing is not checked automatically. The full time reservation counts against the daily allowance. No personal profile, verified course time or protocol is created.'}</p></details></>}
  <div className={styles.nativeControls}>
   <MyCoachGeminiLive ref={speech} locale={locale} personaId={personaId} courseSessionId={topic} voiceName={voice}
    enabled={agree&&available} canStart={agree&&available} ownerPractice={{program,accountId}}
    onVoiceStateChange={v=>setPhase(v.phase)}
    onSessionStart={()=>{setTurns([]);setInput('');setOutput('')}}
    onInputInterim={setInput} onOutputInterim={setOutput}
    onInputFinal={value=>{add('user',value);setInput('')}}
    onOutputFinal={value=>{add('assistant',value);setOutput('')}}
    onUnconfirmedInput={value=>setInput(value)}/>
   {running&&<button type="button" onClick={()=>speech.current?.stop?.()}>{t.stop}</button>}
  </div>
  <section className={dialogue.liveTranscript} aria-label={ru?'Диалог':'Conversation'} data-coach-live-transcript>
   <div className={dialogue.transcriptHeading}><strong>{ru?'Диалог':'Conversation'}</strong></div>
   <div className={styles.nativeTranscript} ref={feed} role="log" aria-live="polite">
    {!turns.length&&!input&&!output&&<p>{ru?'Здесь появится расшифровка голосового разговора.':'Your live voice transcript appears here.'}</p>}
    {turns.map((row,i)=><div key={i} className={row.role==='user'?dialogue.transcriptUser:dialogue.transcriptCoach}><strong>{row.role==='user'?(ru?'Вы':'You'):(ru?'Коуч':'Coach')}</strong><p>{row.value}</p></div>)}
    {input&&<div className={dialogue.transcriptInterim}><strong>{ru?'Вы':'You'}</strong><p>{input}</p></div>}
    {output&&<div className={dialogue.transcriptCoach}><strong>{ru?'Коуч':'Coach'}</strong><p>{output}</p></div>}
   </div>
  </section>
 </section>
}
