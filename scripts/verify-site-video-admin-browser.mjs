
/**
 * Real admin-page browser E2E with synthetic, loopback-only Google/Supabase
 * identity, an isolated migrated Postgres and ephemeral Redis. It exercises
 * the real practitioner/open API and v2 admin cookie issuance; NEVER forges
 * the retired v1 static admin cookie or bypasses requireAdminRequest.
 */
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn, execFile } from 'node:child_process'
import { once } from 'node:events'
import { createServer as httpServer } from 'node:http'
import { createServer as httpsServer } from 'node:https'
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { chromium, expect } from '@playwright/test'
import { createServerClient } from '@supabase/ssr'
import pg from 'pg'
import { SITE_VIDEO_SLOTS } from '../lib/site-videos/model.js'
import { RECEIPT_SESSION_KEY } from '../lib/practitioners/enquiry-receipt.mjs'

const origin = 'http://127.0.0.1:3100'
const evidence = '/tmp/site-video-admin-evidence'
const namespace = 'holistic-house:site-videos:v1'
const testToken = 'synthetic-video-browser-test-only'
const userId = '10000000-0000-4000-8000-000000000001'
const sessionId = '20000000-0000-4000-8000-000000000001'
const ownerEmail = 'andy.litvinov@gmail.com'
const user = { id:userId, aud:'authenticated', email:ownerEmail,
  user_metadata:{full_name:'Synthetic browser owner'}, app_metadata:{provider:'google'},
  created_at:'2026-10-01T00:00:00Z', last_sign_in_at:new Date().toISOString() }
const claims = { sub:userId, session_id:sessionId, aud:'authenticated', role:'authenticated', exp:Math.floor(Date.now()/1000)+3600 }
const jwt = Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url') + '.' +
  Buffer.from(JSON.stringify(claims)).toString('base64url') + '.' + Buffer.from('synthetic-ci-signature').toString('base64url')
const supabaseUrl = 'http://127.0.0.1:54321'
const publishableKey = 'sb_publishable_synthetic_012345678901234567890'
const exec = promisify(execFile)
const results=[]
const pageErrors=[]
function pass(label){results.push(label);console.log('PASS: '+label)}
function pause(ms){return new Promise(resolve=>setTimeout(resolve,ms))}

// Bounded, observation-only evidence for editor A. Never await an action stream,
// replay a request, alter a Redis operation, or serialize cookies/form content.
function createEditorASaveDiagnostic(origin, now = () => performance.now()) {
  const maxBodyBytes = 65536
  const maxBridgeOperations = 24
  const errorLabels = new Set(['unauthorized', 'storage', 'conflict', 'approval', 'destination', 'master', 'validation'])
  const transportLabels = new Set(['net::ERR_ABORTED', 'net::ERR_FAILED', 'net::ERR_CONNECTION_RESET', 'net::ERR_CONNECTION_CLOSED'])
  const processLabels = new Set(['ENOENT', 'ETIMEDOUT', 'ECONNRESET', 'EPIPE', 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER', 'ERR_ASSERTION'])
  let active = false, startedAt = null, actionRequest = null, actionResponse = null
  const state = { phase: 'editor-a-publish', beforeRevision: null, afterRevision: null,
    acknowledgedCasRevision: null, request: null, response: null, body: { state: 'not-observed' },
    bridge: [], omittedBridgeOperations: 0 }
  const elapsed = () => startedAt === null ? 0 : Math.max(0, Math.round(now() - startedAt))
  const safe = fn => (...args) => { try { return fn(...args) } catch { return null } }
  const revisionOf = value => {
    if (typeof value !== 'string' || value.length > 200000) return null
    try {
      const record = JSON.parse(value)
      return record?.key === 'home-intro:en' && Number.isSafeInteger(record.revision) && record.revision >= 0
        ? record.revision : null
    } catch { return null }
  }
  const actionSummary = text => {
    const result = []
    if (typeof text !== 'string' || text.length > maxBodyBytes) return result
    // Flight JSON records only: never scan strings, nested records, HTML or the
    // complete RSC payload for error-looking text.
    for (const line of text.split('\n', 64)) {
      if (line.length > 8192) continue
      const match = /^[0-9a-f]{1,8}:(E?)(\{.*\})$/i.exec(line)
      if (!match) continue
      let value
      try { value = JSON.parse(match[2]) } catch { continue }
      const entry = {}
      if (!match[1] && typeof value.ok === 'boolean') {
        entry.ok = value.ok
        if (value.ok === false && errorLabels.has(value.error)) entry.error = value.error
      }
      if (match[1] === 'E' && typeof value.digest === 'string' && /^(?:[a-f0-9]{8,64}|[0-9]{1,20})$/i.test(value.digest)) {
        entry.digest = value.digest
      }
      if (Object.keys(entry).length) result.push(entry)
      if (result.length === 8) break
    }
    return result
  }
  return {
    start: safe(beforeRevision => {
      if (startedAt !== null) return
      startedAt = now()
      active = true
      state.beforeRevision = Number.isSafeInteger(beforeRevision) ? beforeRevision : null
    }),
    request: safe(request => {
      if (!active || actionRequest || request.url() !== origin + '/admin/videos' || request.method() !== 'POST') return
      const raw = request.postData()
      if (typeof raw !== 'string' || raw.length > 500000) return
      let args
      try { args = JSON.parse(raw) } catch { return }
      const input = Array.isArray(args) && args.length === 1 ? args[0] : null
      if (input?.slot !== 'home-intro' || input.locale !== 'en' || input.intent !== 'publish' ||
          !Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 0) return
      actionRequest = request
      state.request = { slot: input.slot, locale: input.locale, intent: input.intent,
        expectedRevision: input.expectedRevision, observedAtMs: elapsed() }
    }),
    response: safe(response => {
      if (!actionRequest || response.request() !== actionRequest) return
      actionResponse = response
      const type = (response.headers()['content-type'] || '').split(';', 1)[0].trim().toLowerCase()
      state.response = { status: response.status(), contentType:
        ['text/x-component', 'application/json', 'text/html', 'text/plain'].includes(type) ? type : 'other',
        observedAtMs: elapsed(), finishedAtMs: null }
    }),
    // requestfinished proves the network body has completed. Size and identity
    // encoding must be known before reading it; all promises are caught and
    // detached from the verifier's pass/fail and timeout paths.
    async finished(request) {
      try {
        if (request !== actionRequest || !actionResponse || !state.response) return
        state.response.finishedAtMs = elapsed()
        const response = actionResponse
        const encoding = (response.headers()['content-encoding'] || 'identity').toLowerCase().trim()
        if (encoding !== 'identity') { state.body = { state: 'not-read-encoded' }; return }
        state.body = { state: 'complete-size-pending' }
        const sizes = await request.sizes()
        const bytes = sizes?.responseBodySize
        if (!Number.isSafeInteger(bytes) || bytes < 0 || bytes > maxBodyBytes) {
          state.body = { state: 'not-read-unbounded' }; return
        }
        state.body = { state: 'complete-read-pending' }
        const text = await response.text()
        if (typeof text !== 'string' || text.length > maxBodyBytes) {
          state.body = { state: 'not-parsed-oversize' }; return
        }
        state.body = { state: 'complete', summary: actionSummary(text) }
      } catch { state.body = { state: 'unavailable' } }
    },
    failed: safe(request => {
      if (request !== actionRequest || !state.request) return
      const failure = request.failure()?.errorText
      state.request.failure = transportLabels.has(failure) ? failure : 'transport-unclassified'
      state.request.failedAtMs = elapsed()
    }),
    bridgeStart: safe((cmd, response) => {
      if (!active || !['HGET', 'HGETALL', 'EVAL'].includes(cmd[0])) return null
      if (state.bridge.length === maxBridgeOperations) { state.omittedBridgeOperations++; return null }
      const operation = { operation: cmd[0], startedAtMs: elapsed(), endedAtMs: null,
        outcome: 'pending', errorCode: null, observedRevision: null,
        responseFinishedAtMs: null, responseClosedAtMs: null, closedBeforeFinish: null }
      state.bridge.push(operation)
      response.once('finish', safe(() => { operation.responseFinishedAtMs = elapsed() }))
      response.once('close', safe(() => {
        operation.responseClosedAtMs = elapsed()
        operation.closedBeforeFinish = operation.responseFinishedAtMs === null
      }))
      return operation
    }),
    bridgeEnd: safe((operation, cmd, stdout, error) => {
      if (!operation) return
      operation.endedAtMs = elapsed()
      if (error) {
        operation.outcome = 'failed'
        operation.errorCode = processLabels.has(error.code) ? error.code
          : Number.isInteger(error.code) ? 'child-exit' : 'unclassified'
        return
      }
      operation.outcome = 'completed'
      if (typeof stdout !== 'string' || stdout.length > 200000) return
      let result
      try { result = JSON.parse(stdout) } catch { operation.outcome = 'invalid-json'; return }
      if (cmd[0] === 'HGET' && cmd[2] === 'home-intro:en') operation.observedRevision = revisionOf(result)
      if (cmd[0] === 'EVAL' && cmd[4] === 'home-intro:en' && [0, 1, '0', '1'].includes(result)) {
        operation.outcome = Number(result) === 1 ? 'cas-accepted' : 'cas-rejected'
        if (Number(result) === 1) {
          operation.observedRevision = revisionOf(cmd[6])
          state.acknowledgedCasRevision = operation.observedRevision
        }
      }
    }),
    complete: safe(afterRevision => {
      state.afterRevision = Number.isSafeInteger(afterRevision) ? afterRevision : null
      active = false
    }),
    snapshot: safe(stage => {
      const at = elapsed()
      return { schema: 'hh-site-video-editor-a-diagnostic-v1',
        stage: stage === 'after-save' ? 'after-save' : 'verifier-failure',
        elapsedMs: at, ...state, bridge: state.bridge.map(operation => ({ ...operation,
          elapsedMs: Math.max(0, (operation.endedAtMs ?? at) - operation.startedAtMs) })),
        revisionEvidence: { before: 'existing direct Redis HGET before A',
          after: state.afterRevision === null ? 'not reached; no independent after-readback'
            : 'existing direct Redis HGET after A',
          acknowledgedCas: 'accepted bridge EVAL only; not an independent after-readback' } }
    }),
  }
}
const editorASaveDiagnostic = createEditorASaveDiagnostic(origin)
function writeEditorASaveDiagnostic(stage) {
  try {
    const snapshot = editorASaveDiagnostic.snapshot(stage)
    if (!snapshot) return
    const json = JSON.stringify(snapshot, null, 2)
    if (json.length > 24000) return
    writeFileSync(evidence + '/editor-a-diagnostic.json', json)
    console.error('Synthetic editor A diagnostic:', json)
  } catch {}
}

let provider, storeServer, app, browser
mkdirSync(evidence,{recursive:true})
assert.equal(process.env.CI,'true')
assert.equal(process.env.HH_APP_TEST_RUNTIME,'isolated')
assert.ok(!process.env.VERCEL, 'Never run synthetic authentication in Vercel')
assert.equal(process.env.HH_APP_SUPABASE_URL,supabaseUrl)
assert.equal(process.env.HH_APP_SUPABASE_PUBLISHABLE_KEY,publishableKey)
assert.equal(new URL(process.env.HH_APP_DATABASE_URL||'').hostname,'127.0.0.1')
assert.equal(new URL(process.env.HH_TEST_ADMIN_DATABASE_URL||'').hostname,'127.0.0.1')

async function authenticateOwner(context){
  const cookies = new Map()
  const client = createServerClient(supabaseUrl,publishableKey,{
    auth:{ experimental:{appendPkceFlowIdToRedirects:true} },
    cookieOptions:{ name:'hh-app-auth', httpOnly:true,secure:false,sameSite:'lax',path:'/' },
    cookies:{
      encode:'tokens-only',
      getAll(){return [...cookies].map(([name,value])=>({name,value}))},
      setAll(items){for(const {name,value} of items) cookies.set(name,value)},
    },
  })
  const {error} = await client.auth.setSession({ access_token:jwt, refresh_token:'synthetic-local-refresher' })
  assert.equal(error,null,'Authenticated provider must validate the synthetic owner before storing SDK cookie')
  assert.ok([...cookies.keys()].some(name=>/^hh-app-auth(?:\.\d+)?$/.test(name)),'Real Supabase SSR cookie not persisted')
  await context.addCookies([...cookies].map(([name,value])=>({name,value,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Lax',secure:false})))
  const denied = await context.request.get(origin+'/admin/videos',{maxRedirects:0})
  assert.ok([303,307,308].includes(denied.status()),'SDK-only cookie must not bypass the practitioner bridge')
  const opened = await context.request.post(origin+'/api/app/practitioner/open',{
    data:{destination:'videos'},headers:{Origin:origin},timeout:30000,
  })
  assert.equal(opened.status(),200,'Verified owner API must issue a real scoped admin session')
  assert.equal((await opened.json()).redirectUrl,'/admin/videos')
  const granted = await context.cookies(origin+'/admin/videos')
  assert.ok(granted.some(cookie=>cookie.name==='prescriptions_admin'&&/^v2\.[A-Za-z0-9_-]{43}$/.test(cookie.value)),
    'Owner bridge must mint a valid new v2 admin cookie, never a static legacy token')
  pass('Real owner Google-style synthetic identity, persisted session and protected v2 admin bridge');
}

async function navigate(target){
  const options={waitUntil:'domcontentloaded',timeout:60000}
  const destination=new URL(target,origin)
  const previous=new URL(page.url())
  // Reload uses the previous fragment, not the requested one. Repeated
  // editor slots may share a path and query, but require a new published
  // server snapshot and the exact new receiver fragment.
  const sameDocument=previous.origin===destination.origin &&
    previous.pathname===destination.pathname && previous.search===destination.search
  if(sameDocument&&previous.hash!==destination.hash)await page.goto('about:blank',options)
  const response=sameDocument&&previous.hash===destination.hash
    ? await page.reload(options)
    : await page.goto(destination.href,options)
  assert.ok(response,'No fresh document response for '+target)
  assert.equal(response.status(),200,target)
  if(destination.hash)await expect(page).toHaveURL(destination.href)
  await expect(page.locator('main').first()).toBeVisible()
  // The intro and FAQ publish to the same document. Its server-rendered
  // player can be visible while React is still attaching the router. Wait
  // for the mounted router here and the actual player controls below.
  if(await page.locator('main.homeopathy-shell').count()){
    await page.waitForFunction(()=>history.pushState.toString().includes('__NA'))
  }
}
// Keep first-paint fast; the real user must deliberately open discovery
// before the source-backed testimonial videos are expected in the DOM.
let page
try{
  const db = new pg.Client({connectionString:process.env.HH_TEST_ADMIN_DATABASE_URL})
  await db.connect()
  try{
    const changed=await db.query('update auth.users set email=$1 where id=$2 returning id',[ownerEmail,userId])
    assert.equal(changed.rowCount,1,'Isolated app-db-setup did not seed the expected owner test actor')
    // The real app request adapter rejects even a signed-in provider identity
    // when no current app.account exists. Seed the *synthetic* owner only in
    // this freshly migrated loopback CI database; never fake accountLock.
    const inserted=await db.query(
      "insert into app.accounts(id,display_name,onboarding_state,status) values($1,$2,'active','active') on conflict(id) do nothing returning id",
      [userId,'Synthetic CI Owner'])
    assert.equal(inserted.rowCount,1,'Expected an empty, disposable local owner account fixture')
  }finally{await db.end()}

  provider = httpServer((request,response)=>{
    const path=new URL(request.url||'/',supabaseUrl).pathname
    if(request.method==='GET'&&path==='/auth/v1/user'&&
      request.headers.authorization==='Bearer '+jwt){
      response.writeHead(200,{'Content-Type':'application/json'})
      response.end(JSON.stringify(user));return
    }
    response.writeHead(401,{'Content-Type':'application/json'})
    response.end(JSON.stringify({code:'unauthorized',message:'Unapproved isolated auth request'}))
  })
  provider.listen(54321,'127.0.0.1')
  await once(provider,'listening')

  storeServer=httpsServer({
    key:readFileSync('/tmp/video-test-key.pem'),cert:readFileSync('/tmp/video-test-cert.pem')
  },async(request,response)=>{
    let diagnosticOperation = null
    try{
      assert.equal(request.method,'POST')
      assert.equal(request.headers.authorization,'Bearer '+testToken)
      let raw=''
      for await(const chunk of request){raw+=chunk;assert.ok(raw.length<500000)}
      const cmd=JSON.parse(raw)
      assert.ok(Array.isArray(cmd)&&typeof cmd[0]==='string')
      const key=cmd[cmd[0]==='EVAL'?3:1]
      const site=key===namespace&&['HGET','HGETALL','EVAL'].includes(cmd[0])
      const session=/^prescription:session:[a-f0-9]{64}$/.test(key||'')&&['SET','GET','DEL'].includes(cmd[0])
      assert.ok(site||session,'Isolated test Redis command outside video or admin-session namespace')
      if (site) diagnosticOperation = editorASaveDiagnostic.bridgeStart(cmd, response)
      const {stdout}=await exec('redis-cli',['-h','127.0.0.1','-p','6379','--json',...cmd.map(String)],{maxBuffer:4*1024*1024})
      response.writeHead(200,{'Content-Type':'application/json'})
      response.end(JSON.stringify({result:JSON.parse(stdout)}))
      editorASaveDiagnostic.bridgeEnd(diagnosticOperation, cmd, stdout)
    }catch(error){
      editorASaveDiagnostic.bridgeEnd(diagnosticOperation, null, null, error)
      console.error('Isolated browser Redis contract error:',error.message)
      response.writeHead(400,{'Content-Type':'application/json'})
      response.end(JSON.stringify({error:'Invalid isolated test command'}))
    }
  })
  storeServer.listen(443,'127.0.0.1')
  await once(storeServer,'listening')

  // Launching next dev directly skips predev. Build the same pinned local
  // covers before Next indexes public/ so the streamed page never races
  // missing priority images and their development 404 routes.
  await exec(process.execPath, ['scripts/build-public-card-artwork.mjs'])
  const log=createWriteStream(evidence+'/admin-dev.log')
  // Keep both authenticated tabs on one dev worker throughout the full
  // multi-route journey. Webpack dev retained enough compiler state to
  // restart Next mid-action. The production Webpack build stays independent.
  app=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--turbopack','-p','3100','-H','127.0.0.1'],{
    env:{...process.env,NODE_ENV:'development',
      PRESCRIPTIONS_ADMIN_TOKEN:testToken,PRESCRIPTIONS_ADMIN_PIN:'',
      PRESCRIPTIONS_KV_REST_API_URL:'https://127.0.0.1',
      PRESCRIPTIONS_KV_REST_API_TOKEN:testToken,
      PRESCRIPTIONS_DATA_ENCRYPTION_KEY:Buffer.alloc(32,9).toString('base64'),
      HH_APP_SUPABASE_URL:supabaseUrl,
      HH_APP_SUPABASE_PUBLISHABLE_KEY:publishableKey,
      HH_APP_ALLOWED_ORIGINS:origin,
      HH_APP_TEST_RUNTIME:'isolated',
      HH_APP_ENABLED:'true',
      HH_APP_PRODUCTION_APPROVED:'false',
    },
    stdio:['ignore','pipe','pipe'],
  })
  app.stdout.pipe(log);app.stderr.pipe(log)
  let started=false
  for(let attempt=0;attempt<120;attempt++){
    try{const response=await fetch(origin+'/en/about');if(response.ok){started=true;break}}
    catch{}
    if(app.exitCode!==null)break
    await pause(1000)
  }
  assert.ok(started,'Next dev server did not start in isolated mode; never use production database or secrets')
  browser=await chromium.launch({headless:true})
  const publicContext=await browser.newContext({viewport:{width:1365,height:1000},serviceWorkers:'block'})
  page=await publicContext.newPage()
  page.on('pageerror',error=>pageErrors.push('public: '+String(error.stack || error.message).slice(0,1600)))
    const adminContext = await browser.newContext({ viewport: { width: 1365, height: 1000 }, serviceWorkers: 'block' })
    await authenticateOwner(adminContext)
    const editor = await adminContext.newPage()
    editor.on('pageerror', error => pageErrors.push('owner editor: '+String(error.stack || error.message).slice(0,1600)))
    async function openEditor(target = editor) {
      await target.goto(`${origin}/admin/videos`)
      // Prove that the editor has hydrated before exercising the separately
      // hydrated header's EN/RU event; an SSR-only click is not an E2E action.
      const videoLanguage = target.locator('.site-video-language-picker button')
      await videoLanguage.nth(1).click()
      await expect(videoLanguage.nth(1)).toHaveAttribute('aria-pressed', 'true')
      await videoLanguage.nth(0).click()
      await expect(videoLanguage.nth(0)).toHaveAttribute('aria-pressed', 'true')
      const ru = target.locator('.prescription-admin-header button[lang="ru"]')
      const en = target.locator('.prescription-admin-header button[lang="en"]')
      await ru.click()
      await expect(target.locator('.site-video-manager')).toHaveAttribute('lang', 'ru')
      await en.click()
      await expect(target.locator('.site-video-manager')).toHaveAttribute('lang', 'en')
      await expect(en).toHaveAttribute('aria-pressed', 'true')
      // All 16 canonical site-video slots are selectable in the same editor.
      await expect(target.locator('.site-video-placement-list button')).toHaveCount(16)
      assert.equal(await target.getByText('Video storage is currently unavailable.', { exact: false }).count(), 0)
    }
    async function choose(slot, locale = 'en', target = editor) {
      await target.locator('.site-video-language-picker button').nth(locale === 'en' ? 0 : 1).click()
      await target.locator('.site-video-placement-list button').filter({ hasText: slot.label.en }).click()
      if (slot.entityType) await target.locator('.site-video-field select').first().selectOption({ index: 1 })
    }
    async function fill(title, target = editor) {
      await target.locator('input[name="youtubeUrl"]').fill('https://youtu.be/OkLEN8Zb-sY?si=test-tracker')
      await target.locator('input[name="title"]').fill(title)
      // Every new slot starts with independent author approval. A verified
      // synthetic master is seeded in this isolated Postgres fixture; select
      // that actual owner instead of bypassing the required author gate.
      const author = target.locator('select[name="practitionerSlug"]')
      await expect(author.locator('option[value="andy-litvinov"]')).toHaveCount(1)
      await author.selectOption('andy-litvinov')
    }
    async function save(intent, target = editor) {
      if (intent === 'publish') {
        await target.locator('input[name="reviewed"]').check()
        await target.locator('.site-video-admin-button--primary').click()
        await expect(target.locator('[aria-live="polite"]')).toContainText('Video published to the selected page.', { timeout: 30_000 })
      } else if (intent === 'draft') {
        // Observe the actual action for this draft, rather than racing a generic
        // five-second UI timer against a verified owner + Redis server action.
        const draftTitle = await target.locator('input[name="title"]').inputValue()
        const action = target.waitForResponse(response => {
          if (response.url() !== origin + '/admin/videos' || response.request().method() !== 'POST') return false
          try {
            const args = JSON.parse(response.request().postData() || '')
            const input = Array.isArray(args) && args.length === 1 ? args[0] : null
            return input?.intent === 'draft' && input.title === draftTitle &&
              Number.isSafeInteger(input.expectedRevision)
          } catch { return false }
        }, {timeout: 30_000})
        const [response] = await Promise.all([action, target.getByRole('button', { name: 'Save draft', exact: true }).click()])
        assert.equal(response.status(), 200, 'real draft action must respond')
        await expect(target.locator('.site-video-manager [aria-live="polite"]')).toContainText('Draft saved.', { timeout: 30_000 })
        const [input] = JSON.parse(response.request().postData())
        const key = [input.slot, input.locale, input.entityId].filter(Boolean).join(':')
        const {stdout} = await exec('redis-cli',['-h','127.0.0.1','-p','6379','--raw','HGET',namespace,key])
        const stored = JSON.parse(stdout)
        assert.equal(stored.key, key)
        assert.equal(stored.revision, input.expectedRevision + 1, 'one real draft revision must persist')
        assert.equal(stored.draft.title, draftTitle)

      } else {
        await target.getByRole('button', { name: 'Hide from website', exact: true }).click()
        await expect(target.locator('[aria-live="polite"]')).toContainText('Video hidden from the website.', { timeout: 30_000 })
      }
    }
    await openEditor()
    await fill('QA unpublished private-to-editor title')
    await save('draft')
    await openEditor()
    await expect(editor.locator('input[name="title"]')).toHaveValue('QA unpublished private-to-editor title')
    await navigate('/?lang=en')
    assert.ok(!(await page.content()).includes('QA unpublished private-to-editor title'))
    pass('Draft persists across reload and stays out of public output')
    await editor.locator('input[name="youtubeUrl"]').fill('https://drive.google.com/file/d/invalid-playback/view')
    await expect(editor.locator('.site-video-admin-button--primary')).toBeDisabled()
    pass('Drive playback URL rejected')
    for (const locale of ['en', 'ru']) {
      const publicSlots = SITE_VIDEO_SLOTS.filter(slot => locale === 'en' || !slot.id.startsWith('method-'))
      for (const slot of publicSlots) {
        console.log(`CHECK: publish ${slot.id}:${locale}`)
        await choose(slot, locale)
        const title = `QA ${slot.id} ${locale}`
        await fill(title)
        await expect(editor.locator('.site-video-admin-button--primary')).toBeDisabled()
        const destination = await editor.locator('.site-video-editor-heading > a').getAttribute('href')
        if (slot.id === 'homeopathy-intro' || slot.id === 'services-intro') {
          // Verify invalidation of a previously read public document too.
          // The separate owner context must never supply this request.
          const library = slot.id === 'homeopathy-intro'
          assert.equal(destination, '/' + locale + (library ? '/homeopathy' : '/services?assist=quiz#meet-andrey'))
          const before = await publicContext.request.get(origin + destination, {maxRedirects: 0})
          try {
            assert.equal(before.status(), 200)
            const markup = await before.text()
            assert.ok(markup.includes(library ? 'remedies-book-grid' : 'data-services-unified-panel'))
            assert.ok(!markup.includes(title))
          } finally {
            await before.dispose()
          }
        }
        if (slot.id === 'book-detail') {
          // The first compilation of the real book detail route can coincide
          // with its short public Redis read. Warm the renderer before writing
          // the test record; the publication must still invalidate that read.
          await navigate(destination)
          await expect(page.locator('.site-video-player').filter({ hasText: title })).toHaveCount(0)
        }
        await save('publish')
        await navigate(destination)
        // Owner editor links must open the actual compatibility catalogue, not
        // the new Support programs entry. Verify the real public disclosure.
        const methodSlots = ['method-hypnotherapy', 'method-constellations']
        const archivedSlots = ['service-business', 'service-alchemy', 'service-archetypal', 'consultation']
        if (slot.id === 'services-intro') {
          assert.equal(destination, '/' + locale + '/services?assist=quiz#meet-andrey')
          const about = page.locator('[data-services-unified-panel="about"]')
          await expect(about).toHaveAttribute('data-expanded', 'true')
          await expect(about.locator('[data-video-slot="services-intro"] .site-video-player').filter({ hasText: title })).toBeVisible()
        } else if (methodSlots.includes(slot.id) || archivedSlots.includes(slot.id)) {
          assert.equal(destination, '/' + locale + '/services?assist=quiz#method-videos')
          const gallery = page.locator('[data-services-unified-panel="mytube"]')
          await expect(gallery).toHaveAttribute('data-expanded', 'true')
          await expect(gallery.locator('#method-videos')).toBeVisible()
          if (archivedSlots.includes(slot.id)) {
            const archive = gallery.locator('#method-videos details').filter({ has: page.locator('[data-video-slot="' + slot.id + '"]') })
            await expect(archive).toHaveCount(1)
            await expect(archive).not.toHaveAttribute('open', '')
            await archive.locator(':scope > summary').click()
            await expect(archive).toHaveAttribute('open', '')
          }
          await expect(gallery.locator('[data-video-slot="' + slot.id + '"] .site-video-player').filter({ hasText: title })).toBeVisible()
        }
        if (slot.id === 'home-intro') {
          // The public Home design intentionally suppresses the archived
          // intro even when its admin record is validly published. Keep the
          // real publish server action above, and assert no public leakage.
          await expect(page.locator('[data-video-slot="home-intro"]')).toHaveCount(0)
          assert.ok(!(await page.content()).includes(title),
            'Retired Home intro must not leak a published admin title: '+locale)
          // The approved My Coach Home has no legacy testimonial gallery.
          // Keep testing the real published home and the withdrawn video gate.
          await expect(page.locator('[data-my-coach-catalog]')).toHaveCount(1);
          await expect(page.locator('[data-personal-testimonials="home"]')).toHaveCount(0);
          continue
        }
        if (slot.id === 'thank-you') {
          // The thank-you page deliberately hides every video before a valid
          // tab-local enquiry receipt. Seed only an isolated synthetic browser
          // receipt; no real lead, payment, private account or session is touched.
          assert.equal(await page.locator('.site-video-player').filter({ hasText: title }).count(), 0)
          await page.evaluate(key => {
            window.sessionStorage.setItem(key, JSON.stringify({
              referenceCode: 'HH-0123456789AB', createdAt: Date.now(),
            }))
          }, RECEIPT_SESSION_KEY)
          await page.reload({ waitUntil: 'domcontentloaded' })
        }
        await expect(page.locator('.site-video-player').filter({ hasText: title })).toHaveCount(1)
        if (slot.id === 'homeopathy-intro' || slot.id === 'homeopathy-faq') {
          // Both records invalidate the same document. A visible SSR title
          // and the parent router can be ready while the player is still
          // disabled. Finish hydrating it before the next real publication.
          await page.waitForLoadState('load')
          const covers = page.locator('main.homeopathy-shell .remedies-book-grid img:not([loading="lazy"])')
          assert.ok(await covers.count() >= 2, 'Missing priority book covers')
          await covers.evaluateAll(images => Promise.all(images.map(image => image.decode())))
          const placements = slot.id === 'homeopathy-intro'
            ? ['homeopathy-intro'] : ['homeopathy-intro', 'homeopathy-faq']
          for (const id of placements) {
            const section = page.locator(`main.homeopathy-shell [data-video-slot="${id}"][data-video-locale="${locale}"]`)
            const play = section.locator('button.site-video-play')
            await expect(section).toContainText(`QA ${id} ${locale}`)
            await expect(play).toBeVisible()
            await expect(play).toBeEnabled()
            await expect(play).toHaveAttribute('aria-busy', 'false')
          }
          assert.deepEqual(pageErrors, [], `Public player hydration failed at ${slot.id} (${locale})`)
        }
      }
      pass(`All ${publicSlots.length} ${locale.toUpperCase()} owner-managed placements publish via real actions; retired Home intro cannot leak`)
    }
    await choose(SITE_VIDEO_SLOTS[0])
    await editor.screenshot({ path: `${evidence}/editor-desktop.png`, fullPage: true })
    await editor.setViewportSize({ width: 390, height: 844 })
    assert.ok(await editor.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2))
    await editor.screenshot({ path: `${evidence}/editor-mobile.png`, fullPage: true })
    pass('Authenticated mobile editor has no overflow')
    await editor.setViewportSize({ width: 1365, height: 1000 })
    const publishedSnapshot = async () => {
      const {stdout} = await exec('redis-cli',['-h','127.0.0.1','-p','6379','--raw','HGET',namespace,'home-intro:en'])
      return JSON.parse(stdout).published
    }
    const beforeDraft = await publishedSnapshot()
    assert.ok(beforeDraft, 'published snapshot must exist before the private draft')
    await fill('QA newer draft preserves publication')
    await save('draft')
    assert.deepEqual(await publishedSnapshot(), beforeDraft, 'private draft must preserve the entire public snapshot')
    await navigate('/?lang=en')
    await expect(page.locator('[data-video-slot="home-intro"]')).toHaveCount(0)
    assert.ok(!(await page.content()).includes('QA newer draft preserves publication'))
    await navigate('/?lang=ru')
    await expect(page.locator('[data-video-slot="home-intro"]')).toHaveCount(0)
    pass('Draft changes preserve published snapshot; EN/RU are isolated')
    // Prove both tabs started from the same real isolated Redis revision and
    // correlate B's real action with its expectedRevision before asserting UI.
    const revision = async () => {
      const {stdout} = await exec('redis-cli',['-h','127.0.0.1','-p','6379','--raw','HGET',namespace,'home-intro:en'])
      const record=JSON.parse(stdout)
      assert.equal(record.key,'home-intro:en')
      assert.ok(Number.isSafeInteger(record.revision))
      return record.revision
    }
    const second = await adminContext.newPage()
    await openEditor(second)
    const beforeA=await revision()
    editorASaveDiagnostic.start(beforeA)
    editor.on('request', editorASaveDiagnostic.request)
    editor.on('response', editorASaveDiagnostic.response)
    editor.on('requestfinished', request => { void editorASaveDiagnostic.finished(request) })
    editor.on('requestfailed', editorASaveDiagnostic.failed)
    await fill('QA editor A accepted')
    await save('publish')
    const afterA=await revision()
    editorASaveDiagnostic.complete(afterA)
    writeEditorASaveDiagnostic('after-save')
    assert.equal(afterA,beforeA+1,'A must advance the exact same record once')
    await fill('QA editor B retained edits', second)
    const responsePromise=second.waitForResponse(response => {
      const request=response.request()
      if(response.url()!==origin+'/admin/videos'||request.method()!=='POST')return false
      try {
        const args=JSON.parse(request.postData()||'')
        const input=Array.isArray(args)&&args.length===1?args[0]:null
        return input?.slot==='home-intro'&&input.locale==='en'&&input.intent==='draft'&&
          input.title==='QA editor B retained edits'&&Number.isSafeInteger(input.expectedRevision)
      } catch { return false }
    }, {timeout:30000})
    await second.getByRole('button', { name: 'Save draft', exact: true }).click()
    const response=await responsePromise
    // The visible conflict proves the action result was received and handled.
    // Do not require the underlying response stream to close first.
    await expect(second.locator('[aria-live="polite"]')).toContainText('changed in another window', {timeout: 30000})
    // This action takes one plain serializable object, not FormData. Parse the
    // actual captured JSON body; never infer the revision from UI labels.
    let requestArgs
    try { requestArgs=JSON.parse(response.request().postData()||'') }
    catch { throw Error('Synthetic admin action request was not JSON; inspect transport before proceeding') }
    assert.ok(Array.isArray(requestArgs)&&requestArgs.length===1&&requestArgs[0]&&typeof requestArgs[0]==='object',
      'Expected one serializable admin action argument')
    const submittedRevision=requestArgs[0].expectedRevision
    const afterB=await revision()
    console.log('Synthetic stale-writer diagnostic',JSON.stringify({beforeA,afterA,
      submittedRevision:Number.isSafeInteger(submittedRevision)?submittedRevision:null,afterB,httpStatus:response.status()}))
    assert.equal(response.status(),200,'real admin action must respond')
    assert.ok(Number.isSafeInteger(submittedRevision),'B must submit a numeric revision')
    assert.equal(submittedRevision,beforeA,'B must submit its pre-A revision')
    assert.equal(afterB,afterA,'B must not alter the newer record')
    await second.getByRole('button', { name: 'Refresh list and keep edits', exact: true }).click()
    await expect(second.locator('[aria-live="polite"]')).toContainText('List refreshed.')
    await expect(second.locator('input[name="title"]')).toHaveValue('QA editor B retained edits')
    await expect(second.locator('input[name="reviewed"]')).not.toBeChecked()
    await save('publish', second)
    await navigate('/?lang=en')
    await expect(page.locator('[data-video-slot="home-intro"]')).toHaveCount(0)
    pass('Concurrent edit rejected; refresh keeps edits and resets review; republish works')
    assert.equal(await page.locator('iframe').count(), 0)
    // Even after an owner republish, the withdrawn intro stays absent from the
    // My Coach Home; do not require the retired testimonial gallery.
    await expect(page.locator('[data-my-coach-catalog]')).toHaveCount(1)
    await expect(page.locator('[data-personal-testimonials="home"]')).toHaveCount(0)
    pass('Archived unpublished-quality home introduction cannot reappear in public')
    await save('hide', second)
    await navigate('/?lang=en')
    // Hiding a managed intro should leave independently published testimonials intact.
    assert.equal(await page.locator('[data-video-slot="home-intro"] .site-video-player').count(), 0)
    await navigate('/?lang=ru')
    await expect(page.locator('[data-video-slot="home-intro"]')).toHaveCount(0)
    await openEditor(second)
    await expect(second.locator('input[name="title"]')).toHaveValue('QA editor B retained edits')
    pass('Hide persists, retains draft and leaves other language unchanged')
    await editor.locator('.site-video-language-picker button').filter({ hasText: 'Spanish' }).click()
    await expect(editor.locator('.site-video-placement-list button')).toHaveCount(2)
    await expect(editor.locator('.site-video-editor-heading > a')).toHaveAttribute('href', '/es/about')
    await fill('QA Spanish About independent publication')
    await save('publish')
    await navigate('/es/about')
    await expect(page.getByText('QA Spanish About independent publication', { exact: true })).toHaveCount(1)
    await save('hide')
    await navigate('/es/about')
    await expect(page.locator('[data-video-slot="about-intro"]')).toHaveCount(0)
    await navigate('/en/about')
    await expect(page.getByText('QA about-intro en', { exact: true })).toHaveCount(1)
    await navigate('/ru/about')
    await expect(page.getByText('QA about-intro ru', { exact: true })).toHaveCount(1)
    await openEditor()
    await editor.locator('.site-video-language-picker button').filter({ hasText: 'Spanish' }).click()
    await expect(editor.locator('input[name="title"]')).toHaveValue('QA Spanish About independent publication')
    pass('Spanish About publish/hide/reload via real actions preserves EN/RU and never falls back to English')
    await adminContext.close()

  assert.deepEqual(pageErrors,[],'Unexpected JavaScript errors in authentic owner/private editor browser')
  pass('No browser JavaScript errors in public and private editor')
  writeFileSync(evidence+'/results.json',JSON.stringify({mode:'isolated Postgres+Supabase+Redis verified owner',passed:results},null,2))
  console.log('VERIFIED: '+results.length+' synthetic signed-in owner and publication scenario groups')
}catch(error){
  writeEditorASaveDiagnostic('verifier-failure')
  try{console.error('Isolated admin dev log tail:',readFileSync(evidence+'/admin-dev.log','utf8').slice(-6000))}catch{}
  throw error
}finally{
  if(browser)await browser.close()
  if(app)app.kill('SIGTERM')
  if(storeServer)storeServer.close()
  if(provider)provider.close()
}
