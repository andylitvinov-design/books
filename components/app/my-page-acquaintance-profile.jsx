'use client'

import {useEffect, useRef, useState} from 'react'
import {ChevronRight, MessagesSquare} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {acquaintanceScenario} from '@/lib/coaching/coach-acquaintance.mjs'
import {ACQUAINTANCE_V5_SCENARIO_VERSION} from '@/lib/coaching/acquaintance-v5-scenario.mjs'
import {getCoachPersona} from '@/lib/coaching/persona-registry.mjs'
import MyPageAcquaintanceReview from './my-page-acquaintance-review'
import AcquaintanceProtocol from '../my-coach-acquaintance-protocol'
import styles from './my-page-client-profile.module.css'

const endpoint = 'my-coach/acquaintance'
const copy = {
  en: {
    title: 'My coaching profile', subtitle: 'My answers and the details I’ve confirmed with a coach', groups: ['About me', 'Life context', 'Current priorities', 'Wishes and values', 'Resources and support', 'Coaching preferences'],
    history: 'Recent introductions', updated: 'Last updated', reviewed: 'Reviewed', draft: 'Unfinished', empty: 'Your confirmed answers will appear here.',
    edit: 'Edit', save: 'Confirm change', remove: 'Remove this answer', cancel: 'Cancel', saved: 'Changes saved.', loading: 'Loading your profile…', reload: 'Reload profile', failed: 'Could not complete the request.', conflict: 'Your profile changed in another session. Reload it to see the current version before editing again.',
    add: 'Add an answer', choose: 'Choose a question', answer: 'Your answer', saveAnswer: 'Save to my profile',
    manual: 'You can add your own answers to this private profile. Saving an answer here does not send it to an AI provider.', stopped: 'Saving answers is turned off in your settings.',
    disable: 'Turn off saving answers', permissions: 'Profile and AI memory settings', aiPermissions: 'Ongoing permissions for AI memory', memory: 'Save approved details in my encrypted account memory', sensitive: 'Include personal and emotional details I approve', external: 'Allow external AI processing of approved details. Introductions use Google Gemini Live.', saveConsent: 'Save permissions', clear: 'Delete introduction profile', confirmClear: 'Permanently delete my introduction profile and its encounter history', confirmRemove: 'Confirm removal',
  },
  ru: {
    title: 'Мой профиль коучинга', subtitle: 'Мои ответы и сведения, подтверждённые при знакомстве', groups: ['Обо мне', 'Жизненная ситуация', 'Сейчас для меня важно', 'Желания и ценности', 'Ресурсы и поддержка', 'Предпочтения в общении'],
    history: 'Недавние знакомства', updated: 'Обновлено', reviewed: 'Сверка завершена', draft: 'Встреча не завершена', empty: 'Здесь появятся ответы, которые вы подтвердите.',
    edit: 'Изменить', save: 'Подтвердить изменение', remove: 'Удалить этот ответ', cancel: 'Отмена', saved: 'Изменения сохранены.', loading: 'Загружаем профиль…', reload: 'Загрузить профиль заново', failed: 'Не удалось выполнить запрос.', conflict: 'Профиль изменился в другой сессии. Загрузите актуальные сведения перед повторным редактированием.',
    add: 'Добавить ответ', choose: 'Выберите вопрос', answer: 'Ваш ответ', saveAnswer: 'Сохранить в мой профиль',
    manual: 'Здесь вы можете записать свои ответы в личную карточку. При сохранении они не отправляются ИИ-провайдеру.', stopped: 'Сохранение ответов отключено в ваших настройках.',
    disable: 'Отключить сохранение ответов', permissions: 'Настройки профиля и ИИ-памяти', aiPermissions: 'Постоянные разрешения для ИИ-памяти', memory: 'Хранить одобренные сведения в зашифрованной памяти аккаунта', sensitive: 'Учитывать личные и эмоциональные сведения, которые я подтверждаю', external: 'Разрешить внешнюю ИИ-обработку одобренных сведений. Для знакомства используется Google Gemini Live.', saveConsent: 'Сохранить разрешения', clear: 'Удалить профиль знакомства', confirmClear: 'Удалить навсегда мой профиль знакомства и историю этих встреч', confirmRemove: 'Подтвердить удаление',
  },
  es: {
    title: 'Mi perfil de coaching', subtitle: 'Mis respuestas y los datos que he confirmado con un coach', groups: ['Sobre mí', 'Contexto de vida', 'Prioridades actuales', 'Deseos y valores', 'Recursos y apoyo', 'Preferencias de comunicación'],
    history: 'Encuentros recientes', updated: 'Última actualización', reviewed: 'Revisado', draft: 'Sin finalizar', empty: 'Aquí aparecerán las respuestas que confirmes.',
    edit: 'Editar', save: 'Confirmar cambio', remove: 'Eliminar esta respuesta', cancel: 'Cancelar', saved: 'Cambios guardados.', loading: 'Cargando tu perfil…', reload: 'Volver a cargar el perfil', failed: 'No se pudo completar la solicitud.', conflict: 'Tu perfil cambió en otra sesión. Vuelve a cargarlo antes de editarlo de nuevo.',
    add: 'Añadir una respuesta', choose: 'Elige una pregunta', answer: 'Tu respuesta', saveAnswer: 'Guardar en mi perfil',
    manual: 'Puedes escribir tus propias respuestas en este perfil privado. Al guardarlas aquí, no se envían a ningún proveedor de IA.', stopped: 'Has desactivado el guardado de respuestas en tus ajustes.',
    disable: 'Desactivar el guardado de respuestas', permissions: 'Ajustes del perfil y de la memoria de IA', aiPermissions: 'Permisos permanentes para la memoria de IA', memory: 'Guardar los datos aprobados en la memoria cifrada de mi cuenta', sensitive: 'Incluir los detalles personales y emocionales que apruebe', external: 'Permitir el procesamiento externo por IA de los datos aprobados. Los encuentros usan Google Gemini Live.', saveConsent: 'Guardar permisos', clear: 'Eliminar el perfil de presentación', confirmClear: 'Eliminar definitivamente mi perfil de presentación y el historial de encuentros', confirmRemove: 'Confirmar eliminación',
  },
}
const progressCopy={
 en:{title:'Confirmed topics',startedWith:'Started with',continue:'Continue introduction',unavailable:'Voice continuation is currently unavailable.',
  status:{confirmed:'Confirmed',pending:'Awaiting confirmation',partial:'Partially answered',stale:'Needs an update',awaiting_answer:'Awaiting answer',skipped:'Skipped',private:'Hidden or removed',unknown:'Open'}},
 ru:{title:'Подтверждённые темы',startedWith:'Начали с коучем',continue:'Продолжить знакомство',unavailable:'Голосовое продолжение сейчас недоступно.',
  status:{confirmed:'Подтверждено',pending:'Ожидает подтверждения',partial:'Частично отвечено',stale:'Требует сверки',awaiting_answer:'Ожидает ответа',skipped:'Пропущено',private:'Скрыто или удалено',unknown:'Открыто'}},
 es:{title:'Temas confirmados',startedWith:'Comenzó con',continue:'Continuar la presentación',unavailable:'La continuación por voz no está disponible.',
  status:{confirmed:'Confirmado',pending:'Pendiente de confirmación',partial:'Respuesta parcial',stale:'Requiere revisión',awaiting_answer:'Pendiente de respuesta',skipped:'Omitido',private:'Oculto o eliminado',unknown:'Abierto'}},
}
const consentLabels = {memory_enabled:'memory', sensitive_enabled:'sensitive', third_party_inference_enabled:'external'}
const preferences = new Set(['conversation_style', 'boundaries', 'expectations'])

export default function MyPageAcquaintanceProfile({accountId, locale}) {
  const lang = Object.hasOwn(copy,locale) ? locale : 'en'
  const [open, setOpen] = useState(false)
  if (!accountId) return null
  return <section className={styles.root} data-acquaintance-cabinet>
    <button type="button" className={styles.entry} aria-expanded={open} aria-controls="acquaintance-profile-content" onClick={()=>setOpen(!open)}>
      <MessagesSquare size={32} aria-hidden="true"/><span><strong>{copy[lang].title}</strong><small>{copy[lang].subtitle}</small></span><ChevronRight aria-hidden="true"/>
    </button>
    {open && <Editor key={accountId} accountId={accountId} lang={lang}/>}
  </section>
}

function Editor({accountId, lang}) {
  const t = copy[lang], progress=progressCopy[lang], scenario = acquaintanceScenario(lang)
  const [data, setData] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0), [busy, setBusy] = useState(false), [consent, setConsent] = useState({})
  const [edit, setEdit] = useState(null), [removing, setRemoving] = useState(false), [deleting, setDeleting] = useState(false)
  const pending = useRef(false), intent = useRef(null)
  useEffect(()=>{
    const controller = new AbortController()
    setError(''); setData(null); setEdit(null); setDeleting(false); setRemoving(false)
    appFetch(endpoint+'?archiveLocale='+lang, undefined, 'GET', {accountId, signal:controller.signal}).then(view=>{
      if (!view?.memoryConsent || !Array.isArray(view.profile)) throw Error('INVALID_VIEW')
      if (!controller.signal.aborted) { setData(view); setConsent(view.memoryConsent) }
    }).catch(()=>{if (!controller.signal.aborted) setError('failed')})
    return ()=>controller.abort()
  },[accountId, attempt, lang])

  async function write(body) {
    if (!data || pending.current) return
    pending.current = true; setBusy(true); setError(''); setNotice('')
    const key = JSON.stringify(body)
    if (intent.current?.key !== key) intent.current = {key, id:crypto.randomUUID()}
    try {
      const payload = body.action === 'delete' ? body : {...body, operationId:intent.current.id}
      await appFetch(endpoint, payload, 'POST', {accountId})
      setNotice('saved'); setAttempt(n=>n+1); intent.current = null
    } catch (err) {
      setError(err.status === 409 ? 'conflict' : 'failed')
    } finally { pending.current = false; setBusy(false) }
  }
  function changeConsent(key, checked) {
    setConsent(old=>key==='memory_enabled' && !checked ? {...old, memory_enabled:false, sensitive_enabled:false, third_party_inference_enabled:false} : {...old,[key]:checked})
  }
  function saveField(value) {
    return write({action:'editProfile', field:edit.id, value, profileRevision:data.profileRevision, confirmed:true})
  }
  const fields = new Map((data?.profile || []).map(field=>[field.id,field]))
  const groupIds = scenario.stages.slice(0,4).map(stage=>stage.fields)
  const support = scenario.stages.find(stage=>stage.id==='support').fields
  groupIds.push(support.filter(id=>!preferences.has(id)), support.filter(id=>preferences.has(id)))
  const questions = new Map(scenario.questions.map(q=>[q.field,q.question]))
  const v5=acquaintanceScenario(lang,ACQUAINTANCE_V5_SCENARIO_VERSION)
  const v5Questions=v5.questions.filter(q=>q.id.endsWith('.1'))
  const legacyFields=new Set(groupIds.flat())
  v5.stages.forEach((stage,index)=>groupIds[index].push(...stage.fields.filter(id=>!legacyFields.has(id))))
  v5Questions.forEach(q=>questions.set(q.field,q.label))
  const coverage=(data?.topicCoverage||[]).filter(row=>Object.hasOwn(progress.status,row.status)&&questions.has(row.field))
  const missing = v5Questions.filter(question=>!fields.has(question.field))
  const adding = Boolean(edit && !fields.has(edit.id))
  const consentChanged = data && Object.keys(consentLabels).some(key=>consent[key]!==data.memoryConsent[key])
  return <div id="acquaintance-profile-content" className={styles.editor} aria-busy={busy}>
    {error && <p role="alert">{t[error]} <button type="button" className={styles.secondary} disabled={busy} onClick={()=>setAttempt(n=>n+1)}>{t.reload}</button></p>}
    {notice && <p role="status">{t[notice]}</p>}
    {!data && !error && <p role="status">{t.loading}</p>}
    {data && <>
      {coverage.length>0&&<details data-acquaintance-topic-coverage>
        <summary>{progress.title} · {coverage.filter(row=>row.status==='confirmed').length}/{coverage.length}</summary>
        <ul>{coverage.map(row=><li key={row.id}>{questions.get(row.field)} · {progress.status[row.status]}</li>)}</ul>
      </details>}
      {data.pendingQuestion&&<p data-acquaintance-pending-question>{data.pendingQuestion}</p>}
      {data.continuation?<a className={styles.secondary} href={data.continuation.href}>{progress.continue}</a>:
        data.continuationUnavailable&&<p role="status">{progress.unavailable}</p>}
      {data.encounter?.transport==='gemini_live_duplex'&&data.encounter.phase==='ended'&&!data.encounter.reviewed&&
        <MyPageAcquaintanceReview accountId={accountId} encounterId={data.encounter.id} locale={lang} onReviewed={()=>setAttempt(n=>n+1)}/>}
      {data.updatedAt && <p>{t.updated} · <time dateTime={new Date(data.updatedAt).toISOString()}>{new Date(data.updatedAt).toLocaleString(lang)}</time></p>}
      {!fields.size && <p>{t.empty}</p>}
      {data.ownerProfileEditable && missing.length>0 && (adding ?
        <fieldset className={styles.group} disabled={busy}><legend>{t.add}</legend>
          <label className={styles.field}>{t.choose}
            <select style={{maxWidth:'100%',minHeight:44,font:'inherit'}} value={edit.id} onChange={event=>setEdit({id:event.target.value,value:''})}>
              {missing.map(question=><option key={question.field} value={question.field}>{question.question}</option>)}
            </select>
          </label>
          <label className={styles.field}>{t.answer}
            <textarea rows={2} maxLength={edit.id==='preferred_name'?60:400} value={edit.value} onChange={event=>setEdit({...edit,value:event.target.value})}/>
          </label>
          <p>{t.manual}</p>
          <button type="button" className={styles.save} disabled={!edit.value.trim()} onClick={()=>saveField(edit.value.trim())}>{t.saveAnswer}</button>
          <button type="button" className={styles.secondary} onClick={()=>setEdit(null)}>{t.cancel}</button>
        </fieldset> :
        <button type="button" className={styles.secondary} disabled={busy || Boolean(edit)} onClick={()=>setEdit({id:missing[0].field,value:''})}>{t.add}</button>)}
      {!data.ownerProfileEditable && data.memoryChoiceRecorded && <p>{t.stopped}</p>}
      {groupIds.map((ids,i)=>ids.some(id=>fields.has(id)) && <fieldset key={i} className={styles.group}><legend>{t.groups[i]}</legend>
        {ids.filter(id=>fields.has(id)).map(id=><div key={id} className={styles.field}>
          <strong>{questions.get(id)}</strong>
          {edit?.id===id && data.ownerProfileEditable ? <>
            <textarea aria-label={questions.get(id)} rows={2} maxLength={id==='preferred_name'?60:400} value={edit.value} disabled={busy} onChange={e=>{setEdit({id,value:e.target.value});setRemoving(false)}}/>
            <button type="button" className={styles.save} disabled={busy || !edit.value.trim() || edit.value.trim()===fields.get(id).value} onClick={()=>saveField(edit.value.trim())}>{t.save}</button>
            <button type="button" className={styles.secondary} disabled={busy} onClick={()=>removing?saveField(null):setRemoving(true)}>{removing?t.confirmRemove:t.remove}</button>
            <button type="button" className={styles.secondary} disabled={busy} onClick={()=>{setEdit(null);setRemoving(false)}}>{t.cancel}</button>
          </> : <><p>{fields.get(id).value}</p>{data.ownerProfileEditable && <button type="button" className={styles.secondary} disabled={busy} aria-label={t.edit+' · '+questions.get(id)} onClick={()=>{setEdit({id,value:fields.get(id).value});setRemoving(false)}}>{t.edit}</button>}</>}
        </div>)}
      </fieldset>)}
      {data.encounters?.length>0 && <details><summary>{t.history} ({data.encounters.length})</summary><ul>
        {data.encounters.map(row=>{
          const session=data.encounter?.id===row.id?data.encounter:data.sessions?.find(item=>item.id===row.id)
          const name=getCoachPersona(row.personaId)?.name?.[lang]||row.personaId
          const origin=row.originPersonaId!==row.personaId?getCoachPersona(row.originPersonaId)?.name?.[lang]:null
          const active=data.encounter?.id===row.id&&session?.phase!=='ended'&&session?.transport==='gemini_live_duplex'
          return <li key={row.id}>{name} · {new Date(row.startedAt).toLocaleString(lang)} · {row.reviewed?t.reviewed:t.draft}
            {origin&&<small> · {progress.startedWith} {origin}</small>}
            {session?.protocol&&!active&&<AcquaintanceProtocol protocol={session.protocol} archiveTemplate={session.archiveTemplate} locale={lang} reviewed={session.reviewed} turns={session.turns}/>}
          </li>
        })}
      </ul></details>}
      <details><summary>{t.permissions}</summary>
      {data.ownerProfileEditable && <p>{t.manual}</p>}
      {data.memoryChoiceRecorded===false && <button type="button" className={styles.secondary} disabled={busy} onClick={()=>write({action:'consent',expectedRevision:data.memoryConsent.revision,values:{memory_enabled:false}})}>{t.disable}</button>}
      <fieldset className={styles.group} disabled={busy}><legend>{t.aiPermissions}</legend>
        {Object.entries(consentLabels).map(([key,label])=><label key={key}><input type="checkbox" checked={consent[key]===true} disabled={key!=='memory_enabled' && !consent.memory_enabled} onChange={e=>changeConsent(key,e.target.checked)}/> {t[label]}</label>)}
        <button type="button" className={styles.secondary} disabled={!consentChanged} onClick={()=>write({action:'consent',expectedRevision:data.memoryConsent.revision,values:Object.fromEntries(Object.keys(consentLabels).map(key=>[key,consent[key]===true]))})}>{t.saveConsent}</button>
      </fieldset></details>
      <button type="button" className={styles.secondary} disabled={busy} onClick={()=>deleting?write({action:'delete',confirmed:true}):setDeleting(true)}>{deleting?t.confirmClear:t.clear}</button>
      {deleting && <button type="button" className={styles.secondary} disabled={busy} onClick={()=>setDeleting(false)}>{t.cancel}</button>}
    </>}
  </div>
}
