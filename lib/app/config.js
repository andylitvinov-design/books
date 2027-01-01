import { legacyHolisticHouseOrigin, proHolisticHouseOrigin } from '../../data/site-metadata.js'
import { getBillingConfig } from '../billing/config.js'
import { manualBillingConfig } from '../billing/manual-config.js'
import { AppError } from '../assessments/contracts.js'
export function appEnabled(env = process.env) {
  return env.HH_APP_ENABLED === 'true' && (env.VERCEL_ENV !== 'production' || env.HH_APP_PRODUCTION_APPROVED === 'true')
}
export function guestEnabled(env = process.env) {
  return appEnabled(env) && env.HH_APP_GUEST_ENABLED === 'true'
}
export function reportDeliveryEnabled(env = process.env) {
  return appEnabled(env) && env.HH_APP_REPORTS_ENABLED === 'true'
}
export function testRuntime(env = process.env) {
  return env.CI === 'true' && env.HH_APP_TEST_RUNTIME === 'isolated' && !env.VERCEL && env.NODE_ENV !== 'production'
}
export function loopback(url) { return ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) }
function publicAuthKey(key) {
  if (/^sb_publishable_[A-Za-z0-9_-]{20,}$/.test(key)) return true
  // Legacy anon JWTs remain supported; privileged keys are never app auth keys.
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)) return false
  try { return JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role === 'anon' } catch { return false }
}
export function getAppConfig(env = process.env) {
  const missing = ['HH_APP_SUPABASE_URL','HH_APP_SUPABASE_PUBLISHABLE_KEY','HH_APP_DATABASE_URL','HH_APP_ENCRYPTION_KEY','HH_APP_ALLOWED_ORIGINS'].filter(key => !env[key])
  if (!appEnabled(env) || missing.length) throw new AppError('APP_UNAVAILABLE',503)
  let supabase, database, origins, key
  try {
    supabase = new URL(env.HH_APP_SUPABASE_URL)
    database = new URL(env.HH_APP_DATABASE_URL)
    origins = env.HH_APP_ALLOWED_ORIGINS.split(',').map(value => new URL(value.trim()))
    key = Buffer.from(env.HH_APP_ENCRYPTION_KEY,'base64')
  } catch { throw new AppError('APP_UNAVAILABLE',503) }
  const test = testRuntime(env)
  if (!test && !publicAuthKey(env.HH_APP_SUPABASE_PUBLISHABLE_KEY)) throw new AppError('APP_UNAVAILABLE',503)
  const validHttp = url => url.protocol === 'https:' || (test && url.protocol === 'http:' && loopback(url))
  if (!validHttp(supabase) || supabase.username || supabase.password || supabase.pathname !== '/' || supabase.search || supabase.hash || !['postgres:','postgresql:'].includes(database.protocol) || key.length !== 32 || !origins.length || origins.some(url => !validHttp(url) || url.username || url.password || url.pathname !== '/' || url.search || url.hash)) throw new AppError('APP_UNAVAILABLE',503)
  if (test && !loopback(database)) throw new AppError('TEST_DATABASE_MUST_BE_LOOPBACK',503)
  if (!test && /^(postgres|supabase_admin|service_role)$/i.test(decodeURIComponent(database.username))) throw new AppError('APP_UNAVAILABLE',503)
  const allowedOrigins = new Set(origins.map(url => url.origin))
  // This is an alias of the same production project, not a wildcard or permission
  // to accept cross-origin mutations. Preview/test configs remain unchanged.
  if (env.VERCEL_ENV === 'production' && allowedOrigins.has(legacyHolisticHouseOrigin))
    allowedOrigins.add(proHolisticHouseOrigin)
  return Object.freeze({
    supabaseUrl:supabase.origin,
    publishableKey:env.HH_APP_SUPABASE_PUBLISHABLE_KEY,
    databaseUrl:env.HH_APP_DATABASE_URL,
    databaseDirect:env.HH_APP_DATABASE_DIRECT==='true',
    encryptionKey:key,
    encryptionKeyId:env.HH_APP_ENCRYPTION_KEY_ID || 'app-v1',
    origins:[...allowedOrigins],
    test,
    signupsEnabled:env.HH_APP_SIGNUPS_ENABLED === 'true',
    guestEnabled:env.HH_APP_GUEST_ENABLED === 'true',
    reportsEnabled:env.HH_APP_REPORTS_ENABLED === 'true',
    secretKey:env.HH_APP_SUPABASE_SECRET_KEY || null,
    multiCourseEnabled: getBillingConfig(env).schemaApproved && getBillingConfig(env).multiCourseApproved,
    billingEnvironment: getBillingConfig(env).environment,
    manualBillingAccessApproved: manualBillingConfig(env).accessEnabled,
    manualPremiumAccessApproved: manualBillingConfig(env).premiumSessionEnabled,
  })
}
export function requestOrigin(request,config) {
  const host = request.headers.get('host')
  if (host !== null) {
    if (!host || /[\s,/@\\#%?]/.test(host)) throw new AppError('ORIGIN_DENIED',403)
    const matches = config.origins.filter(origin => new URL(origin).host === host.toLowerCase())
    if (matches.length !== 1) throw new AppError('ORIGIN_DENIED',403)
    return matches[0]
  }
  const origin = new URL(request.url).origin
  if (!config.origins.includes(origin)) throw new AppError('ORIGIN_DENIED',403)
  return origin
}
export function requireSameOrigin(request,config) {
  const origin = requestOrigin(request,config)
  if (request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') === 'cross-site') throw new AppError('ORIGIN_DENIED',403)
  return origin
}
