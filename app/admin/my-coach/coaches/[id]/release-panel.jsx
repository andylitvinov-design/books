'use client'

import Link from 'next/link'
import {startTransition, useActionState, useState} from 'react'
import {submitCoachStudioRelease} from '../actions'
import {submitStudioForm, studioMutationReceipt, studioReleaseIntentAllowed} from '@/lib/coaching/studio-submit-lock.mjs'
import {COACH_MODULE_LOCALES} from '@/lib/coaching/coach-modules/passport-contract.mjs'
import styles from '../studio.module.css'

const messages = {
  reviewed: 'Сохранённая ревизия прошла проверку карточки.',
  released: 'Указатель опубликованной карточки обновлён.',
  forbidden: 'Для выпуска требуется действующая сессия владельца.',
  not_found: 'Черновик недоступен.',
  invalid_release: 'Проверьте выбранную версию и подтвердите выпуск карточки.',
  cards_held: 'Выпуск карточек в этой среде ещё не допущен.',
  review_required: 'Сначала проверьте сохранённую ревизию и права на фото.',
  conflict: 'Версия изменилась. Откройте актуальную запись перед выпуском.',
  unavailable: 'Хранилище недоступно. Проверьте историю, прежде чем повторить выпуск.',
  unconfirmed: 'Результат действия не подтверждён. Откройте карточку в другой вкладке и проверьте историю. Текущая форма и правки сохранены на экране.',
  slug_used: 'Этот ID уже занят действующим коучем.',
}
const actionLabels = {publish: 'Публикация', rollback: 'Откат', unpublish: 'Снятие'}
const timeFormat = new Intl.DateTimeFormat('ru', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC'})

export default function ReleasePanel({draft, releases, enabled, operationId, mutation, busy, dirty=false, edits, onBusy, onDraft}) {
  const [operation, setOperation] = useState(operationId)
  const [history, setHistory] = useState(releases)
  const [state, submit, pending] = useActionState(async (previous, form) => {
    onBusy(true)
    try {
      const result = await submitCoachStudioRelease(previous, form)
      if (!result?.status || ['reviewed','released'].includes(result.status) && !studioMutationReceipt(result, form, 'release')) return {status:'unconfirmed'}
      if (['reviewed','released'].includes(result.status)) onDraft(result.draft)
      if (result.status === 'released') {
        if (result.entry) setHistory(current => [result.entry, ...current])
        setOperation(crypto.randomUUID())
      }
      return result
    } catch {
      // The server may have committed before a response was lost. Keep the
      // operation ID and editor state until a confirmed receipt is returned.
      return {status:'unconfirmed'}
    } finally {
      mutation.current = false
      onBusy(false)
    }
  }, null)
  const current = draft.active_version
  const reviewed = draft.reviewed_revision === draft.revision
  const prior = [...new Set(history.flatMap(entry => [entry.old_version, entry.new_version]).filter(
    version => version && version !== current,
  ))].sort((a, b) => b - a)
  return <form className={styles.panel} onSubmit={event => {
    if (!studioReleaseIntentAllowed(edits?.current?.dirty() ?? dirty, event.nativeEvent?.submitter?.value)) {event.preventDefault(); return false}
    return submitStudioForm(event, mutation, busy || pending, submit, startTransition)
  }}>
    <h2>Публикация карточки</h2>
    {dirty && <p role="status">Сначала сохраните правки выше. Проверка и публикация доступны только для сохранённой версии.</p>}
    <p>Достаточно фото с подтверждёнными правами; видео не нужно. Этот выпуск не включает живой голос.</p>
    {enabled && current && <p><Link href={'/ru/my-coach/studio/' + encodeURIComponent(draft.slug)} prefetch={false}>Открыть опубликованную карточку</Link></p>}
    <p>{current ? 'Опубликована версия ' + current : 'Карточка сейчас скрыта'}. {reviewed ? 'Ревизия ' + draft.revision + ' проверена.' : 'Текущий черновик ждёт проверки.'}</p>
    <ul aria-label="Допуски голоса">
      {COACH_MODULE_LOCALES.map(locale => <li key={locale}>{locale.toUpperCase()} · {draft.content?.voiceCandidates?.[locale] ? draft.content.voiceCandidates[locale] + ' · Публичный голос не допущен' : 'Голос не выбран'}</li>)}
    </ul>
    <h3>Сценарии</h3>
    <p>Для этого коуча нет подключённых сценариев. Для запуска нужна привязка коуча к точной зарегистрированной версии протокола.</p>
    <p><Link href="/admin/my-coach/scenarios">Редактор и регистрация сценариев</Link></p>
    {!enabled && <p>{messages.cards_held}</p>}
    <input type="hidden" name="id" value={draft.id}/>
    <input type="hidden" name="revision" value={draft.revision}/>
    <input type="hidden" name="activeVersion" value={current ?? 0}/>
    <input type="hidden" name="operationId" value={operation}/>
    <label className={styles.checkbox}>
      <input type="checkbox" name="cardOnly"/>Подтверждаю права на портрет и выпуск только карточки на трёх языках
    </label>
    {prior.length > 0 && <label>Версия для отката
      <select name="targetVersion"><option value="">Выберите версию</option>
        {prior.map(version => <option key={version}>{version}</option>)}
      </select>
    </label>}
    <div className={styles.options}>
      <button type="submit" name="intent" value="review" disabled={busy || pending || dirty}>Проверить сохранённую ревизию</button>
      <button type="submit" name="intent" value="publish" className={styles.primary}
        disabled={busy || pending || dirty || !enabled || !reviewed || current === draft.revision}>Опубликовать карточку</button>
      {prior.length > 0 && <button type="submit" name="intent" value="rollback" disabled={busy || pending || !enabled}>Откатить</button>}
      {current && <button type="submit" name="intent" value="unpublish" disabled={busy || pending}>Снять карточку</button>}
    </div>
    <div aria-live="polite">
      {pending && <p>Выполняется…</p>}
      {messages[state?.status] && <p>{messages[state.status]}</p>}
      {state?.status === 'review_incomplete' && <ul>
        {!state.checks.passportComplete && <li>Заполните обязательные тексты, реплики и методы.</li>}
        {!state.checks.scoresComplete && <li>Заполните все 49 оценок характера.</li>}
        {!state.checks.photoReady && <li>Загрузите фото и подтвердите права.</li>}
      </ul>}
    </div>
    {history.length > 0 && <details>
      <summary>История выпуска</summary>
      <ul>{history.map((entry, index) =>
        <li key={entry.created_at + ':' + index}>{actionLabels[entry.action]} · {entry.old_version ?? '—'} → {entry.new_version ?? '—'} · {timeFormat.format(new Date(entry.created_at))} UTC</li>,
      )}</ul>
    </details>}
  </form>
}
