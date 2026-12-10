// Shared bounded lifecycle for two existing optional same-origin JSON GETs.
// No retries, writes, persistence, invented responses or provider calls.
export function startOptionalDocumentJsonGet(path, onValue, {
  fetchImpl = null,
  xhrFactory = typeof globalThis.XMLHttpRequest === 'function' ? () => new globalThis.XMLHttpRequest() : null,
  setTimer = globalThis.setTimeout,
  clearTimer = globalThis.clearTimeout,
  timeoutMs = 5000,
  lifecycleTarget = globalThis,
} = {}) {
  if (!['/api/test-catalog/stats', '/api/service-enquiries/booking-status'].includes(path)) throw new Error('OPTIONAL_GET_PATH_NOT_ALLOWED')
  const canRead = () => lifecycleTarget.__hhOptionalReadsDeparting !== true && lifecycleTarget.__hhOwnsHistoryEntry?.() !== false
  if (!canRead()) return { done: Promise.resolve(), cancel() {} }
  const privateRead = path === '/api/service-enquiries/booking-status'
  const requestImpl = fetchImpl || (xhrFactory ? (url, options) => readOptionalGetWithXhr(url, options, xhrFactory) : globalThis.fetch)
  const controller = new AbortController()
  let active = true
  const onPageHide = () => cancel()
  const onNavigate = event => { if (event.destination?.sameDocument === false) cancel() }
  const detach = () => {
    lifecycleTarget.removeEventListener?.('beforeunload', onPageHide)
    lifecycleTarget.removeEventListener?.('pagehide', onPageHide)
    lifecycleTarget.navigation?.removeEventListener?.('navigate', onNavigate)
  }
  function cancel() { active = false; clearTimer(timer); detach(); controller.abort() }
  const timer = setTimer(cancel, timeoutMs)
  lifecycleTarget.addEventListener?.('beforeunload', onPageHide, { once: true })
  lifecycleTarget.addEventListener?.('pagehide', onPageHide, { once: true })
  lifecycleTarget.navigation?.addEventListener?.('navigate', onNavigate)
  const done = Promise.resolve().then(() => !active || !canRead() ? null : requestImpl(path, {
    credentials: 'same-origin', signal: controller.signal, ...(privateRead ? { cache: 'no-store' } : {}),
  })).then(response => {
    if (!response) return null
    if (!response.ok) {
      // Headers resolve fetch before its body is finished. Explicitly release
      // an unused error response instead of clearing its only abort deadline.
      active = false
      controller.abort()
      return null
    }
    return response.json()
  }).then(value => {
    if (active && canRead() && value !== null && typeof value === 'object') onValue(value)
  }).catch(() => {}).finally(() => { clearTimer(timer); detach() })
  return {
    done,
    cancel,
  }
}

// WebKit can report a document-teardown fetch as an uncaught access-control
// diagnostic even when its rejection is handled. XHR gives this optional GET
// an explicit abort lifecycle. Keep the same origin, deadline and unknown state.
export function readOptionalGetWithXhr(url, { signal, cache }, xhrFactory) {
  return new Promise(resolve => {
    if (signal.aborted) { resolve(null); return }
    const xhr = xhrFactory()
    let settled = false
    const finish = value => {
      if (settled) return
      settled = true
      signal.removeEventListener('abort', abort)
      xhr.onload = xhr.onerror = xhr.onabort = xhr.ontimeout = xhr.onreadystatechange = null
      resolve(value)
    }
    const abort = () => { finish(null); xhr.abort() }
    signal.addEventListener('abort', abort, { once: true })
    xhr.onload = () => {
      const ok = xhr.status >= 200 && xhr.status < 300
      const body = xhr.responseText
      finish({ ok, json: async () => JSON.parse(body) })
    }
    xhr.onerror = xhr.onabort = xhr.ontimeout = () => finish(null)
    xhr.onreadystatechange = () => {
      if (xhr.readyState === 2 && xhr.status && (xhr.status < 200 || xhr.status >= 300)) {
        finish({ ok: false })
        xhr.abort()
      }
    }
    try {
      xhr.open('GET', url, true)
      if (cache === 'no-store') xhr.setRequestHeader('Cache-Control', 'no-store')
      xhr.send()
    }
    catch { finish(null) }
  })
}

// Only the server's signed-cookie proof may restore a booking.
export function startBookingStatusRequest(onStatus, options) {
  return startOptionalDocumentJsonGet('/api/service-enquiries/booking-status', onStatus, options)
}
