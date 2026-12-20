'use client'

import {useState} from 'react'
import {studioSource,checkStudioSource,appendStudioField,removeStudioField,firstStudioLanguageIssue} from '@/lib/coaching/studio-standard-draft.mjs'
import {saveSource} from './actions'
import styles from '../coaches/studio.module.css'

export default function Editor({rows,heads,initial,coaches=[]}) {
  const [drafts,setDrafts]=useState(initial)
  const [draft,setDraft]=useState(null)
  const [coachId,setCoachId]=useState('')
  const [lang,setLang]=useState('ru')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [preview,setPreview]=useState(null)
  const source=draft?.source
  const coach=coaches.find(row=>row.id===coachId)
  const auditionUrl=coach&&draft?.revision&&!draft.dirty&&['ru','en'].includes(lang)&&!source.interactions?.length
    ? '/admin/my-coach/coaches/audition?'+new URLSearchParams({
      draft:coach.id,revision:String(coach.revision),lang,
      scenario:draft.id,scenarioRevision:String(draft.revision),
    })
    : null
  function open(item,row) {
    setDraft(item ?? {id:crypto.randomUUID(),revision:0,source:studioSource(row)})
    setMessage('')
    setPreview(null)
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
      setMessage(error.message==='version'?'Такая версия уже существует. Увеличьте номер.':
        'Заполните все три языка, проверьте код и уникальность вопросов. '+error.message)
      return false
    }
  }
  async function save() {
    if (!verify()) return
    setBusy(true)
    try {
      const result=await saveSource(draft.id,draft.revision,source)
      if (result.error) return setMessage(result.error)
      const saved={...draft,revision:result.revision,dirty:false}
      setDraft(saved)
      setDrafts([saved,...drafts.filter(x=>x.id!==saved.id)])
      setMessage('Черновик сохранён. Ревизия '+result.revision)
    } catch {setMessage('Сохранение не подтверждено. Скачайте копию.')}
    finally {setBusy(false)}
  }
  if (!draft) return <section className={styles.panel}>
    <button className={styles.primary} onClick={()=>open()}>＋ Новый сценарий</button>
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
  return <section className={styles.panel}>
    <button disabled={busy} onClick={()=>{if(!draft.dirty || window.confirm('Закрыть без сохранения?')) setDraft(null)}}>← К списку</button>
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
      <button onClick={verify}>Проверить и просмотреть</button>
      <button className={styles.primary} onClick={save}>Сохранить черновик</button>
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
    {auditionUrl ? <p><a href={auditionUrl} target="_blank" rel="noopener noreferrer">Открыть голосовой предпросмотр</a></p> :
      (!draft.revision || draft.dirty) ? <p>Сохраните ревизию сценария перед пробой.</p> :
        lang==='es' ? <p>Закрытая голосовая проба доступна на RU и EN.</p> :
          source.interactions?.length ? <p>Для интерактивных полей нужна проверка в полном сценарии.</p> : null}
    {preview?.stages.map(s=><div key={s.id}><strong>{s.label[lang]}</strong>
      {s.fields.map(f=><p key={f.id}>{f.question[lang]}</p>)}</div>)}
  </section>
}
