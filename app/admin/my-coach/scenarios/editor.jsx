'use client'

import {lazy,Suspense,useRef,useState} from 'react'
import {studioSource,checkStudioSource,appendStudioField,removeStudioField,firstStudioLanguageIssue,studioScenarioSavedDraft} from '@/lib/coaching/studio-standard-draft.mjs'
import {importStudioScenario} from '@/lib/coaching/studio-scenario-import.mjs'
import {checkScenarioRelease, saveSource} from './actions'
import DynamicReleasePanel from './dynamic-release-panel'
import styles from '../coaches/studio.module.css'

const storageError='Проверьте текст на недопустимые символы и сократите переводы, если размер черновика превышает 128 КиБ.'
const SchemaForm=lazy(()=>import('./schema-form'))

const protocolStatus={
  missing:'Основной протокол этой версии ещё не зарегистрирован.',
  version_mismatch:'Версия зарегистрированного протокола отличается.',
  content_mismatch:'Содержимое зарегистрированного протокола отличается.',
  matches:'Версия и содержимое совпадают.',
}
const cardStatus={
  active_revision:'Выбрана активная ревизия карточки.',
  previous_revision_active:'Активна предыдущая ревизия карточки.',
  unpublished:'Карточка не опубликована.',
}
const voiceStatus={
  language_unsupported:'Для этого языка нет закрытой голосовой пробы.',
  voice_required:'Выберите голос и сохраните черновик коуча.',
  photo_required:'Загрузите фото коуча и подтвердите права.',
  passport_required:'Заполните паспорт и оценки коуча.',
  public_transport_unavailable:'Выбран голос для закрытой пробы владельца. Публичный голосовой маршрут для сценария не допущен.',
}
const readinessError={
  not_found:'Откройте доступные черновики сценария и коуча.',
  conflict:'Ревизия изменилась. Откройте актуальные черновики.',
  source_version_used:'Эта версия занята исходником. Укажите новый номер версии.',
  invalid_source:'Сохранённый сценарий не прошёл проверку компилятора.',
  invalid_request:'Для проверки нужны сохранённые ревизии.',
}

function ReleaseReadiness({result,locale}) {
  if (!result) return null
  if (result.status==='checked') return <ul role="status">
    <li>Карточка · {cardStatus[result.card]}</li>
    <li>Основной протокол (встроенный реестр) · <code>{result.protocolId}</code> · {result.expectedVersion}
      {result.protocol==='version_mismatch' && <> · В реестре {result.registeredVersion}</>}
      {' · '}{protocolStatus[result.protocol]}
    </li>
    {result.dynamicRegistration && <li>Динамический реестр · {{
      active_revision:'Текущая сохранённая ревизия зарегистрирована для внутренней проверки.',
      previous_revision_active:'Активна предыдущая ревизия. Текущие изменения ещё не зарегистрированы.',
      not_registered:'Нет активной регистрации.',
      unavailable:'Состояние регистрации не подтверждено.',
    }[result.dynamicRegistration.status]}{result.dynamicRegistration.revision && <> · ред. {result.dynamicRegistration.revision}</>}</li>}
    <li>{locale.toUpperCase()} · {voiceStatus[result.voice]}</li>
  </ul>
  if (result.status==='invalid_language') return <p role="status">Проверьте поля сценария на {result.issue.locale.toUpperCase()}.</p>
  return <p role="status">{result.error ?? readinessError[result.status] ?? 'Не удалось проверить выпуск.'}</p>
}

export default function Editor({rows,heads,initial,coaches=[],dynamicReleaseEnabled=false}) {
  const [editingSchema,setEditingSchema]=useState(false)
  const [drafts,setDrafts]=useState(initial)
  const [draft,setDraft]=useState(null)
  const [coachId,setCoachId]=useState('')
  const [lang,setLang]=useState('ru')
  const [busy,setBusy]=useState(false)
  const importEpoch=useRef(0)
  const [importStatus,setImportStatus]=useState('')
  const saveLock=useRef(false)
  const pendingSave=useRef(null)
  const [message,setMessage]=useState('')
  const [preview,setPreview]=useState(null)
  const [readiness,setReadiness]=useState(null)
  const [checkingRelease,setCheckingRelease]=useState(false)
  const source=draft?.source
  const coach=coaches.find(row=>row.id===coachId)
  const releaseSelection=!busy&&!pendingSave.current&&coach&&draft?.revision&&!draft.dirty
    ? {id:draft.id,revision:draft.revision,coachId:coach.id,coachRevision:coach.revision,locale:lang} : null
  const releaseKey=releaseSelection?JSON.stringify(releaseSelection):null
  const auditionUrl=releaseSelection&&['ru','en'].includes(lang)&&!source.interactions?.length
    ? '/admin/my-coach/coaches/audition?'+new URLSearchParams({
      draft:coach.id,revision:String(coach.revision),lang,
      scenario:draft.id,scenarioRevision:String(draft.revision),
    })
    : null
  async function checkRelease() {
    if (!releaseSelection || checkingRelease || saveLock.current) return
    setCheckingRelease(true)
    setReadiness(null)
    let result
    try { result=await checkScenarioRelease(releaseSelection) }
    catch { result={status:'unavailable'} }
    setReadiness({key:releaseKey,result})
    setCheckingRelease(false)
  }
  async function importFile(event) {
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    const epoch=++importEpoch.current
    setImportStatus('Проверяем файл…')
    try {
      const {validStudioImport}=await import('./schema-form')
      const {source,preview}=await importStudioScenario(file,rows,drafts,validStudioImport)
      if(epoch!==importEpoch.current)return
      open({id:crypto.randomUUID(),revision:0,source,dirty:true})
      setPreview(preview)
      setMessage('Файл проверен. Проверьте вопросы и сохраните новый черновик.')
    } catch(error) {
      if(epoch!==importEpoch.current)return
      const errors={
        size:'Выберите непустой файл размером до 256 КиБ.',
        json:'Не удалось прочитать JSON. Проверьте формат и кодировку UTF-8.',
        slug:'Код уже занят. Откройте существующий сценарий или измените slug в файле.',
        storage:storageError,
        schema:'Нужен JSON одного неопубликованного сценария с переводами RU, EN и ES. Проверьте поля и ссылки.'
      }
      setImportStatus(errors[error.message]??'Не удалось импортировать сценарий. Проверьте порядок этапов, уникальность вопросов и связи полей.')
    }
  }
  function open(item,row) {
    importEpoch.current++
    setImportStatus('')
    pendingSave.current=null
    setDraft(item ?? {id:crypto.randomUUID(),revision:0,source:studioSource(row)})
    setMessage('')
    setPreview(null)
    setReadiness(null)
  }
  function change(path,value) {
    const copy=structuredClone(source)
    const parent=path.slice(0,-1).reduce((obj,k)=>obj[k],copy)
    parent[path.at(-1)]=value
    setDraft({...draft,source:copy,dirty:true})
    setPreview(null)
    setMessage('')
  }
  function changeFields(stageIndex,key) {
    try {
      const updated=key===undefined?appendStudioField(source,stageIndex):removeStudioField(source,stageIndex,key)
      setDraft({...draft,source:updated,dirty:true})
      setPreview(null)
      setMessage('')
    } catch(error) {
      const detail={
        STUDIO_FIELD_LIMIT:'В этапе может быть не больше четырёх полей.',
        STUDIO_FIELD_MINIMUM:'На этапе должно остаться хотя бы одно поле.',
        STUDIO_FIELD_IN_USE:'Это поле используется интерактивным элементом сценария.'
      }
      setMessage(detail[error.message]??'Не удалось изменить поля этого этапа.')
    }
  }
  function field(label,path,maxLength=160) {
    const value=path.reduce((obj,k)=>obj[k],source)
    const Input=maxLength>160?'textarea':'input'
    return <label>{label}<Input maxLength={maxLength} value={value} onChange={e=>change(path,e.target.value)}/></label>
  }
  function verify() {
    const issue=firstStudioLanguageIssue(source,lang)
    if(issue){
      const names={title:'Название',description:'Описание',stage:'Название этапа',label:'Поле протокола',question:'Вопрос'}
      setLang(issue.locale)
      setPreview(null)
      const position=(issue.stageIndex===undefined?'':' · этап '+(issue.stageIndex+1))+
        (issue.fieldIndex===undefined?'':' · поле '+(issue.fieldIndex+1))
      setMessage(issue.locale.toUpperCase()+' · '+names[issue.kind]+position+': '+
        (issue.reason==='required'?'заполните поле.':'не больше '+issue.max+' символов.'))
      return false
    }
    try {
      setPreview(checkStudioSource(source,rows))
      setMessage('Структура проверена. Можно сохранить черновик.')
      return true
    } catch(error) {
      setMessage(error.message==='storage'?storageError:error.message==='version'?'Такая версия уже существует. Увеличьте номер.':
        'Заполните все три языка, проверьте код и уникальность вопросов. '+error.message)
      return false
    }
  }
  async function save(retry=false) {
    if (saveLock.current || !draft) return
    if (retry ? !pendingSave.current : pendingSave.current || !verify()) return
    // Keep the exact user-authorized save across a missing response; later edits
    // must not replace the payload that the server can reconcile idempotently.
    const requested=retry?pendingSave.current:draft
    if(requested.id!==draft.id||requested.revision!==draft.revision)return
    pendingSave.current=requested
    saveLock.current=true
    setBusy(true)
    setReadiness(null)
    try {
      const result=await saveSource(requested.id,requested.revision,requested.source)
      const saved=studioScenarioSavedDraft(requested,result)
      if (!saved) {
        setDraft({...draft,dirty:true})
        return setMessage(result?.error ?? 'Сохранение не подтверждено. Скачайте копию.')
      }
      const laterEdits=JSON.stringify(draft.source)!==JSON.stringify(requested.source)
      pendingSave.current=null
      setDraft(laterEdits?{...draft,revision:saved.revision,dirty:true}:saved)
      setDrafts(previous=>[saved,...previous.filter(x=>x.id!==saved.id)])
      setMessage(laterEdits?'Предыдущее сохранение подтверждено. Новые изменения не сохранены.':'Черновик сохранён. Ревизия '+saved.revision)
    } catch {
      setDraft({...draft,dirty:true})
      setMessage('Сохранение не подтверждено. Скачайте копию.')
    }
    finally {saveLock.current=false;setBusy(false)}
  }
  function closePendingSave(){
    if(saveLock.current||!pendingSave.current)return
    if(!window.confirm('Закрыть ожидание? Это не отменяет уже выполненное сохранение.'))return
    pendingSave.current=null;setMessage('Ожидание закрыто. Проверьте актуальную ревизию перед новым сохранением.')
  }
  if (!draft) return <section className={styles.panel}>
    <button className={styles.primary} onClick={()=>open()}>＋ Новый сценарий</button>
    <p><label>Импорт сценария из JSON <input type="file" accept=".json,application/json" onChange={importFile} aria-describedby="scenario-import-note"/></label></p>
    <p id="scenario-import-note">Один файл до 256 КиБ. Проверка проходит в браузере. Сохранение и регистрация выполняются отдельно. Не включайте данные клиентов.</p>
    <p role="status">{importStatus}</p>
    <h2>Черновики ({drafts.length})</h2>
    {drafts.map(d=><p key={d.id}><button onClick={()=>open(d)}>{d.source.title.ru} · {d.source.slug} · ред. {d.revision}</button></p>)}
    <h2>Встроенные сценарии ({rows.length})</h2>
    {rows.map(row=><details key={row.id}>
      <summary>{row.title.ru} · v{row.edition}</summary>
      <p>{row.description.ru}</p>
      <p>Протокол · {heads ? heads.find(h=>h.session_id===row.id && !h.release_id)?.version ?? 'нет основной версии' : 'не проверен'}</p>
      {row.stages.map(s=><details key={s.id}><summary>{s.start}–{s.end} мин · {s.label.ru}</summary>
        {s.fields.map(f=><p key={f.id}>{f.question.ru}</p>)}</details>)}
      <button onClick={()=>open(null,row)}>Создать отдельный сценарий по образцу</button>
    </details>)}
  </section>
  if (editingSchema) return <section className={styles.panel}>
    <Suspense fallback={<p role="status">Открываем форму…</p>}>
      <SchemaForm key={draft.id} source={source} onCancel={()=>setEditingSchema(false)}
        onApply={updated=>{
          const checked=checkStudioSource(updated,rows)
          setDraft({...draft,source:updated,dirty:true})
          setPreview(checked)
          setReadiness(null)
          setMessage('Предпросмотр обновлён. Изменения ещё не сохранены.')
          setEditingSchema(false)
        }}/>
    </Suspense>
  </section>
  return <section className={styles.panel}>
    <button disabled={busy||Boolean(pendingSave.current)} onClick={()=>{if(!draft.dirty || window.confirm('Закрыть без сохранения?')) setDraft(null)}}>← К списку</button>
    <h2>{source.title.ru || 'Новый сценарий'}</h2>
    <p>Черновик для проверки. Выпуск проходит отдельно. Не вносите данные клиентов.</p>
    <fieldset disabled={busy} style={{border:0,padding:0,minWidth:0}}>
      {field('Код · 2–36 символов, латиница a–z, цифры и _',['slug'],36)}
      <label>Версия<input type="number" min="1" max="999" value={source.edition||''} onChange={e=>change(['edition'],Number(e.target.value))}/></label>
      <div className={styles.options}>{['ru','en','es'].map(l=><button key={l} aria-pressed={l===lang} onClick={()=>setLang(l)}>{l.toUpperCase()}</button>)}</div>
      {field('Название',['title',lang])}
      {field('Описание',['description',lang],600)}
      <p>0–2 мин · Контакт ведёт коуч</p>
      {source.stages.map((s,i)=><div key={s.id}>
        <h3>{[2,5,9,13,17][i]}–{[5,9,13,17,20][i]} мин · {s.id}</h3>
        {field('Название этапа',['stages',i,'label',lang])}
        {s.fields.map((f,j)=><div key={f.key}>
          {field('Поле протокола',['stages',i,'fields',j,'label',lang])}
          {field('Вопрос',['stages',i,'fields',j,'question',lang],600)}
          <button type="button" onClick={()=>changeFields(i,f.key)}
            disabled={s.fields.length<=1||Boolean(source.interactions?.some(x=>x.field===f.key))}
            aria-label={'Удалить поле '+(j+1)+' этапа '+s.label[lang]}>Удалить поле</button>
        </div>)}
        <button type="button" disabled={s.fields.length>=4}
          onClick={()=>changeFields(i)}>＋ Добавить поле</button>
      </div>)}
      <button type="button" disabled={checkingRelease||Boolean(pendingSave.current)} onClick={()=>setEditingSchema(true)}>Проверить все переводы в одной форме</button>
      <button onClick={verify}>Проверить и просмотреть</button>
      <button className={styles.primary} disabled={Boolean(pendingSave.current)} onClick={()=>save()}>Сохранить черновик</button>
      {pendingSave.current&&<div role="group" aria-label="Подтверждение сохранения">
        <button type="button" onClick={()=>save(true)}>Повторить предыдущее сохранение</button>
        <button type="button" onClick={closePendingSave}>Закрыть ожидание подтверждения</button>
      </div>}
      <p><a href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(source,null,2))}
        download={(preview?.slug??'draft')+'-v'+source.edition+'.json'}>Скачать JSON</a></p>
    </fieldset>
    <p role="status">{busy?'Сохранение…':message}</p>
    <h3>Закрытый предпросмотр запуска</h3>
    <p>Проба охватывает приветствие и первый вопрос. Ответы не сохраняются, сценарий не публикуется.</p>
    {coaches.length > 0 ? <label>Коуч
      <select value={coachId} onChange={event=>setCoachId(event.target.value)}>
        <option value="">Выберите сохранённого коуча</option>
        {coaches.map(row=><option key={row.id} value={row.id}>{row.name?.[lang] || row.slug} · ред. {row.revision}</option>)}
      </select>
    </label> : <p>Для пробы нужен сохранённый черновик коуча.</p>}
    <p><button type="button" disabled={!releaseSelection || busy || checkingRelease} onClick={checkRelease}>
      {checkingRelease?'Проверяем выпуск…':'Проверить готовность к выпуску'}
    </button></p>
    <ReleaseReadiness result={readiness?.key===releaseKey?readiness?.result:null} locale={lang}/>
    {auditionUrl ? <p><a href={auditionUrl} onClick={event=>{if(saveLock.current)event.preventDefault()}} target="_blank" rel="noopener noreferrer">Открыть голосовой предпросмотр</a></p> :
      (!draft.revision || draft.dirty) ? <p>Сохраните ревизию сценария перед пробой.</p> :
        lang==='es' ? <p>Закрытая голосовая проба доступна на RU и EN.</p> :
          source.interactions?.length ? <p>Для интерактивных полей нужна проверка в полном сценарии.</p> : null}
    {dynamicReleaseEnabled&&draft.revision>0&&!draft.dirty&&!busy&&!pendingSave.current&&<DynamicReleasePanel key={draft.id+':'+draft.revision+':'+source.slug} sourceId={draft.id} revision={draft.revision} slug={source.slug}/>}
    {preview?.stages.map(s=><div key={s.id}><strong>{s.label[lang]}</strong>
      {s.fields.map(f=><p key={f.id}>{f.question[lang]}</p>)}</div>)}
  </section>
}

