// Presentation helpers only. The verified account API owns the balance.
export function formatHeaderCredits(amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) return '—'
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')
}
export function headerCreditPercentage(amount, capacity) {
  if (!Number.isSafeInteger(amount) || amount < 0 ||
      !Number.isSafeInteger(capacity) || capacity <= 0) return null
  return Math.min(100, Math.max(0, Math.round(amount / capacity * 100)))
}

// Only the compact catalog header hides the readout. Check native <details>
// on mount as a visitor can open it before React has finished hydrating.
export function watchHeaderCreditVisibility(browser, details, compactOnMobile, refresh, hide) {
  const compact = compactOnMobile && browser.matchMedia?.('(max-width: 540px)')
  const shown = () => !compact?.matches || !!details?.open
  let visible = shown()
  const sync = () => {
    const next = shown()
    if (next === visible) return
    visible = next
    if (visible) refresh()
    else hide()
  }
  const changed = () => { if (shown()) refresh() }
  const focus = () => { if (browser.document.visibilityState === 'visible') changed() }
  if (visible) refresh()
  if (compact) {
    details?.addEventListener('toggle', sync)
    if (compact.addEventListener) compact.addEventListener('change', sync)
    else compact.addListener?.(sync)
  }
  browser.addEventListener('focus', focus)
  browser.addEventListener('hh:video-credits-changed', changed)
  return () => {
    if (compact) {
      details?.removeEventListener('toggle', sync)
      if (compact.removeEventListener) compact.removeEventListener('change', sync)
      else compact.removeListener?.(sync)
    }
    browser.removeEventListener('focus', focus)
    browser.removeEventListener('hh:video-credits-changed', changed)
  }
}
