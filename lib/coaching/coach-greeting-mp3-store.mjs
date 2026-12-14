import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {APPROVED_COACH_LIVE_VOICES} from './coach-live-voice-profiles.mjs'
import {coachEditorialRecordingKey} from './coach-editorial-recordings.mjs'
import {getCoachModulePackage} from './coach-modules/public-index.mjs'
import {coachModuleGreetingIdentity,coachModuleArchiveIdentity,isModuleGreetingVersion} from './coach-modules/recorded-greeting.mjs'
// Durable, public, editorial MP3 archive for the 11 fictional coach greetings.
// This must never store microphone recordings, session text or user data.
const COACHES = new Set(['mira','max','sofia','alex','merlin','harry','genie','caesar','lea','noah','iris','ray'])
const LOCALES = new Set(['en','ru','es'])
export const COACH_GREETING_BUCKET = 'hh-coach-greetings'
export const COACH_GREETING_VERSION = 'v2'
export const COACH_GREETING_MAX_BYTES = 10 * 1024 * 1024
function storageDeadline() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)
  timer.unref?.()
  return { signal: controller.signal, clear: () => clearTimeout(timer) }
}

function isMissingObject(error) {
  // Storage's public endpoint can wrap a missing object in HTTP 400.
  // A missing bucket, denied request or other 400 must never trigger TTS.
  return error?.code === 'NoSuchKey' && String(error.statusCode) === '404'
}

function isExistingObject(error) {
  return String(error?.statusCode) === '409' &&
    (error.error === 'Duplicate' ||
      ['ResourceAlreadyExists', 'KeyAlreadyExists'].includes(error.code))
}

export function coachGreetingObjectKey(personaId, locale, version = COACH_GREETING_VERSION) {
  const editorialKey=coachEditorialRecordingKey(personaId,locale,version)
  if(editorialKey)return editorialKey
  if(version==='v17'&&['mira','max','sofia','alex','merlin','harry','genie'].includes(personaId)&&['ru','en'].includes(locale))return 'specialist-v17/'+locale+'/'+personaId+'.mp3'
  if(typeof version==='string'&&/^profile-meditation-v[12]-[a-f0-9]{64}$/.test(version))return PUBLIC_COACH_PERSONA_IDS.includes(personaId)&&['ru','en'].includes(locale)?'profile-meditations/'+version+'/'+locale+'/'+personaId+'.mp3':null
  // Shared fixed public guidance: current admitted roster, no separate coach list.
  if(typeof version==='string'&&/^(?:dream|guided)-practice-v1-[a-f0-9]{64}$/.test(version)){
   if(!PUBLIC_COACH_PERSONA_IDS.includes(personaId)||!['ru','en'].includes(locale)||!APPROVED_COACH_LIVE_VOICES[personaId]?.[locale])return null
   return (version.startsWith('dream-')?'dream-practice/':'guided-practice/')+version+'/'+locale+'/'+personaId+'.mp3'
  }
  const coachPackage=getCoachModulePackage(personaId)
  if(coachPackage?.kind==='new'||isModuleGreetingVersion(version))return coachModuleArchiveIdentity(personaId,locale,version)?version+'/'+locale+'/'+personaId+'.mp3':null
  if (!COACHES.has(personaId) || !LOCALES.has(locale)) return null
  // Authored Express exercise recordings have an isolated content/voice-bound namespace.
  if (typeof version==='string' && /^practice-v1-[a-f0-9]{64}$/.test(version)) return ['mira','max','sofia','alex','merlin','harry','genie'].includes(personaId) && locale!=='es' ? 'express-practice/'+version+'/'+locale+'/'+personaId+'.mp3' : null
  if (['v10','v11','v12','v13'].includes(version)) return personaId==='merlin'&&locale==='ru' ? version+'/ru/merlin.mp3' : null
  if (['v7','v8','v9','v14'].includes(version)) return version+'/'+locale+'/'+personaId+'.mp3'
  if (version === 'v6') return personaId==='harry' ? 'v6/'+locale+'/harry.mp3' : null
  if (typeof version==='string' && /^discovery-v1-[a-f0-9]{64}$/.test(version)) return ['mira','max','sofia','alex','merlin','harry','genie'].includes(personaId) && locale!=='es' ? 'self-discovery/'+version+'/'+locale+'/'+personaId+'.mp3' : null
  if (version === 'v5') return personaId==='caesar'&&locale!=='es' ? 'v5/'+locale+'/caesar.mp3' : null
  if (version !== 'v2' && !(version === 'v3' && personaId === 'genie' && locale !== 'es') &&
      !(version === 'v4' && ((locale === 'en' && /^(?:mira|max|sofia|alex|merlin|harry|genie)$/.test(personaId)) || (locale === 'ru' && /^(?:alex|max)$/.test(personaId))))) return null
  return version + '/' + locale + '/' + personaId + '.mp3'
}

export function coachGreetingPublicUrl(config, personaId, locale, version = COACH_GREETING_VERSION) {
  const key = coachGreetingObjectKey(personaId, locale, version)
  if (!key || !/^https:\/\//.test(config?.supabaseUrl || '')) return null
  return config.supabaseUrl + '/storage/v1/object/public/' + COACH_GREETING_BUCKET + '/' + key
}

export function isMp3Bytes(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 1024 ||
      bytes.byteLength > COACH_GREETING_MAX_BYTES) return false
  return (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
}

export async function readSavedCoachGreeting(config, personaId, locale, fetcher = fetch, range = null, version = COACH_GREETING_VERSION) {
  const url = coachGreetingPublicUrl(config, personaId, locale, version)
  if (!url) throw new Error('COACH_GREETING_STORAGE_CONFIG')
  const deadline = storageDeadline()
  try {
    const response = await fetcher(url, {
      method: 'GET', redirect: 'error', cache: 'no-store', signal: deadline.signal,
      headers: { Accept: 'audio/mpeg', ...(range ? { Range: range } : {}) },
    })
    if (response.status === 404) return null
    if (response.status === 400 && isMissingObject(await response.json().catch(() => null)))
      return null
    // Preserve a real unsatisfiable range for the caller to return as 416.
    // It is an existing recording, not a reason to synthesize another one.
    if (range && response.status === 416 &&
        /^bytes \*\/\d+$/.test(response.headers.get('content-range') || ''))
      return response
    const mime = (response.headers.get('content-type') || '').toLowerCase()
    if (![200,206].includes(response.status) || !mime.startsWith('audio/') || !response.body)
      throw new Error('COACH_GREETING_STORAGE_READ_FAILED')
    return response
  } catch {
    throw new Error('COACH_GREETING_STORAGE_READ_FAILED')
  } finally {
    // This is a lookup deadline. Once headers are accepted, let the media
    // stream finish even when the listener's connection takes over 7 seconds.
    deadline.clear()
  }
}

export async function saveCoachGreetingOnce(config, personaId, locale, audio, fetcher = fetch, version = COACH_GREETING_VERSION) {
  if(coachModuleArchiveIdentity(personaId,locale,version)&&!coachModuleGreetingIdentity(personaId,locale,version))throw new Error('COACH_GREETING_ARCHIVE_READ_ONLY')
  const key = coachGreetingObjectKey(personaId, locale, version)
  if (!key || !isMp3Bytes(audio)) throw new Error('COACH_GREETING_INVALID_MP3')
  // Secret key is present only in the server-side production environment;
  // the client never receives it. No write is attempted with a publishable key.
  if (!config?.secretKey || !/^https:\/\//.test(config?.supabaseUrl || ''))
    throw new Error('COACH_GREETING_STORAGE_CONFIG')
  const url = config.supabaseUrl + '/storage/v1/object/' + COACH_GREETING_BUCKET + '/' + key
  const deadline = storageDeadline()
  try {
    const response = await fetcher(url, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: deadline.signal,
      headers: {
        // New sb_secret keys belong only on apikey (they are NOT JWTs).
        // Legacy service_role JWTs also need Bearer for older Storage APIs.
        ...(config.secretKey.startsWith('sb_secret_') ? {} :
          { Authorization: 'Bearer ' + config.secretKey }),
        apikey: config.secretKey,
        'Content-Type': 'audio/mpeg',
        'cache-control': '31536000',
        'x-upsert': 'false',
      },
      body: audio,
    })
    // Standard uploads may wrap Duplicate/409 in HTTP 400. Re-read the first
    // canonical recording; never overwrite it or accept an unrelated failure.
    if (response.status === 409 || (response.status === 400 &&
        isExistingObject(await response.json().catch(() => null))))
      return { created: false }
    if (![200,201].includes(response.status)) throw new Error('COACH_GREETING_STORAGE_WRITE_FAILED')
    return { created: true }
  } catch {
    throw new Error('COACH_GREETING_STORAGE_WRITE_FAILED')
  } finally {
    deadline.clear()
  }
}
