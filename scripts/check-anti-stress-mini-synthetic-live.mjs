import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {runAntiStressMiniSyntheticDuplex, runAntiStressMiniSyntheticLive, runAntiStressMiniSyntheticSession} from '../lib/coaching/anti-stress-mini-free-live.mjs'

const [country, locale, personaId, stageId, ...extra] = process.argv.slice(2)
if (!stageId || extra.length) {
  console.error('Usage: node scripts/check-anti-stress-mini-synthetic-live.mjs COUNTRY LOCALE COACH STAGE|session|duplex')
  process.exitCode = 2
} else {
  try {
    const options = {
      getAccessToken: async ({signal}) => {
        const {stdout} = await promisify(execFile)('gcloud', ['auth', 'print-access-token', '--quiet'], {signal})
        return stdout.trim()
      }
    }
    const selection = {country, locale, personaId}
    if (stageId === 'session') {
      const result = await runAntiStressMiniSyntheticSession(selection, options)
      console.log(JSON.stringify({...result, locale, personaId}))
    } else if (stageId === 'duplex') {
      const result = await runAntiStressMiniSyntheticDuplex(selection, options)
      console.log(JSON.stringify({...result, locale, personaId}))
    } else {
      const result = await runAntiStressMiniSyntheticLive({...selection, stageId}, options)
      console.log(JSON.stringify({sessionId: result.sessionId, stageId: result.stageId, provider: result.provider,
        model: result.model, locale, personaId, audioBytes: Buffer.byteLength(result.audio.data, 'base64')}))
    }
  } catch (error) {
    const safeErrors = new Set(['MINI_FREE_TRIAL_UNAVAILABLE', 'MINI_FREE_PROJECT_UNVERIFIED', 'MINI_FREE_TRIAL_EXPIRED', 'GEMINI_LIVE_UNAVAILABLE'])
    console.error(safeErrors.has(error?.message) ? error.message : 'MINI_FREE_TRIAL_FAILED')
    process.exitCode = 1
  }
}
