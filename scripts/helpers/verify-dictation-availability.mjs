import assert from 'node:assert/strict'
import {geminiCoachTtsConfig} from '../../lib/coaching/gemini-coach-tts.mjs'
import {googleChirpConfig} from '../../lib/coaching/my-coach-google-chirp.mjs'
import {myCoachFishConfig} from '../../lib/coaching/my-coach-fish-voice.mjs'

const resourceUnavailable = 'Failed to load resource: the server responded with a status of 503 (Service Unavailable)'
const accountReads = new Set(['/api/app/session', '/api/app/messages/my-orders'])

// The isolated RU dictation journey exercises the real chat without configured
// private accounts or speech providers. Match each browser error to its response.
export async function observeLocalDictationAvailability(page, origin, env = process.env) {
  const verified = []
  const noDatabase = !env.HH_APP_DATABASE_URL && !env.HH_APP_SUPABASE_URL
  const noSpeech = !googleChirpConfig(env) && !geminiCoachTtsConfig(env, 'gemini_tts_free') && !myCoachFishConfig(env)
  await page.route(url => url.origin === origin && !url.search &&
    (accountReads.has(url.pathname) || url.pathname === '/api/ali/voice/ru/alex'), async route => {
    const request = route.request()
    const url = new URL(request.url())
    const accountRead = noDatabase && request.method() === 'GET' && accountReads.has(url.pathname)
    const speechProbe = noSpeech && request.method() === 'HEAD' && url.pathname === '/api/ali/voice/ru/alex'
    if (!accountRead && !speechProbe) return route.continue()
    // The chat leaves a failed session body unread. Inspect the real upstream
    // response before forwarding it so both browser engines see the same result.
    const response = await route.fetch({maxRedirects: 0})
    if (response.status() === 503) {
      const unavailable = accountRead
        ? (await response.json().catch(() => null))?.error === 'APP_UNAVAILABLE'
        : /(?:^|,)\s*no-store\s*(?:,|$)/i.test(response.headers()['cache-control'] || '')
      if (unavailable) verified.push(url.href)
    }
    await route.fulfill({response})
  })
  return (errors, label) => {
    const matches = [...verified]
    const unexpected = errors.filter(error => {
      const index = error.text === resourceUnavailable ? matches.indexOf(error.url) : -1
      if (index < 0) return true
      matches.splice(index, 1)
      return false
    })
    assert.deepEqual(unexpected, [], label + ': unexpected chat browser errors')
  }
}
