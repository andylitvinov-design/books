'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {goalStatusOptions} from '@/lib/app/daybook-goal-client.mjs'
import {createGoalEditorSession} from '@/lib/app/daybook-goal-editor-session.mjs'
import {PERSONAL_GOAL_AREAS,PERSONAL_GOAL_AXES} from '@/lib/app/daybook-personal-goal-contract.mjs'
import {GOAL_MAP_FIELDS,GOAL_MAP_LABELS,GOAL_MAP_WRITES_ENABLED,editGoalMapEntry} from '@/lib/app/daybook-goal-map.mjs'
import {COACH_PROFILE_AXES} from '@/lib/coaching/coach-profile-intake.mjs'
import css from './daybook-goal-editor.module.css'
import DaybookVectorSummary from './daybook-vector-summary'
const OBSTACLES={en:'What might get in the way',ru:'Что может помешать',es:'Qué podría dificultarlo'}
const MAP_COPY={
 en:{title:'Goal map',intro:'Optional personal reflections. A hypothesis is not a fact or a diagnosis. Only mark your own statement as confirmed.',hypothesis:'Working hypothesis',confirmed:'I confirm this as my own reflection',state:'Evidence status'},
 ru:{title:'Карта цели',intro:'Необязательные личные наблюдения. Гипотеза — не факт и не диагноз. Подтверждайте только собственное наблюдение.',hypothesis:'Рабочая гипотеза',confirmed:'Подтверждаю как своё наблюдение',state:'Статус наблюдения'},
 es:{title:'Mapa de la meta',intro:'Reflexiones personales opcionales. Una hipótesis no es un hecho ni un diagnóstico. Confirma solo tu propia reflexión.',hypothesis:'Hipótesis de trabajo',confirmed:'Confirmo que es mi propia reflexión',state:'Estado de la reflexión'},
}
const KEYS=['heading','title','why','outcome','area','axes','deadline','step','fallback','status','confirm','milestone','done','add','remove','save','saving','saved','failed','invalid','legacy']
const COPY={
 en:['My personal goal','My goal','Why this matters to me','Desired result','Life area','Meaning axes (optional)','Deadline (optional)','My 15-minute step','My gentler alternative','Stage','I confirm these details and the selected stage.','Milestone','Completed','Add milestone','Remove milestone','Save goal','Saving…','Saved and verified','Save not confirmed. Your draft remains here. Retry before editing.','Check the fields. Your draft remains here.','Additional details were not previously recorded. Blank fields are not AI recommendations.'],
 ru:['Моя личная цель','Моя цель','Почему это важно для меня','Желаемый результат','Жизненная область','Смысловые оси (необязательно)','Срок (необязательно)','Мой шаг на 15 минут','Мой мягкий альтернативный шаг','Этап','Я подтверждаю эти данные и выбранный этап.','Промежуточный результат','Завершён','Добавить промежуточный результат','Удалить промежуточный результат','Сохранить цель','Сохранение…','Сохранено и проверено','Сохранение не подтверждено. Черновик остаётся здесь. Повторите перед изменением.','Проверьте поля. Черновик остаётся здесь.','Дополнительные данные раньше не записывались. Пустые поля — не рекомендации ИИ.'],
 es:['Mi objetivo personal','Mi objetivo','Por qué es importante para mí','Resultado deseado','Área de vida','Ejes de significado (opcional)','Fecha límite (opcional)','Mi paso de 15 minutos','Mi alternativa más suave','Etapa','Confirmo estos detalles y la etapa seleccionada.','Hito','Completado','Añadir hito','Eliminar hito','Guardar objetivo','Guardando…','Guardado y verificado','Guardado sin confirmar. El borrador sigue aquí. Reintenta antes de editar.','Revisa los campos. El borrador sigue aquí.','Los detalles adicionales no se habían registrado. Los campos vacíos no son recomendaciones de IA.'],
}
const STAGES=['proposed','accepted','active','deferred','declined','completed','paused','cancelled']
const STAGE_LABELS={en:['Proposed','Accepted','Active','Deferred','Declined','Completed','Paused','Cancelled'],ru:['Предложена','Принята','Активна','Отложена','Отклонена','Завершена','На паузе','Отменена'],es:['Propuesto','Aceptado','Activo','Aplazado','Rechazado','Completado','En pausa','Cancelado']}
const AREA_LABELS={en:['Body & health','Emotional wellbeing','Relationships','Career & business','Finance','Personal growth','Lifestyle','Meaning & purpose'],ru:['Тело и здоровье','Эмоциональное благополучие','Отношения','Карьера и бизнес','Финансы','Личностный рост','Образ жизни','Смысл и предназначение'],es:['Cuerpo y salud','Bienestar emocional','Relaciones','Carrera y negocio','Finanzas','Crecimiento personal','Estilo de vida','Sentido y propósito']}
export default function DaybookGoalEditor({accountId,locale='en',initialGoal=null,editorSession=null,onSaved,onSessionLost}){
 const lang=COPY[locale]?locale:'en',c=Object.fromEntries(KEYS.map((key,i)=>[key,COPY[lang][i]]));c.obstacles=OBSTACLES[lang]
 const [state,setState]=useState(null)
 const active=useRef(null),notified=useRef(null),callbacks=useRef({onSaved,onSessionLost})
 useEffect(()=>{callbacks.current={onSaved,onSessionLost}},[onSaved,onSessionLost])
 useEffect(()=>{
  if(!accountId){setState(null);active.current=null;return}
  let session
  try{session=editorSession||createGoalEditorSession(appFetch,accountId,initialGoal)}catch{setState(null);return}
  active.current=session
  const update=()=>setState(session.snapshot())
  update();const unsubscribe=session.subscribe(update)
  return ()=>{unsubscribe();if(!editorSession)session.dispose()}
 },[accountId,initialGoal,editorSession])
 useEffect(()=>{
  if(state?.owner!==accountId)return
  if(state.status==='signed-out')callbacks.current.onSessionLost?.()
  if(state.status==='saved'&&state.result&&notified.current!==state.result){notified.current=state.result;callbacks.current.onSaved?.(state.result,accountId)}
 },[state,accountId])
 if(!accountId)return null
 if(!state||state.owner!==accountId||!state.draft)return <p role="status"/>
 const {draft,status,busy}=state,locked=busy||status==='failed'
 const change=(key,value)=>active.current?.change(key,value)
 async function save(event){
  event.preventDefault();await active.current?.save()
 }
 return <form className={css.editor} onSubmit={save}><h2>{c.heading}</h2>{state.legacy&&<p>{c.legacy}</p>}
  {draft.vectorSelection&&<DaybookVectorSummary value={draft.vectorSelection} locale={lang}/>}
  {[['title','title',1000],['why','why',4000],['obstacles','obstacles',4000],['desiredOutcome','outcome',4000],['firstStep','step',2000],['fallbackStep','fallback',2000]].map(([key,label,max])=><label key={key}>{c[label]}<textarea rows={key==='title'?2:3} required={key==='title'} maxLength={max} value={draft[key]} disabled={locked} onChange={e=>change(key,e.target.value)}/></label>)}
  {(GOAL_MAP_WRITES_ENABLED||draft.goalMap)&&<details className={css.goalMap}><summary>{MAP_COPY[lang].title} · {Object.keys(draft.goalMap?.entries||{}).length}/6</summary>
   <p>{MAP_COPY[lang].intro}</p>
   {GOAL_MAP_FIELDS.map(field=>{
    const row=draft.goalMap?.entries?.[field]
    return <fieldset key={field} disabled={locked||!GOAL_MAP_WRITES_ENABLED}><legend>{GOAL_MAP_LABELS[field][lang]}</legend>
     <label>{GOAL_MAP_LABELS[field][lang]}<textarea rows={2} maxLength={2000} value={row?.text||''} onChange={e=>change('goalMap',editGoalMapEntry(draft.goalMap,field,{text:e.target.value}))}/></label>
     {row&&<label>{MAP_COPY[lang].state}<select value={row.kind} onChange={e=>change('goalMap',editGoalMapEntry(draft.goalMap,field,{kind:e.target.value}))}><option value="working-hypothesis">{MAP_COPY[lang].hypothesis}</option><option value="client-confirmed">{MAP_COPY[lang].confirmed}</option></select></label>}
    </fieldset>
   })}
  </details>}
  <label>{c.area}<select value={draft.areaKey} disabled={locked} onChange={e=>change('areaKey',e.target.value)}>{PERSONAL_GOAL_AREAS.map((key,i)=><option key={key} value={key}>{AREA_LABELS[lang][i]}</option>)}</select></label>
  <fieldset disabled={locked}><legend>{c.axes}</legend>{PERSONAL_GOAL_AXES.map(axis=><label key={axis}><input type="checkbox" checked={draft.axes.includes(axis)} onChange={e=>change('axes',e.target.checked?[...draft.axes,axis]:draft.axes.filter(key=>key!==axis))}/>{COACH_PROFILE_AXES.find(item=>item.id===axis)?.name[lang]||axis}</label>)}</fieldset>
  <label>{c.deadline}<input type="date" value={draft.targetDate||''} disabled={locked} onChange={e=>change('targetDate',e.target.value||null)}/></label>
  {draft.milestones.map((milestone,i)=><fieldset key={milestone.id} disabled={locked}><legend>{c.milestone} {i+1}</legend><input aria-label={c.milestone+' '+(i+1)} maxLength={500} value={milestone.title} onChange={e=>change('milestones',draft.milestones.map(item=>item.id===milestone.id?{...item,title:e.target.value}:item))}/><label><input type="checkbox" checked={milestone.completed} onChange={e=>change('milestones',draft.milestones.map(item=>item.id===milestone.id?{...item,completed:e.target.checked}:item))}/>{c.done}</label><button type="button" onClick={()=>change('milestones',draft.milestones.filter(item=>item.id!==milestone.id))}>{c.remove}</button></fieldset>)}
  <button type="button" disabled={locked||draft.milestones.length>=12} onClick={()=>change('milestones',[...draft.milestones,{id:crypto.randomUUID(),title:'',completed:false}])}>{c.add}</button>
  <label>{c.status}<select value={draft.status} disabled={locked} onChange={e=>change('status',e.target.value)}>{goalStatusOptions(state.previous).map(key=><option key={key} value={key}>{STAGE_LABELS[lang][STAGES.indexOf(key)]}</option>)}</select></label>
  <label><input type="checkbox" checked={draft.confirmed} disabled={locked} onChange={e=>change('confirmed',e.target.checked)}/>{c.confirm}</label>
  <button type="submit" disabled={busy||!draft.title.trim()||draft.status!=='proposed'&&!draft.confirmed}>{c.save}</button><p role="status">{c[status]||''}</p>
 </form>
}
