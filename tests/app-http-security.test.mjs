import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, X509Certificate } from 'node:crypto'
import { seal, openSealed, operationHash } from '../lib/app/crypto.js'
import { appEnabled, getAppConfig, requestOrigin, requireSameOrigin, testRuntime } from '../lib/app/config.js'
import { resolveDatabaseUrl } from '../lib/app/database-url.js'
import { readBody, safeError, PRIVATE_HEADERS } from '../lib/app/http.js'
import { SUPABASE_ROOT_2021_CA, SUPABASE_ROOT_2021_SHA256 } from '../lib/app/supabase-ca.js'
const config = { encryptionKey: randomBytes(32), encryptionKeyId: 'test-v1' },
  context = {
    accountId: '10000000-0000-4000-8000-000000000001',
    recordId: '10000000-0000-4000-8000-000000000002',
    field: 'run.context',
  }
test('Supabase database CA is the reviewed 2021 root', () => {
  const cert = new X509Certificate(SUPABASE_ROOT_2021_CA)
  assert.equal(cert.issuer, cert.subject)
  assert.equal(cert.fingerprint256, SUPABASE_ROOT_2021_SHA256)
})
test('direct database mode derives only the matching Supabase project host', () => {
  const cfg = {
    databaseUrl:'postgresql://hh_app_runtime.abcdefghijklmnopqrst:secret@aws-0-ca-central-1.pooler.supabase.com:6543/postgres',
    supabaseUrl:'https://abcdefghijklmnopqrst.supabase.co',
    databaseDirect:true,
    test:false,
  }
  const direct = new URL(resolveDatabaseUrl(cfg))
  assert.equal(decodeURIComponent(direct.username),'hh_app_runtime')
  assert.equal(direct.hostname,'db.abcdefghijklmnopqrst.supabase.co')
  assert.equal(direct.port,'5432')
  assert.throws(() => resolveDatabaseUrl({...cfg,supabaseUrl:'https://bbbbbbbbbbbbbbbbbbbb.supabase.co'}))
})
test('encryption binds owner, record and field', () => {
  const a = seal({ note: 'Private synthetic note' }, context, config),
    b = seal({ note: 'Private synthetic note' }, context, config)
  assert.notEqual(a, b)
  assert.deepEqual(openSealed(a, context, config), { note: 'Private synthetic note' })
  assert(!a.includes('Private synthetic'))
  for (const changed of [
    { ...context, field: 'request.message' },
    { ...context, accountId: '10000000-0000-4000-8000-000000000003' },
    { ...context, recordId: '10000000-0000-4000-8000-000000000004' },
  ])
    assert.throws(() => openSealed(a, changed, config))
  const e = JSON.parse(a)
  e.data = 'AAAA'
  assert.throws(() => openSealed(JSON.stringify(e), context, config))
  assert.throws(() => openSealed(a, context, { ...config, encryptionKeyId: 'other' }))
})
test('operation fingerprint is canonical and secret keyed', () => {
  assert.equal(operationHash({ b: 2, a: 1 }, config), operationHash({ a: 1, b: 2 }, config))
  assert.notEqual(operationHash({ a: 1 }, config), operationHash({ a: 2 }, config))
})
test('missing config and unapproved production fail closed', () => {
  assert.equal(appEnabled({}), false)
  assert.equal(appEnabled({ HH_APP_ENABLED: 'true', VERCEL_ENV: 'production' }), false)
  assert.throws(() => getAppConfig({ HH_APP_ENABLED: 'true' }))
  assert.equal(testRuntime({ CI: 'true', HH_APP_TEST_RUNTIME: 'isolated', VERCEL: '1' }), false)
})
test('mutation guard rejects missing/hostile origin and cross-site requests', () => {
  const cfg = { origins: ['https://test.example'] }
  assert.equal(
    requireSameOrigin(
      new Request('https://test.example/api/app/runs', {headers: { origin: 'https://test.example' }}),
      cfg,
    ),
    'https://test.example',
  )
  for (const headers of [{},{origin:'https://evil.example'},{origin:'https://test.example','sec-fetch-site':'cross-site'}])
    assert.throws(() => requireSameOrigin(new Request('https://test.example/api/app/runs',{headers}),cfg))
})
test('the verified .pro alias supports same-origin auth without retiring the legacy host', () => {
  const legacy = 'https://holistichouse.vercel.app', pro = 'https://holistichouse.pro'
  const fixture = {
    HH_APP_ENABLED:'true', HH_APP_PRODUCTION_APPROVED:'true', VERCEL_ENV:'production',
    HH_APP_SUPABASE_URL:'https://fixture.supabase.co',
    HH_APP_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_abcdefghijklm',
    HH_APP_DATABASE_URL:'postgresql://hh_app_runtime:fixture@db.example.test/postgres',
    HH_APP_ENCRYPTION_KEY:Buffer.alloc(32).toString('base64'), HH_APP_ALLOWED_ORIGINS:legacy,
  }
  const cfg=getAppConfig(fixture)
  assert.deepEqual(cfg.origins,[legacy,pro])
  for (const origin of cfg.origins) {
    const host=new URL(origin).host
    assert.equal(requestOrigin(new Request(origin+'/api/app/auth/callback',{headers:{host}}),cfg),origin)
    assert.equal(requireSameOrigin(new Request(origin+'/api/app/runs',{method:'POST',headers:{host,origin}}),cfg),origin)
  }
  assert.throws(()=>requireSameOrigin(new Request(pro+'/api/app/runs',{method:'POST',headers:{host:'holistichouse.pro',origin:legacy}}),cfg))
  assert.throws(()=>requestOrigin(new Request(pro+'/api/app/auth/callback',{headers:{host:'holistichouse.pro.example.test'}}),cfg))
  assert.deepEqual(getAppConfig({...fixture,VERCEL_ENV:'preview'}).origins,[legacy])
  assert.deepEqual(getAppConfig({...fixture,HH_APP_ALLOWED_ORIGINS:'https://different.example.test'}).origins,['https://different.example.test'])
})
test('stream bounded JSON rejects invalid type, arrays, syntax and oversized payload', async () => {
  const req = (body, headers = {}) => new Request('https://test.example',{method:'POST',headers:{'content-type':'application/json',...headers},body})
  assert.deepEqual(await readBody(req('{"ok":true}')),{ok:true})
  await assert.rejects(readBody(req('[]')))
  await assert.rejects(readBody(req('{')))
  await assert.rejects(readBody(req('{}',{'content-type':'text/plain'})))
  await assert.rejects(readBody(req(JSON.stringify({note:'a'.repeat(100)})),30))
})
test('unknown errors never expose credentials or SQL', () => {
  assert.deepEqual(safeError(new Error('password=private')),{status:503,code:'SERVICE_UNAVAILABLE'})
  assert.match(PRIVATE_HEADERS['Cache-Control'],/no-store/)
})
