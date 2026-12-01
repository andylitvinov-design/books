'use client'
import {useEffect, useRef, useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {myCoachProtocolPdfOptions} from '@/lib/personal-coaching/session-protocol.mjs'
import CoachArchiveTranscript from './coach-archive-transcript'

const copy = {
  en: {open:'Open this session’s private report',erased:'The saved session is no longer available.',empty:'You have not saved a reviewed dialogue for this lesson yet.',error:'Could not verify this purchase and session.',you:'You',coach:'Coach'},
  ru: {open:'Открыть личный отчёт этой сессии',erased:'Сохранённая сессия больше недоступна.',empty:'Вы ещё не сохранили проверенный диалог для этого урока.',error:'Не удалось подтвердить покупку и сессию.',you:'Вы',coach:'Коуч'},
  es: {open:'Abrir el informe privado de esta sesión',erased:'La sesión guardada ya no está disponible.',empty:'Todavía no has guardado un diálogo revisado para esta lección.',error:'No se pudieron verificar la compra y la sesión.',you:'Tú',coach:'Coach'}
}
export default function BusinessCourseResult({accountId, runId, lesson, locale}) {
  const t = copy[locale] || copy.en
  const [result, setResult] = useState(null)
  const [state, setState] = useState('idle')
  const inflight = useRef(null)
  useEffect(() => () => inflight.current?.abort(), [])
  async function load() {
    if (inflight.current) return
    const request = new AbortController()
    inflight.current = request
    setState('loading')
    try {
      const query = new URLSearchParams({run:runId, lesson:String(lesson), view:'report'})
      const data = await appFetch('business-course/lesson?' + query, null, 'GET', {accountId,signal:request.signal})
      if (request.signal.aborted) return
      if (data.accountId !== accountId || data.binding?.runId !== runId || data.binding?.lesson !== lesson ||
          (data.protocol !== null && data.protocol?.id !== data.binding.protocolId)) throw Error('BUSINESS_RESULT_MISMATCH')
      setResult(data.protocol ? {protocol:data.protocol, overview:myCoachProtocolPdfOptions(data.protocol, {locale,documentKind:'protocol',template:data.protocol.template}).protocolOverview} : null)
      setState(data.closed && !data.protocol ? 'erased' : 'ready')
    } catch {
      if (!request.signal.aborted) { setResult(null); setState('error') }
    } finally { inflight.current = null }
  }
  return <section><button type="button" disabled={state === 'loading'} onClick={load}>{t.open}</button>
    {state === 'erased' && <p role="status">{t.erased}</p>}
    {state === 'error' && <p role="alert">{t.error}</p>}
    {state === 'ready' && (result ? <><p style={{whiteSpace:'pre-wrap'}}>{result.overview}</p><CoachArchiveTranscript protocol={result.protocol} locale={locale} you={t.you} coach={t.coach}/></> : <p role="status">{t.empty}</p>)}
  </section>
}
