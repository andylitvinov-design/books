'use client'
import {useEffect, useRef, useState} from 'react'
import {ACQUAINTANCE_STAGES} from '@/lib/coaching/coach-acquaintance.mjs'
import {supportsPrivateGeminiLiveModel} from '@/lib/coaching/gemini-live-provider.mjs'
import {GeminiLivePcmPlayer} from '@/lib/coaching/gemini-live-transport.mjs'
import {coachingAllowancePresentation} from '@/lib/coaching/coaching-allowance-presentation.mjs'

const copy = {
  en:{start:'Test Gemini Live with sample audio', stop:'Stop test', notice:'This test sends synthetic speech to Google. Your microphone and profile stay private.', running:'Voice test in progress', done:'Voice test complete', cancelled:'Test stopped', error:'Voice test unavailable. You can start in text.', quota:'The Gemini Live Free limit was reached. You can start in text.', busy:'Another Gemini Live Free session is active. You can start in text.', project:'Google project ownership and disabled billing could not be verified. Check the project and its read access.', resume:'Google did not confirm session resumption. You can start in text.', receipt:'Test results', input:'Sample speaker', output:'Coach'},
  ru:{start:'Проверить Gemini Live на примере', stop:'Остановить проверку', notice:'Для проверки Google получит синтезированную речь. Ваш микрофон и профиль останутся приватными.', running:'Идёт голосовая проверка', done:'Голосовая проверка завершена', cancelled:'Проверка остановлена', error:'Голосовая проверка недоступна. Можно начать знакомство текстом.', quota:'Достигнут лимит Gemini Live Free. Можно начать знакомство текстом.', busy:'Уже идёт другая сессия Gemini Live Free. Можно начать знакомство текстом.', project:'Не удалось проверить принадлежность ключа и отключённый биллинг. Проверьте проект Google и права чтения.', resume:'Google не подтвердил восстановление соединения. Можно начать знакомство текстом.', receipt:'Результаты проверки', input:'Тестовая реплика', output:'Коуч'},
  es:{start:'Probar Gemini Live con audio de muestra', stop:'Detener la prueba', notice:'Esta prueba envía voz sintética a Google. Tu micrófono y perfil permanecen privados.', running:'Prueba de voz en curso', done:'Prueba de voz completada', cancelled:'Prueba detenida', error:'La prueba de voz no está disponible. Puedes empezar por texto.', quota:'Se alcanzó el límite de Gemini Live Free. Puedes empezar por texto.', busy:'Ya hay otra sesión de Gemini Live Free activa. Puedes empezar por texto.', project:'No se pudo verificar el proyecto de la clave ni la facturación desactivada. Revisa el proyecto de Google y sus permisos de lectura.', resume:'Google no confirmó la reanudación. Puedes empezar por texto.', receipt:'Resultados de la prueba', input:'Voz de muestra', output:'Coach'},
}

function readPilotReceipt(receipt, completed) {
  if (!supportsPrivateGeminiLiveModel(receipt?.model) || receipt.resumed !== true ||
      completed.length !== ACQUAINTANCE_STAGES.length || !Array.isArray(receipt.stages) ||
      receipt.stages.length !== completed.length) throw Error('INCOMPLETE')
  const stages = receipt.stages.map((row, index) => {
    const observed = completed[index]
    if (row?.stageId !== observed.id || row.outputBytes !== observed.outputBytes ||
        typeof row.interrupted !== 'boolean' || (row.interrupted && !observed.interrupted) ||
        (row.stageId === 'support' && !row.interrupted) ||
        !Number.isSafeInteger(row.latencyMs) || row.latencyMs < 0 || row.latencyMs > 180000) throw Error('INVALID_RECEIPT')
    return {stageId:row.stageId, latencyMs:row.latencyMs, outputBytes:row.outputBytes, interrupted:row.interrupted}
  })
  return {model:receipt.model, resumed:true, stages}
}

// Presentation only: admission and settlement always remain on the server.
function readPilotAllowance(snapshot, accountId, receivedAt, settled = false) {
  if (!coachingAllowancePresentation(snapshot, accountId, 'en') ||
      typeof snapshot.active !== 'boolean' || snapshot.active && !snapshot.busy ||
      (settled ? snapshot.active || snapshot.busy : !snapshot.busy) || !Number.isFinite(receivedAt)) return null
  return {snapshot:{accountId:snapshot.accountId, available:true, remainingSeconds:snapshot.remainingSeconds,
    resetAt:snapshot.resetAt, timezone:snapshot.timezone, busy:snapshot.busy, active:snapshot.active}, receivedAt}
}
function presentPilotAllowance(allowance, accountId, locale, now) {
  if (!allowance || !Number.isFinite(now)) return null
  const {snapshot, receivedAt} = allowance
  const elapsed = snapshot.active ? Math.max(0, Math.floor((now - receivedAt) / 1000)) : 0
  return coachingAllowancePresentation({...snapshot,
    remainingSeconds:Math.max(0, snapshot.remainingSeconds - elapsed)}, accountId, locale)
}

export default function AcquaintanceFreePilot({accountId, locale, personaId, muted, onPreview}) {
  const labels = copy[locale]
  const active = useRef(null)
  const accountRef = useRef(accountId)
  accountRef.current = accountId
  const [allowance, setAllowance] = useState(null)
  const [allowanceNow, setAllowanceNow] = useState(0)
  const allowanceView = presentPilotAllowance(allowance, accountId, locale, allowanceNow)
  const [status, setStatus] = useState('idle')
  const [captions, setCaptions] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const mutedRef = useRef(muted)
  useEffect(() => {
    mutedRef.current = muted
    active.current?.player?.setMuted(muted)
  }, [muted])
  useEffect(() => {
    const attempt = active.current
    active.current = null
    attempt?.controller.abort()
    attempt?.player?.stop()
    setAllowance(null); setCaptions(null); setReceipt(null); setStatus('idle')
  }, [accountId])
  useEffect(() => () => {
    const attempt = active.current
    active.current = null
    attempt?.controller.abort()
    attempt?.player?.stop()
  }, [])

  async function start() {
    if (active.current || accountRef.current !== accountId) return
    const controller = new AbortController()
    const attempt = {controller, player:null, accountId}
    active.current = attempt
    let deadline = null, protocol = null, turns = [], timer, context, reader
    let stage = null, sent = false, resolveDrain, verifiedReceipt, completedSuccessfully = false
    let playbackPhase = 'thinking'
    const completed = []
    const current = () => active.current === attempt && accountRef.current === attempt.accountId
    const adoptAllowance = (snapshot, settled = false) => {
      if (!current()) return
      const now = performance.now()
      setAllowance(readPilotAllowance(snapshot, attempt.accountId, now, settled))
      setAllowanceNow(now)
    }
    const publish = busy => {
      if (current()) {
        setAllowanceNow(performance.now())
        onPreview({accountId, locale, personaId, busy, protocol, turns,
          playbackPhase:busy ? playbackPhase : 'idle',
          remaining:deadline === null ? 180 : Math.max(0, Math.ceil((deadline - performance.now()) / 1000))})
      }
    }
    const setPlaybackPhase = phase => {
      if (!current() || controller.signal.aborted || phase === playbackPhase) return
      playbackPhase = phase
      publish(true)
    }
    const failPlayback = () => { if (current()) { setAllowance(null); setStatus('error'); controller.abort() } }

    try {
      setAllowance(null); setCaptions(null); setReceipt(null); setStatus('running'); publish(true)
      const Audio = window.AudioContext || window.webkitAudioContext
      context = new Audio()
      await context.resume()
      if (!current() || controller.signal.aborted) return
      const player = new GeminiLivePcmPlayer(context, {
        // Only successfully scheduled PCM may put the portrait into speaking.
        // The final onEnd runs after the WebAudio queue has drained.
        onStart:() => setPlaybackPhase('speaking'),
        onEnd:() => { if (!player.playing) { setPlaybackPhase('thinking'); resolveDrain?.() } },
        onError:failPlayback,
      })
      attempt.player = player
      player.setMuted(mutedRef.current)
      const response = await fetch('/api/app/my-coach/acquaintance/free-pilot', {
        method:'POST', credentials:'same-origin', cache:'no-store', signal:controller.signal,
        headers:{'Content-Type':'application/json', 'X-HH-Account-ID':accountId},
        body:JSON.stringify({locale, personaId, syntheticAudioConsent:true}),
      })
      if (!current() || controller.signal.aborted) return
      if (response.status === 429) throw Error('RATE_LIMITED')
      if (!response.ok) {
        const error = await response.json().catch(() => ({}))
        throw Error(['ACQUAINTANCE_FREE_PROJECT_UNVERIFIED','COACHING_FREE_DAILY_LIMIT','COACHING_FREE_DAILY_BUSY'].includes(error.error)?error.error:'UNAVAILABLE')
      }
      if (!response.body) throw Error('UNAVAILABLE')
      reader = response.body.getReader()
      const decoder = new TextDecoder()
      let pending = ''
      for (;;) {
        const {done, value} = await reader.read()
        if (!current() || controller.signal.aborted) return
        if (done) break
        pending += decoder.decode(value, {stream:true})
        const lines = pending.split('\n')
        pending = lines.pop()
        if (pending.length > 2000000) throw Error('INVALID_STREAM')
        for (const line of lines) {
          if (line.length > 2000000 || verifiedReceipt) throw Error('INVALID_STREAM')
          const event = JSON.parse(line)
          if (event.type === 'error') throw Error(event.code)
          if (event.type === 'started') {
            if (sent || !Number.isFinite(event.remainingMs) || event.remainingMs <= 0 || event.remainingMs > 180000) throw Error('INVALID_CLOCK')
            sent = true; deadline = performance.now() + event.remainingMs
            adoptAllowance(event.dailyAllowance)
            timer = setInterval(() => publish(true), 1000)
          } else if(event.type==='clock'){
            if(!sent||!Number.isSafeInteger(event.remainingMs)||event.remainingMs<=0||event.remainingMs>180000)throw Error('INVALID_CLOCK')
            deadline=performance.now()+event.remainingMs
            adoptAllowance(event.dailyAllowance)
            publish(true)
          } else if (!sent) throw Error('INVALID_STREAM')
          else if (event.type === 'stage') {
            if (stage || completed.length >= ACQUAINTANCE_STAGES.length ||
                event.stageId !== ACQUAINTANCE_STAGES[completed.length].id) throw Error('INVALID_STAGE')
            stage = {id:event.stageId, outputBytes:0, interrupted:false}
            protocol = event.protocol || {...(protocol || {stages:[],answers:[]}), activeStageId:stage.id}
            publish(true)
          } else if (event.type === 'complete') {
            if (stage) throw Error('INCOMPLETE')
            verifiedReceipt = readPilotReceipt(event.receipt, completed)
            adoptAllowance(event.dailyAllowance, true)
          } else if (!stage || event.stageId !== stage.id) throw Error('INVALID_STAGE')
          else if (event.type === 'audio') {
            if (event.audio?.mimeType !== 'audio/pcm;rate=24000' || !player.append(event.audio.data)) throw Error('INVALID_AUDIO')
            const data = event.audio.data
            const padding = data.endsWith('==') ? 2 : Number(data.endsWith('='))
            stage.outputBytes += data.length * 3 / 4 - padding
          } else if (event.type === 'interrupted') {
            player.stop()
            setPlaybackPhase('thinking')
            stage.interrupted = true
            stage.outputBytes = 0
          } else if (event.type === 'turn') {
            const {inputTranscript, outputTranscript} = event
            if (stage.outputBytes < 4800 || typeof inputTranscript !== 'string' || !inputTranscript.trim() ||
                typeof outputTranscript !== 'string' || !outputTranscript.trim()) throw Error('INVALID_TURN')
            turns = [...turns, {role:'user',content:inputTranscript}, {role:'assistant',content:outputTranscript}]
            protocol = event.protocol || protocol
            completed.push(stage)
            stage = null
            setCaptions({input:inputTranscript, output:outputTranscript})
            publish(true)
          }
          else throw Error('INVALID_STREAM')
        }
      }
      if (!verifiedReceipt || pending.trim()) throw Error('INCOMPLETE')
      if (player.playing && !controller.signal.aborted) {
        await new Promise((resolve, reject) => {
          const abort = () => { cleanup(); reject(Error('AUDIO_CANCELLED')) }
          const timeout = setTimeout(abort, 61000)
          const cleanup = () => { clearTimeout(timeout); controller.signal.removeEventListener('abort', abort) }
          resolveDrain = () => { cleanup(); resolve() }
          controller.signal.addEventListener('abort', abort, {once:true})
        })
      }
      if (current() && !controller.signal.aborted) { completedSuccessfully = true; setReceipt(verifiedReceipt); setStatus('done') }
    } catch (error) {
      if (current()) setAllowance(null)
      if (current() && !controller.signal.aborted) {
        const known = {RATE_LIMITED:'quota', COACHING_FREE_DAILY_LIMIT:'quota', COACHING_FREE_DAILY_BUSY:'busy', ACQUAINTANCE_FREE_PROJECT_UNVERIFIED:'project', ACQUAINTANCE_FREE_RESUMPTION_UNVERIFIED:'resume'}
        setStatus(Object.hasOwn(known,error.message) ? known[error.message] : 'error')
      }
    } finally {
      clearInterval(timer)
      controller.abort()
      await reader?.cancel().catch(() => {})
      attempt.player?.stop()
      await context?.close().catch(() => {})
      if (current()) {
        if (!completedSuccessfully) setAllowance(null)
        publish(false); active.current = null
      }
    }
  }
  function stop() {
    setAllowance(null)
    active.current?.controller.abort()
    active.current?.player?.stop()
    setStatus('cancelled')
  }
  return <section data-acquaintance-free-pilot>
    <p>{labels.notice}</p>
    <button type="button" onClick={status === 'running' ? stop : start}>{status === 'running' ? labels.stop : labels.start}</button>
    {status !== 'idle' && <span role="status"> {labels[status]}</span>}
    {allowanceView && <p data-acquaintance-free-allowance>
      {allowanceView.label}: <strong>{allowanceView.remaining}</strong>{' · '}
      {allowanceView.reset}: <time dateTime={allowanceView.resetAt}>{allowanceView.resetLabel}</time>
    </p>}
    {receipt && <details><summary>{labels.receipt}</summary><pre>{JSON.stringify(receipt,null,2)}</pre></details>}
    {captions && <dl><dt>{labels.input}</dt><dd>{captions.input}</dd><dt>{labels.output}</dt><dd>{captions.output}</dd></dl>}
  </section>
}
