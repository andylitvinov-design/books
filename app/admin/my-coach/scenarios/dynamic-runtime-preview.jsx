'use client'
import {useRef,useState} from 'react'
import {previewRegisteredStudioScenario} from './release-actions'
export default function DynamicRuntimePreview({entry}){
 const [locale,setLocale]=useState('ru'),[preview,setPreview]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
 const request=useRef(0)
 const tarotLabel={ru:'Выбор карт Таро',en:'Tarot card selection',es:'Selección de cartas del tarot'}[locale]
 function choose(event){request.current++;setLocale(event.target.value);setPreview(null);setBusy(false);setMessage('')}
 async function load(){
  const turn=++request.current
  const {slug,releaseId,activeRevision,sessionId,templateVersion}=entry
  const expected={slug,releaseId,activeRevision,sessionId,templateVersion,locale}
  setBusy(true);setPreview(null);setMessage('')
  try{
   const result=await previewRegisteredStudioScenario(expected)
   if(turn!==request.current)return
   if(result?.error||result?.admitted!==false||!Object.entries(expected).every(([key,value])=>result[key]===value)||!Array.isArray(result.stages)){
    setMessage(result?.error??'Активная версия изменилась. Обновите страницу.');return
   }
   setPreview(result)
  }catch{if(turn===request.current)setMessage('Не удалось подтвердить текущую версию.')}
  finally{if(turn===request.current)setBusy(false)}
 }
 return <section aria-label="Предпросмотр зарегистрированного сценария">
  <label>Язык <select value={locale} onChange={choose}>
   <option value="ru">Русский</option><option value="en">English</option><option value="es">Español</option>
  </select></label>{' '}<button type="button" onClick={load} disabled={busy}>Проверить сценарий</button>
  <p role="status">{busy?'Проверяем точную версию…':message}</p>
  {preview&&<><p>Проверенная регистрация: {Math.round(preview.durationSeconds/60)} мин. Только просмотр, голос не запускается.</p>
   {preview.stages.map(stage=><div key={stage.id}><h4>{stage.label}</h4><ol>{stage.questions.map(field=><li key={field.id}>{field.interaction==='tarot-selection-v1'?tarotLabel+' — '+field.question:field.question}</li>)}</ol></div>)}
  </>}
 </section>
}
