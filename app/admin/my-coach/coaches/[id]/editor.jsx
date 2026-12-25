'use client'

import Link from 'next/link'
import {startTransition, useActionState, useRef, useState} from 'react'
import {COACH_SKILL_CATALOG, COACH_SKILL_GROUPS, COACH_SKILL_KEYS, coachSkillMeaning} from '@/lib/coaching/coach-skill-catalog.mjs'
import {
  COACH_CHARACTER_V4_FIELDS, COACH_MODULE_COMPACT_LISTS, COACH_MODULE_LOCALES,
  COACH_MODULE_METHODS, COACH_MODULE_PASSPORT_FIELDS, COACH_MODULE_PERSONA_FIELDS, COACH_MODULE_PROMPT_STAGES,
} from '@/lib/coaching/coach-modules/passport-contract.mjs'
import {submitCoachStudioDraft, submitCoachStudioPhoto} from '../actions'
import styles from '../studio.module.css'
import ReleasePanel from './release-panel'
import {submitStudioForm, studioMutationReceipt, createStudioDraftEdits} from '@/lib/coaching/studio-submit-lock.mjs'

const titles = {
  name: 'Имя', role: 'Роль', description: 'Описание', approach: 'Подход', suitable: 'Кому подходит',
  opening: 'Приветствие', archetype: 'Архетип', style: 'Стиль разговора', workStyle: 'Стиль работы',
  mission: 'Миссия', emotionalTone: 'Эмоциональный тон', signatureQuestion: 'Фирменный вопрос',
  guardrail: 'Границы', philosophy: 'Философия', values: 'Ценности', relationshipRole: 'Роль в отношениях',
  expression: 'Самовыражение', character: 'Характер', quote: 'Цитата', tags: 'Тег', focus: 'Фокус',
  features: 'Особенность', goal: 'Цель', reality: 'Текущая ситуация', resources: 'Ресурсы',
  options: 'Варианты', action: 'Действие',
}
const errors = {
  forbidden: 'Для сохранения требуется действующая сессия администратора.',
  not_found: 'Черновик недоступен.',
  unavailable: 'Хранилище черновиков недоступно. Текст остаётся в форме.',
  check_unconfirmed: 'Не удалось проверить паспорт. Текст остаётся в форме. Повторите проверку.',
  save_unconfirmed: 'Подтверждение сохранения не пришло. Текст остаётся в форме.',
  slug_used: 'Этот ID уже занят.',
  invalid_photo: 'Загрузите один файл JPEG, PNG или WebP до 850 КБ. Изображение должно быть читаемым.',
  invalid_photo_fields: 'Заполните описания изображения, укажите происхождение и подтвердите права.',
  photo_rate: 'Лимит загрузок исчерпан. Повторите через час.',
}
const inputErrors = {
  INVALID_IDENTITY: 'Проверьте ID. Допустимы строчные латинские буквы, цифры и дефис.',
  INVALID_FIELD: 'Проверьте длину и формат текста.',
  INVALID_SCORE: 'Для параметров характера выберите целое число от 1 до 10.',
  INVALID_VOICE: 'Сохранённый голос сейчас недоступен. Выберите доступный голос или явно очистите выбор; без этого черновик не изменён.',
  TOO_LARGE: 'Черновик превышает допустимый объём.',
}

function TextFields({keys, prefix, locale, draft, previewChange}) {
  return keys.map(key => <label key={key}>{titles[key]}
    <textarea name={prefix + '.' + (prefix === 'prompts' ? locale + '.' + key : key + '.' + locale)}
      maxLength={2000} rows={key === 'name' || key === 'role' ? 1 : 2}
      defaultValue={draft?.[key] ?? ''} onChange={previewChange ? event => previewChange(key, event.target.value) : undefined}/>
  </label>)
}

function studioVoiceChoiceView(name,options) {
  const selected=options.find(item=>item.name===name)
  return {selected,unavailable:Boolean(name&&!selected),disabled:!name&&!options.length}
}
function VoiceChoice({locale, options, initial}) {
  const [name,setName] = useState(initial || '')
  const [failed,setFailed] = useState(false)
  const {selected,unavailable,disabled}=studioVoiceChoiceView(name,options)
  return <div>
    <label>Голос для пробы · {locale.toUpperCase()}
      <select name={'candidate.'+locale} value={name} disabled={disabled}
        onChange={event=>{setName(event.target.value); setFailed(false)}}>
        <option value="">{unavailable ? 'Очистить выбор' : options.length ? 'Выберите голос' : 'Нет доступных голосов'}</option>
        {unavailable && <option value={name}>{name} · Сейчас недоступен</option>}
        {options.map(item=><option key={item.name} value={item.name}>{item.name} · {item.reference}</option>)}
      </select>
    </label>
    {unavailable && <p role="status">Прежний выбор сохранён на форме, но не допущен к пробе. Для сохранения выберите доступный голос или явно очистите выбор.</p>}
    {selected && <>
      <p>{selected.register} · Запись приветствия {selected.reference}</p>
      <audio key={selected.sample} aria-label={'Пример '+name} controls preload="none"
        style={{maxWidth:'100%'}} src={selected.sample} onError={()=>setFailed(true)}/>
      {failed && <p role="status">Архивная запись недоступна.</p>}
    </>}
  </div>
}

export default function Editor({initial, voices = {}, releases = [], cardsApproved, operationId, copiedSettings=false}) {
  // A single synchronous lock protects all three revision-mutating forms.
  const mutation = useRef(false)
  const edits = useRef(null)
  if (!edits.current) edits.current = createStudioDraftEdits()
  const submittedEdits = useRef(null)
  const [dirty, setDirty] = useState(false)
  const [lastSaved, setLastSaved] = useState(initial)
  const [locale, setLocale] = useState('ru')
  const [width, setWidth] = useState(390)
  const [filter, setFilter] = useState('')
  const [preview, setPreview] = useState({})
  const [state, submit, pending] = useActionState(async (previous, form) => {
    try {
      let result
      try {
        result = await submitCoachStudioDraft(previous, form)
      } catch {
        return {status: form.get('intent') === 'check' ? 'check_unconfirmed' : 'save_unconfirmed'}
      }
      if (!result?.status || result.status === 'saved' && !studioMutationReceipt(result, form, 'draft')) return {status: form.get('intent') === 'check' ? 'check_unconfirmed' : 'save_unconfirmed'}
      if (result.status === 'saved') {
        setLastSaved(result.draft)
        setDirty(edits.current.confirm(submittedEdits.current))
        if (initial.revision === 0) window.history.replaceState(null, '', '/admin/my-coach/coaches/' + result.draft.id)
      }
      return result
    } finally {
      mutation.current = false
    }
  }, null)
  const [photoState, upload, uploading] = useActionState(async (previous, form) => {
    try {
      const result = await submitCoachStudioPhoto(previous, form)
      if (!result?.status || result.status === 'photo_saved' && !studioMutationReceipt(result, form, 'photo')) return {status:'photo_unconfirmed'}
      if (result.status === 'photo_saved') setLastSaved(result.draft)
      return result
    } catch {
      // A transport error may follow a committed upload. Do not retry or
      // advance the local revision; let the owner inspect the saved draft.
      return {status:'photo_unconfirmed'}
    } finally {
      mutation.current = false
    }
  }, null)
  const [releasing, setReleasing] = useState(false)
  const busy = pending || uploading || releasing
  const auditionLocked = dirty || busy
  const photo = lastSaved.media
  const content = initial.content?.publicContent
  const previewText = key => preview[locale]?.[key] ?? content?.persona?.[key]?.[locale] ?? content?.compact?.[key]?.[locale]
  const matches = key => [key, COACH_SKILL_CATALOG[key].group, ...Object.values(COACH_SKILL_CATALOG[key].labels)]
    .some(value => value.toLowerCase().includes(filter.trim().toLowerCase()))

  return <main className={styles.page} data-hh-design="holistic-light">
    <p><Link href="/admin/my-coach/coaches">My Coach / Коучи</Link></p>
    <h1>{lastSaved.revision ? 'Черновик коуча' : 'Новый коуч'}</h1>
    {copiedSettings && !lastSaved.revision && <p role="status">Настройки скопированы в новый черновик. Имя, ID, фото, голос и допуски нужно задать заново.</p>}
    <p aria-live="polite">{lastSaved.revision ? 'Сохранена ревизия ' + lastSaved.revision : 'Черновик ещё не сохранён'}{dirty && ' · Есть несохранённые правки'}</p>
    <form onChange={event => {if (event.target.name && event.target.type !== 'hidden') {edits.current.changed(); setDirty(true)}}}
      onSubmit={event => {
        if (!busy && !mutation.current) submittedEdits.current = edits.current.snapshot()
        return submitStudioForm(event, mutation, busy, submit, startTransition)
      }} className={styles.editor}>
      <input type="hidden" name="id" value={lastSaved.id}/>
      <input type="hidden" name="revision" value={lastSaved.revision}/>
      <div className={styles.sections}>
        <section className={styles.panel}>
          <details>
            <summary>Голос · выбрать и прослушать</summary>
            <p>Записи других коучей помогают выбрать тембр. Выбор сохранится с черновиком. Для живой сессии требуется отдельная проверка.</p>
            {COACH_MODULE_LOCALES.map(item=><VoiceChoice key={item} locale={item}
              options={voices[item] ?? []} initial={initial.content?.voiceCandidates?.[item]}/>)}
          </details>
          <label>Постоянный ID
            <input name="slug" defaultValue={initial.slug} readOnly={lastSaved.revision > 0}
              required pattern="[a-z][a-z0-9-]{1,63}" maxLength={64} spellCheck={false} autoCapitalize="none"/>
          </label>
          <fieldset className={styles.options}>
            <legend>Язык формы и превью</legend>
            {COACH_MODULE_LOCALES.map(item => <button type="button" key={item} aria-pressed={locale === item}
              onClick={() => setLocale(item)}>{item.toUpperCase()}</button>)}
          </fieldset>
          {COACH_MODULE_LOCALES.map(item => {
            const change = (key, value) => setPreview(previous => ({...previous, [item]: {...previous[item], [key]: value}}))
            const localized = (keys, source) => Object.fromEntries(keys.map(key => [key, source?.[key]?.[item]]))
            const character = Object.fromEntries(COACH_CHARACTER_V4_FIELDS.map((key, index) =>
              [key, content?.characterV4?.[index]?.[['en', 'ru', 'es'].indexOf(item)]]))
            return <div hidden={locale !== item} key={item} lang={item}>
              <details open><summary>Карточка</summary>
                <TextFields keys={COACH_MODULE_PERSONA_FIELDS} prefix="persona" locale={item}
                  draft={localized(COACH_MODULE_PERSONA_FIELDS, content?.persona)} previewChange={change}/>
                <TextFields keys={['character', 'quote']} prefix="compact" locale={item}
                  draft={localized(['character', 'quote'], content?.compact)} previewChange={change}/>
                <TextFields keys={COACH_MODULE_COMPACT_LISTS} prefix="compact" locale={item}
                  draft={Object.fromEntries(COACH_MODULE_COMPACT_LISTS.map(key => [key, content?.compact?.[key]?.[0]?.[item]]))}/>
              </details>
              <details><summary>Паспорт</summary>
                <TextFields keys={COACH_MODULE_PASSPORT_FIELDS} prefix="passport" locale={item}
                  draft={localized(COACH_MODULE_PASSPORT_FIELDS, content?.passport)}/>
                <TextFields keys={COACH_CHARACTER_V4_FIELDS} prefix="characterV4" locale={item} draft={character}/>
              </details>
              <details><summary>Реплики по этапам</summary>
                <TextFields keys={COACH_MODULE_PROMPT_STAGES} prefix="prompts" locale={item} draft={content?.persona?.prompts?.[item]}/>
              </details>
            </div>
          })}
        </section>
        <fieldset className={styles.panel}>
          <legend>Методы</legend>
          {COACH_MODULE_METHODS.map(method => <label key={method} className={styles.checkbox}>
            <input type="checkbox" name={'method.' + method} defaultChecked={content?.persona?.methods?.includes(method)}/>{method}
          </label>)}
        </fieldset>
        <section className={styles.panel}>
          <h2>49 параметров характера</h2>
          <label>Найти параметр<input type="search" value={filter} onChange={event => setFilter(event.target.value)}/></label>
          {COACH_SKILL_GROUPS.map(group => {
            const keys = COACH_SKILL_KEYS.filter(key => COACH_SKILL_CATALOG[key].group === group)
            return <details key={group} hidden={!keys.some(matches)} open={filter.trim() ? true : undefined}>
              <summary>{group}</summary>
              {keys.map(key => {
                const definition = COACH_SKILL_CATALOG[key]
                return <label hidden={!matches(key)} key={key}>
                  {definition.labels[locale]}
                  <small>{definition.description[locale]}</small>
                  <small lang="en">1 · {coachSkillMeaning(key, 1).instruction}</small>
                  <small lang="en">10 · {coachSkillMeaning(key, 10).instruction}</small>
                  <select name={'skill.' + key} defaultValue={initial.content?.skillScores?.[key] ?? ''}>
                    <option value="">Оценка не задана</option>
                    {Array.from({length: 10}, (_, index) => <option key={index + 1}>{index + 1}</option>)}
                  </select>
                </label>
              })}
            </details>
          })}
        </section>
      </div>
      <aside className={styles.panel}>
        <h2>Мобильное превью</h2>
        <label>Ширина <select value={width} onChange={event => setWidth(Number(event.target.value))}>
          {[320, 390, 430].map(size => <option key={size} value={size}>{size} px</option>)}
        </select></label>
        <article className={styles.preview} style={{width}} lang={locale}>
          {photo && <div className={styles.images}>
            {['card', 'portrait'].map(variant => <figure key={variant}>
              <img src={'/admin/my-coach/coaches/' + lastSaved.id + '/photo?variant=' + variant + '&version=' + photo.version}
                width={variant === 'card' ? 224 : 600} height={variant === 'card' ? 224 : 800}
                alt={photo.alt[locale]}/>
              <figcaption>{variant === 'card' ? 'Карточка' : 'Портрет'}</figcaption>
            </figure>)}
          </div>}
          <h3>{previewText('name') || '—'}</h3>
          <p>{previewText('role')}</p><p>{previewText('description')}</p><p>{previewText('approach')}</p>
          <p>{previewText('suitable')}</p><p>{previewText('quote')}</p><p>{previewText('opening')}</p>
        </article>
      </aside>
      <section className={styles.panel}>
        <div className={styles.options}>
          <button type="submit" name="intent" value="save" className={styles.primary} disabled={busy}>Сохранить</button>
          <button type="submit" name="intent" value="check" disabled={busy}>Проверить паспорт</button>
        </div>
        <div aria-live="polite">
          {pending && <p>Выполняется…</p>}
          {state?.status === 'saved' && <p>Черновик сохранён.</p>}
          {state?.status === 'invalid' && <p>{inputErrors[state.reason] ?? 'Проверьте заполненные поля.'}</p>}
          {errors[state?.status] && <p>{errors[state.status]}</p>}
          {state?.status === 'checked' && <p>
            {state.checks.passportComplete ? 'Тексты заполнены.' : 'Заполните все обязательные тексты и выберите метод.'}{' '}
            {state.checks.scoresComplete ? 'Заданы все 49 оценок.' : 'Оценок осталось: ' + state.checks.missingSkills.length + '.'}
          </p>}
          {state?.status === 'save_unconfirmed' && <p>
            <Link href={'/admin/my-coach/coaches/' + lastSaved.id} target="_blank" rel="noopener">
              Проверить сохранённый черновик в новой вкладке
            </Link>
          </p>}
          {state?.status === 'conflict' && <div>
            <p>Сохранена более новая ревизия {state.draft.revision}. Ваши правки остаются в этой форме.</p>
            <Link href={'/admin/my-coach/coaches/' + initial.id} target="_blank" rel="noopener">Открыть сохранённую ревизию в новой вкладке</Link>
          </div>}
        </div>
      </section>
    </form>
    {lastSaved.revision > 0 && <form action={upload} onSubmit={event => submitStudioForm(event, mutation, busy, upload, startTransition)} className={styles.panel}>
      <h2>Фото коуча</h2>
      <input type="hidden" name="id" value={lastSaved.id}/>
      <input type="hidden" name="revision" value={lastSaved.revision}/>
      <label>JPEG, PNG или WebP до 850 КБ
        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required/>
      </label>
      <label>Происхождение
        <select name="origin" required defaultValue={photo?.origin ?? ''}>
          <option value="">Выберите</option>
          <option value="fictional">Вымышленный персонаж</option>
          <option value="licensed">Лицо с разрешением на использование</option>
        </select>
      </label>
      {COACH_MODULE_LOCALES.map(item => <label key={item}>Описание изображения · {item.toUpperCase()}
        <input name={'alt.' + item} lang={item} maxLength={240} required defaultValue={photo?.alt[item] ?? ''}/>
      </label>)}
      <label>Точка фокуса по горизонтали (%)
        <input name="focusX" type="number" min="0" max="100" step="1" required defaultValue={Math.round((photo?.focus.x ?? .5) * 100)}/>
      </label>
      <label>Точка фокуса по вертикали (%)
        <input name="focusY" type="number" min="0" max="100" step="1" required defaultValue={Math.round((photo?.focus.y ?? .5) * 100)}/>
      </label>
      <label className={styles.checkbox}>
        <input type="checkbox" name="rights" required/>Подтверждаю права на использование фото в My Coach
      </label>
      <button className={styles.primary} type="submit" disabled={busy}>Загрузить фото</button>
      <div aria-live="polite">
        {uploading && <p>Подготавливаем два кадра…</p>}
        {photoState?.status === 'photo_saved' && <p>Фото сохранено. Оба кадра доступны в превью.</p>}
        {photoState?.status === 'conflict' && <p>Черновик уже изменился. <Link
          href={'/admin/my-coach/coaches/' + lastSaved.id} target="_blank" rel="noopener">Открыть ревизию {photoState.revision}</Link></p>}
        {photoState?.status === 'photo_unconfirmed' && <p role="alert">Результат загрузки фото не подтверждён. Текущие правки сохранены на экране. Перед повторной загрузкой <Link href={'/admin/my-coach/coaches/' + lastSaved.id} target="_blank" rel="noopener">проверьте сохранённый черновик в другой вкладке</Link>.</p>}
        {errors[photoState?.status] && <p>{errors[photoState.status]}</p>}
      </div>
    </form>}
    {lastSaved.revision > 0 && <section className={styles.panel}>
      <h2>Живая проба сохранённой ревизии {lastSaved.revision}</h2>
      {dirty && <p role="status">Сохраните изменения, чтобы проба использовала новый голос и стиль.</p>}
      <ul>{Object.entries(lastSaved.auditions ?? {}).map(([lang, {choice, reason}]) => <li key={lang}>
        {lang.toUpperCase()} · {choice && !auditionLocked ? <a href={'/admin/my-coach/coaches/audition?' +
          new URLSearchParams({draft: lastSaved.id, revision: String(lastSaved.revision), lang})}
          target="_blank" rel="noopener noreferrer" onClick={event=>{if (mutation.current || edits.current.dirty() || busy) event.preventDefault()}}>{'Открыть пробу: ' + choice.voiceName}</a> : choice ? <span>{choice.voiceName} · {dirty ? 'Сохраните правки' : 'Дождитесь сохранения'}</span> : {
          voice_required: 'Выберите голос и сохраните черновик.',
          photo_required: 'Загрузите фото и подтвердите права.',
          passport_required: 'Заполните паспорт и все 49 оценок.',
          language_unsupported: 'Этот язык недоступен в закрытом режиме Gemini Live.',
        }[reason]}
      </li>)}</ul>
    </section>}
    {lastSaved.revision > 0 && <ReleasePanel draft={lastSaved} releases={releases} enabled={cardsApproved}
      operationId={operationId} mutation={mutation} busy={pending || uploading} dirty={dirty} edits={edits} onBusy={setReleasing} onDraft={setLastSaved}/>}
  </main>
}
