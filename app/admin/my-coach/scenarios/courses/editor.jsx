'use client'
import {useRef,useState} from 'react'
import Link from 'next/link'
import {moveStudioCourseScenario,newStudioCourse,normalizeStudioCourse,STUDIO_COURSE_LIMIT,studioCourseSourceKey,suggestStudioCourseSlug} from '@/lib/coaching/studio-course-draft.mjs'
import {STUDIO_COURSE_DRAFT_CURRENCIES,studioCoursePriceInput,studioCoursePriceMinor} from '@/lib/coaching/studio-course-pricing.mjs'
import {STUDIO_COURSE_IMPORT_MAX_BYTES,readStudioCourseImportReceipt} from '@/lib/coaching/studio-course-import.mjs'
import {checkStudioCourseProgram,importStudioCourse,listSources,saveStudioCourse} from '../actions'
import styles from '../../coaches/studio.module.css'

export default function Courses({initial,options:initialOptions}){
  const [courses,setCourses]=useState(initial)
  const [options,setOptions]=useState(initialOptions),[refreshing,setRefreshing]=useState(false)
  const [draft,setDraft]=useState(null),[lang,setLang]=useState('ru'),[search,setSearch]=useState('')
  const [busy,setBusy]=useState(false),[status,setStatus]=useState('')
  const [priceInput,setPriceInput]=useState('')
  const [checking,setChecking]=useState(false),[preview,setPreview]=useState(null)
  const saveLock=useRef(false)
  const pendingSave=useRef(null)
  const selected=draft?.source
  const byKey=new Map(options.map(item=>[studioCourseSourceKey(item),item]))
  function open(row){
    if(pendingSave.current||saveLock.current)return
    if(draft?.dirty&&!window.confirm('Открыть другой курс без сохранения текущего?'))return
    setDraft(row??{id:crypto.randomUUID(),revision:0,source:newStudioCourse()})
    setLang('ru');setSearch('');setStatus('');setPreview(null);setPriceInput(studioCoursePriceInput(row?.source?.pricing))
  }
  function edit(fields){
    setDraft(prev=>({...prev,dirty:true,source:{...prev.source,...fields}}));setStatus('');setPreview(null)
  }
  const choiceKeys=new Set(selected?.scenarios.map(studioCourseSourceKey))
  function add(item){
    if(choiceKeys.has(studioCourseSourceKey(item))||selected.scenarios.length>=STUDIO_COURSE_LIMIT)return
    const saved=item.kind==='draft'?{kind:'draft',id:item.id,revision:item.revision}:{kind:'standard',id:item.id}
    edit({scenarios:[...selected.scenarios,saved]})
  }
  function currentCourseSource(){
    const isPaid=selected.pricing?.mode==='paid'
    const amountMinor=isPaid?studioCoursePriceMinor(priceInput):null
    if(isPaid&&amountMinor===null)throw Error('Укажите цену от 0,01 до 10 000, до двух знаков после запятой.')
    const freeLessons=isPaid?(selected.pricing.freeLessons??0):0
    if(isPaid&&freeLessons>0&&freeLessons>=selected.scenarios.length)throw Error('Бесплатных занятий должно быть меньше общего числа занятий.')
    return normalizeStudioCourse({...selected,pricing:isPaid?{...selected.pricing,amountMinor}:{mode:'free'}})
  }
  function save(event){event.preventDefault();void saveDraft()}
  async function saveDraft(retry=false){
    if(!draft||saveLock.current||(retry?!pendingSave.current:Boolean(pendingSave.current)))return
    let requested=pendingSave.current
    if(!retry){
      try{requested={id:draft.id,revision:draft.revision,source:currentCourseSource()}}
      catch(error){setStatus(error.message.startsWith('COURSE_')?'Заполните название на русском и код из латинских букв, цифр и подчёркиваний.':error.message);return}
    }
    if(requested.id!==draft.id||requested.revision!==draft.revision)return
    pendingSave.current=requested
    saveLock.current=true;setBusy(true);setStatus('');setPreview(null)
    try{
      // Existing server replay accepts only this same owner, ID, revision,
      // normalized payload and pinned scenario order; never substitute new edits.
      const result=await saveStudioCourse(requested.id,requested.revision,requested.source)
      if(result.error){setStatus(result.error);return}
      if(result.revision!==requested.revision+1){setStatus('Не удалось подтвердить запись. Ваш черновик остался в форме.');return}
      const updated={id:requested.id,source:requested.source,revision:result.revision}
      let laterEdits=true
      try{laterEdits=JSON.stringify(currentCourseSource())!==JSON.stringify(requested.source)}catch{}
      pendingSave.current=null
      setDraft(laterEdits?{...draft,revision:updated.revision,dirty:true}:updated)
      setCourses(old=>[updated,...old.filter(row=>row.id!==updated.id)])
      setStatus(laterEdits?'Предыдущее сохранение подтверждено. Новые изменения не сохранены.':'Черновик курса сохранён.')
    }catch{setStatus('Не удалось подтвердить сохранение. Ваши правки остались в форме.')}
    finally{saveLock.current=false;setBusy(false)}
  }
  function closePendingSave(){
    if(saveLock.current||!pendingSave.current)return
    if(!window.confirm('Закрыть ожидание? Это не отменяет уже выполненное сохранение.'))return
    pendingSave.current=null;setDraft(old=>({...old,dirty:true}));setStatus('Ожидание закрыто. Проверьте актуальную ревизию перед новым сохранением.')
  }
  async function importCourse(event){
    const input=event.currentTarget,file=input.files?.[0]
    input.value=''
    if(!file)return
    if(file.size>STUDIO_COURSE_IMPORT_MAX_BYTES){setStatus('Файл курса слишком большой.');return}
    await runCourseImport(()=>file.text())
  }
  async function runCourseImport(load){
    if(saveLock.current||pendingSave.current||checking||refreshing)return
    if(draft?.dirty&&!window.confirm('Импортировать курс и закрыть текущие несохранённые правки?'))return
    saveLock.current=true;setBusy(true);setStatus('')
    try{
      const raw=await load()
      const result=await importStudioCourse(raw)
      const receipt=readStudioCourseImportReceipt(result,raw)
      if(!receipt){setStatus(result?.error||'Не удалось подтвердить полный импорт. Откройте список заново перед повтором.');return}
      const {course,options:choices}=receipt
      setCourses(old=>[course,...old.filter(row=>row.id!==course.id)])
      setOptions(old=>[...choices,...old.filter(row=>!choices.some(x=>x.id===row.id))])
      setDraft(course);setSearch('');setLang('ru');setPreview(null);setPriceInput(studioCoursePriceInput(course.source.pricing))
      setStatus('Импортировано сценариев: '+choices.length+'. Курс сохранён как черновик, не опубликован.')
    }catch{setStatus('Не удалось подтвердить импорт. Откройте список заново перед повтором.')}
    finally{saveLock.current=false;setBusy(false)}
  }
  async function refresh(){
    if(refreshing)return
    setRefreshing(true)
    try{
      const result=await listSources()
      if(result.error){setStatus(result.error);return}
      const drafts=result.drafts.map(row=>({kind:'draft',id:row.id,revision:row.revision,title:row.source.title?.ru||row.source.slug}))
      setOptions([...drafts,...initialOptions.filter(item=>item.kind==='standard')])
      setStatus('Список сценариев обновлён. Черновик курса не изменился.')
    }catch{setStatus('Не удалось обновить список сценариев.')}
    finally{setRefreshing(false)}
  }
  async function check(){
    if(checking||pendingSave.current||!draft?.revision||draft.dirty)return
    setChecking(true);setStatus('');setPreview(null)
    try{
      const result=await checkStudioCourseProgram(draft.id,draft.revision)
      if(result.error){setStatus(result.error);return}
      setPreview(result.program)
      setStatus('Проверена структура: '+result.sessionCount+' сценариев. '+(result.releaseBlock==='checkout_registration_required'
        ?'Платное оформление ещё не подключено. Этот черновик не выгружается как бесплатный.'
        :'Публикация и живой голос не включены.'))
    }catch{setStatus('Не удалось проверить курс.')}
    finally{setChecking(false)}
  }
  const filtered=options.filter(item=>!choiceKeys.has(studioCourseSourceKey(item))&&
    (item.title+' '+item.id).toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    <section className={styles.panel}>
      <button type="button" className={styles.primary} disabled={busy||checking||Boolean(pendingSave.current)} onClick={()=>open()}>＋ Новый курс</button>
      <label>Импортировать курс из JSON <input type="file" accept=".json,application/json" disabled={busy||checking||refreshing||Boolean(pendingSave.current)} onChange={importCourse}/></label>
      <p role="status">{status}</p>
      <h2>Черновики курсов ({courses.length})</h2>
      {courses.length ? <ul>{courses.map(row=><li key={row.id}><button type="button" disabled={busy||checking||Boolean(pendingSave.current)||row.id===draft?.id} onClick={()=>open(row)}>{row.source.title.ru} · {row.source.scenarios.length} сценариев</button></li>)}</ul>:<p>Здесь появятся сохранённые курсы.</p>}
    </section>
    {selected&&<form className={styles.panel} onSubmit={save}>
      <h2>{selected.title.ru||'Новый курс'}</h2>
      <p>Это черновик. Он не появится у посетителей без отдельного выпуска.</p>
      <fieldset disabled={busy||checking} style={{border:0,padding:0,minWidth:0}}>
        <label>Код курса <input required pattern="[a-z][a-z0-9_]{1,35}" maxLength={36} value={selected.slug} onChange={e=>edit({slug:e.target.value})}/></label>
        <div className={styles.options}>{['ru','en','es'].map(l=><button key={l} type="button" aria-pressed={l===lang} onClick={()=>setLang(l)}>{l.toUpperCase()}</button>)}</div>
        <label>Название ({lang.toUpperCase()}) <input required={lang==='ru'} maxLength={160} value={selected.title[lang]} onChange={e=>edit({title:{...selected.title,[lang]:e.target.value}})}
          onBlur={()=>{if(lang==='ru'&&!selected.slug&&selected.title.ru.trim())edit({slug:suggestStudioCourseSlug(selected.title.ru)})}}/></label>
        <label>Описание ({lang.toUpperCase()}) <textarea maxLength={600} value={selected.description[lang]} onChange={e=>edit({description:{...selected.description,[lang]:e.target.value}})}/></label>
        <label>Цена для участника <select value={selected.pricing?.mode??'free'} onChange={e=>{
          if(e.target.value==='paid')edit({pricing:{mode:'paid',currency:'EUR',amountMinor:studioCoursePriceMinor(priceInput)}})
          else {setPriceInput('');edit({pricing:{mode:'free'}})}
        }}><option value="free">Бесплатно</option><option value="paid">Платно</option></select></label>
        {selected.pricing?.mode==='paid'&&<>
          <label>Разовый платёж за доступ к платным занятиям <input inputMode="decimal" maxLength={12} required value={priceInput} onChange={e=>{setPriceInput(e.target.value);edit({})}}/></label>
          <label>Валюта <select value={selected.pricing.currency} onChange={e=>edit({pricing:{...selected.pricing,currency:e.target.value}})}>
            {STUDIO_COURSE_DRAFT_CURRENCIES.map(c=><option key={c} value={c}>{c}</option>)}
          </select></label>
          <label>Сколько первых занятий бесплатные <input type="number" min={0} max={Math.max(0,selected.scenarios.length-1)} step={1}
            value={selected.pricing.freeLessons??0} onChange={e=>edit({pricing:{...selected.pricing,freeLessons:Number(e.target.value)}})}/></label>
        </>}
        <p>Цена записывается в черновик. Она не включает оплату или голосовой режим.</p>
        <h3>Порядок сценариев</h3>
        {!selected.scenarios.length&&<p>Добавьте первый сценарий. Можно сначала сохранить пустой черновик.</p>}
        <ol>{selected.scenarios.map((entry,index)=>{
          const key=studioCourseSourceKey(entry),item=byKey.get(key),name=item?.title||entry.id
          const outdated=entry.kind==='draft'&&item&&entry.revision!==item.revision
          return <li key={key}>
            <p>{name}{entry.kind==='draft'?(' · ред. '+entry.revision):' · стандартный'}
              {selected.pricing?.mode!=='paid'||index<(selected.pricing.freeLessons??0)?' · бесплатно':' · после оплаты'}</p>
            {!item&&<p>Сценарий недоступен. Замените его перед сохранением.</p>}
            {outdated&&<button type="button" onClick={()=>edit({scenarios:selected.scenarios.map(x=>studioCourseSourceKey(x)===key?{...x,revision:item.revision}:x)})}>Выбрать актуальную редакцию</button>}
            <div className={styles.options}>
              <button type="button" disabled={index===0} aria-label={'Поднять '+name} onClick={()=>edit({scenarios:moveStudioCourseScenario(selected.scenarios,key,-1)})}>↑</button>
              <button type="button" disabled={index===selected.scenarios.length-1} aria-label={'Опустить '+name} onClick={()=>edit({scenarios:moveStudioCourseScenario(selected.scenarios,key,1)})}>↓</button>
              <button type="button" aria-label={'Убрать '+name+' из курса'} onClick={()=>edit({scenarios:selected.scenarios.filter(x=>studioCourseSourceKey(x)!==key)})}>Убрать из курса</button>
            </div>
          </li>
        })}</ol>
        <h3>Добавить сценарий</h3>
        <label>Поиск по названию <input value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <ul>{filtered.map(item=><li key={studioCourseSourceKey(item)}><button type="button" disabled={selected.scenarios.length>=STUDIO_COURSE_LIMIT} onClick={()=>add(item)}>＋ {item.title}{item.kind==='draft'?' · черновик':''}</button></li>)}</ul>
        {!filtered.length&&<p>Нет подходящих сценариев.</p>}
        <p><Link href="/admin/my-coach/scenarios" target="_blank" rel="noopener noreferrer">Создать отдельный сценарий в новой вкладке</Link> · <button type="button" disabled={refreshing} onClick={refresh}>Обновить список сценариев</button></p>
        <button className={styles.primary} type="submit" disabled={Boolean(pendingSave.current)}>{busy?'Сохранение…':'Сохранить курс как черновик'}</button>
        {pendingSave.current&&<div role="group" aria-label="Подтверждение сохранения курса"><button type="button" onClick={()=>saveDraft(true)}>Повторить предыдущее сохранение</button><button type="button" onClick={closePendingSave}>Закрыть ожидание подтверждения</button></div>}
        <button type="button" disabled={Boolean(pendingSave.current)||!draft.revision||draft.dirty||checking} onClick={check}>{checking?'Проверка…':'Проверить структуру курса'}</button>
        {preview&&<p><a href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(preview,null,2))} download={preview.slug+'-program-draft.json'}>Скачать проверенный черновик курса</a></p>}
      </fieldset>
    </form>}
  </>
}
