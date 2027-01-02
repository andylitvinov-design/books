'use client'
import {useRef,useState} from 'react'
import {rehearseRegisteredScenario} from './release-actions'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'

export default function DirectorRehearsal({entry}){
 const [locale,setLocale]=useState('ru'),[personaId,setCoach]=useState('mira')
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('')
 const [discovery,setDiscovery]=useState(null)
 const pending=useRef(false)
 async function run(){
  if(pending.current)return
  pending.current=true
  setBusy(true);setMessage('');setDiscovery(null)
  const {slug,releaseId,revision,activeRevision,sessionId,templateVersion}=entry
  const selection={slug,releaseId,revision,activeRevision,sessionId,templateVersion,locale,personaId}
  try{
   const receipt=await rehearseRegisteredScenario(selection)
   if(!receipt?.proof||!receipt.runId||receipt.admitted!==false)throw Error()
   const result=await rehearseRegisteredScenario(selection,receipt)
   if(result?.admitted!==false||result.runId!==receipt.runId||!result.question||
     !Object.entries({releaseId,activeRevision,sessionId,templateVersion,locale,personaId}).every(([k,v])=>result[k]===v))throw Error()
   if(result.discovery?.title!==entry.title[locale]||!result.discovery.category||!result.discovery.duration)throw Error()
   setDiscovery(result.discovery)
   setMessage('Первый вопрос после тестового вступления — '+result.question)
  }catch{setMessage('Запуск не подтверждён. Проверьте права владельца, версию сценария и доступность коуча на выбранном языке.')}
  finally{pending.current=false;setBusy(false)}
 }
 return <fieldset disabled={busy}>
  <legend>Проверка диалога владельцем</legend>
  <p>Используются вымышленные ответы. Микрофон и голос отключены, прогресс не сохраняется.</p>
  <label>Коуч <select value={personaId} onChange={e=>{setCoach(e.target.value);setMessage('');setDiscovery(null)}}>
   {PUBLIC_COACH_PERSONA_IDS.map(id=><option key={id} value={id}>{id}</option>)}
  </select></label>{' '}
  <label>Язык диалога <select value={locale} onChange={e=>{setLocale(e.target.value);setMessage('');setDiscovery(null)}}>
   <option value="ru">Русский</option><option value="en">English</option>
  </select></label>{' '}
  <button type="button" onClick={run}>Проверить запуск диалога</button>
  {discovery&&<p>Предпросмотр меню — {discovery.title} · {discovery.duration}<br/>
   Раздел Smart Start — {discovery.category}. Видно только владельцу.</p>}
  <p role="status">{busy?'Проверяем версию и первый вопрос…':message}</p>
 </fieldset>
}
