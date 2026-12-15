import 'server-only'
import pg from 'pg'
import { AppError, requireUUID } from '../assessments/contracts.js'
import { operationHash } from './crypto.js'
import { resolveDatabaseUrl } from './database-url.js'
import { SUPABASE_ROOT_2021_CA } from './supabase-ca.js'
import { databaseTimestamp } from './timestamps.js'
const { Pool } = pg
let pool, configuredUrl

function verifiedSsl(url, test) {
  if (test) return false
  const supabaseHost = /(^|\.)supabase\.(co|com)$/i.test(url.hostname)
  return {
    rejectUnauthorized: true,
    ...(supabaseHost ? { ca: SUPABASE_ROOT_2021_CA } : {}),
  }
}
export function databasePool(config) {
  const resolvedUrl = resolveDatabaseUrl(config)
  if (pool && configuredUrl !== resolvedUrl)
    throw new AppError('DATABASE_CONFIG_CHANGED', 503)
  if (!pool) {
    configuredUrl = resolvedUrl
    const url = new URL(resolvedUrl)
    if (!config.test && [...url.searchParams.keys()].some((key) => /^ssl/i.test(key)))
      throw new AppError('DATABASE_SSL_OPTION_INVALID', 503)
    pool = new Pool({
      connectionString: resolvedUrl,
      ssl: verifiedSsl(url, config.test),
      max: 4,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 8000,
      statement_timeout: 15000,
      application_name: 'holistic-house-app',
      types: {
        getTypeParser(oid, format) {
          return oid === 1184 && format !== 'binary'
            ? databaseTimestamp
            : pg.types.getTypeParser(oid, format)
        },
      },
    })
    pool.on('error', () => {})
  }
  return pool
}
export async function closeDatabase() {
  if (pool) await pool.end()
  pool = undefined
  configuredUrl = undefined
}
export async function transaction(
  config,
  actor,
  fn,
  { inbox = false, practitionerId = null, server = false, moderator = false } = {},
) {
  const client = await databasePool(config).connect()
  try {
    await client.query('BEGIN')
    const permissions = (
      await client.query('select rolsuper, rolbypassrls from pg_roles where rolname=current_user')
    ).rows[0]
    if (!config.test && (permissions?.rolsuper || permissions?.rolbypassrls))
      throw new AppError('DATABASE_ROLE_UNSAFE', 503)
    await client.query(inbox ? 'SET LOCAL ROLE hh_app_inbox' : 'SET LOCAL ROLE hh_app_backend')
    if (config.multiCourseEnabled) await client.query("select set_config('hh.course_billing_environment',$1,true)", [config.billingEnvironment])
    if (config.multiCourseEnabled && config.manualBillingAccessApproved)
      await client.query("select set_config('hh.manual_billing_access','approved',true)")
    if (config.multiCourseEnabled && config.manualPremiumAccessApproved)
      await client.query("select set_config('hh.manual_premium_access','approved',true)")
    await client.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify(actor?.claims || {}),
    ])
    if (moderator) await client.query("select set_config('hh.moderator','1',true)")
    if (inbox) {
      requireUUID(practitionerId)
      await client.query("select set_config('hh.practitioner_id',$1,true)", [practitionerId])
    } else if (!server) {
      requireUUID(actor?.id)
      if (!(await client.query('select app_private.session_active() as valid')).rows[0]?.valid)
        throw new AppError('SIGN_IN_REQUIRED', 401)
    }
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}
export async function consumeRate(config, bucket, limit = 120, seconds = 60) {
  return transaction(
    config,
    null,
    async (db) => {
      const ok = (
        await db.query('select app_private.consume_rate($1,$2,$3) as ok', [
          operationHash(bucket, config),
          limit,
          seconds,
        ])
      ).rows[0]?.ok
      if (!ok) throw new AppError('RATE_LIMITED', 429)
    },
    { inbox: true, practitionerId: '246aa1a3-a371-5a83-9f4b-cd23ff027a76' },
  )
}

// Fixed, three-clip historical Ra recitation. A denial in any dimension
// rolls back the track ticket, rather than consuming it without synthesis.
export async function consumeHistoricalRaRecordingRates(config) {
  return transaction(config,null,async db=>{
    const reserve=async (op,limit,seconds)=>{
      const ok=(await db.query('select app_private.consume_rate($1,$2,$3) as ok',[
        operationHash({op},config),limit,seconds,
      ])).rows[0]?.ok
      if(!ok)throw new AppError('RATE_LIMITED',429)
    }
    await reserve('my-coach-editorial-cleopatra-ra-hymn-ani-v1-ru',1,86400)
    for(let index=0;index<3;index++){
      await reserve('my-coach-gemini-public-intro-minute',3,60)
      await reserve('my-coach-gemini_tts_free-global-day',24,86400)
    }
  },{inbox:true,practitionerId:'246aa1a3-a371-5a83-9f4b-cd23ff027a76'})
}

/**
 * Commit every rate dimension together, or roll all dimensions back.
 * Call this separately for attempt and successful-token budgets. A failed
 * Google mint never calls the successful-budget transaction.
 * Never hold a PostgreSQL transaction open across the provider network call.
 */
export async function consumeRateBatch(config, entries) {
  if(!Array.isArray(entries)||entries.length!==3||
      entries.some(row=>!row||typeof row.bucket!=='object'||!row.bucket||
        !Number.isInteger(row.limit)||row.limit<1||row.limit>1000||
        !Number.isInteger(row.seconds)||row.seconds<1||row.seconds>86400))
    throw new AppError('INVALID_RATE_BATCH',400)
  return transaction(config,null,async db=>{
    for(const row of entries){
      const ok=(await db.query('select app_private.consume_rate($1,$2,$3) as ok',[
        operationHash(row.bucket,config),row.limit,row.seconds,
      ])).rows[0]?.ok
      if(!ok)throw new AppError('RATE_LIMITED',429)
    }
  },{inbox:true,practitionerId:'246aa1a3-a371-5a83-9f4b-cd23ff027a76'})
}
