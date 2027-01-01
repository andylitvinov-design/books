'use client'
import {useEffect,useRef,useState} from 'react'
const FIELDS=['enabled','lesson','order','tier']
const types={assessment:'Тест',practice:'Практика',reflection:'Рефлексия',coaching:'Коучинговое задание'}
export default function DiscoveryCourseOwnerEditor({courses}){
 const [courseId,setCourseId]=useState(courses[0]?.id||''),[snapshot,setSnapshot]=useState(null),[draft,setDraft]=useState([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[confirmed,setConfirmed]=useState(false),[filter,setFilter]=useState('all')
 const epoch=useRef(0),writing=useRef(false)
 async function request(id,body){
  const response=await fetch('/api/admin/discovery-courses/'+encodeURIComponent(id),{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
  const data=await response.json()
  if(!response.ok||data.error)throw Error(data.error||'DISCOVERY_UNAVAILABLE')
  if(data.courseId!==id||!Array.isArray(data.revision?.placements))throw Error('DISCOVERY_REVISION_UNVERIFIED')
  return data
 }
 const accept=data=>{setSnapshot(data);setDraft(data.revision.placements.map(p=>({...p})));setConfirmed(false)}
 async function load(id){
  if(!id||writing.current)return
  const token=++epoch.current;setBusy(true);setMessage('');setSnapshot(null);setDraft([]);setConfirmed(false)
  try{const data=await request(id);if(token===epoch.current)accept(data)}
  catch(e){if(token===epoch.current)setMessage(e.message==='DISCOVERY_REVISION_SCHEMA_REQUIRED'?'Схема версий ещё не установлена. Публикация заблокирована.':'Редактор недоступен. Проверьте защищённый вход и состояние базы.')}
  finally{if(token===epoch.current)setBusy(false)}
 }
 useEffect(()=>{void load(courseId);return()=>{epoch.current++}},[courseId]) // eslint-disable-line react-hooks/exhaustive-deps
 const patch=(id,delta)=>{setConfirmed(false);setDraft(old=>old.map(p=>p.id===id?{...p,...delta}:p))}
 const original=new Map((snapshot?.revision.placements||[]).map(p=>[p.id,p])),methods=new Map((snapshot?.methods||[]).map(m=>[m.key,m]))
 const changes=draft.flatMap(p=>{const old=original.get(p.id),delta=Object.fromEntries(FIELDS.filter(k=>p[k]!==old?.[k]).map(k=>[k,p[k]]));return Object.keys(delta).length?[{id:p.id,...delta}]:[]})
 const positions=new Set(),duplicates=new Set()
 for(const p of draft){const position=p.lesson+':'+p.order;if(positions.has(position))duplicates.add(position);positions.add(position)}
 const invalid=duplicates.size>0||draft.some(p=>!Number.isInteger(p.order)||p.order<1||p.order>1000||!snapshot?.lessons.some(l=>l.number===p.lesson))||!draft.some(p=>p.enabled&&p.tier==='A')
 const count=draft.filter(p=>p.enabled).length
 async function publish(){
  if(!snapshot||!confirmed||!changes.length||invalid||writing.current)return
  const token=epoch.current,id=courseId;writing.current=true;setBusy(true);setMessage('')
  try{const data=await request(id,{release:snapshot.release,expectedRevision:snapshot.revision.number,changes,confirm:true});if(token===epoch.current){accept(data);setMessage('Новая версия сохранена. Уже начатые курсы не изменены.')}}
  catch(e){if(token===epoch.current)setMessage(e.message==='DISCOVERY_STALE_REVISION'?'Версия уже изменена. Загрузите актуальную перед публикацией.':'Не удалось сохранить новую версию. Проверьте доступность методик и порядок.')}
  finally{writing.current=false;if(token===epoch.current)setBusy(false)}
 }
 return <><section className="hh-panel"><label>Программа <select value={courseId} disabled={busy} onChange={e=>{setCourseId(e.target.value);setFilter('all')}}>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><p>Версия: {snapshot?.revision.number??'—'} · Активностей: {count} · Изменено: {changes.length}</p><p>Новая версия предназначена для новых участников. Оценки, вопросы и права методик не редактируются здесь.</p>{message&&<p role="status">{message}</p>}<button type="button" disabled={busy} onClick={()=>void load(courseId)}>Загрузить актуальную версию</button></section>
 {snapshot&&<><section className="hh-panel"><h2>Методики и порядок</h2><label>Фильтр занятия <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Все занятия</option>{snapshot.lessons.map(l=><option key={l.number} value={String(l.number)}>{l.number}. {l.title}</option>)}</select></label>{duplicates.size>0&&<p role="alert">Есть одинаковые позиции внутри занятия. Укажите разные номера порядка.</p>}{draft.filter(p=>filter==='all'||String(p.lesson)===filter).sort((a,b)=>a.lesson-b.lesson||a.order-b.order).map(p=>{const m=methods.get(p.key);return <fieldset key={p.id} disabled={busy} style={{marginBlock:12,padding:12,borderRadius:10,border:'1px solid #d6d6d6'}}><legend>{m?.title||p.key}</legend><p>{types[m?.kind]}{m?.questionCount?' · '+m.questionCount+' вопросов':''}{m?.kind==='assessment'?' · '+(m.locales.join(', ')||'Нет допущенной редакции'):''}</p>{m?.held&&<p>Методика на проверке источника и прав. Не будет открыта без допуска.</p>}<label><input type="checkbox" checked={p.enabled} disabled={!p.enabled&&(m?.held||m?.kind==='assessment'&&!m.locales.length)} onChange={e=>patch(p.id,{enabled:e.target.checked})}/> Включена</label><label>Занятие <select value={p.lesson} onChange={e=>patch(p.id,{lesson:Number(e.target.value)})}>{snapshot.lessons.map(l=><option key={l.number} value={l.number}>{l.number}. {l.title}</option>)}</select></label><label>Порядок <input type="number" min={1} max={1000} value={p.order} onChange={e=>patch(p.id,{order:Number(e.target.value)})}/></label><label>Тип <select value={p.tier} onChange={e=>patch(p.id,{tier:e.target.value})}><option value="A">Основная</option><option value="B">Дополнительная</option></select></label></fieldset>})}</section><section className="hh-panel"><label><input type="checkbox" checked={confirmed} disabled={busy||!changes.length||invalid} onChange={e=>setConfirmed(e.target.checked)}/> Подтверждаю публикацию новой версии</label><button className="hh-primary" type="button" disabled={busy||!confirmed||!changes.length||invalid} onClick={()=>void publish()}>Опубликовать новую версию</button></section></>}</>
}
