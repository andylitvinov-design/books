// Exercise the shipped route, React event handlers and pre-answer rail with an
// isolated account fixture. No customer record, microphone or provider is used.
import assert from 'node:assert/strict'
import {resolveClarityDialogueRelease} from '../lib/coaching/clarity-scenario-releases.mjs'
import {clarityReleaseScenario} from '../lib/coaching/clarity-scenario-releases-content.mjs'
import {normalizeGenerativeCoachInput} from '../lib/coaching/generative-persona.mjs'
import {coachSessionDirective} from '../lib/coaching/coach-session-director.mjs'
import {resolveCoachDialogueCourseContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {createClarityRun,clarityRunSummary} from '../lib/coaching/clarity-course-runs.mjs'
import {claritySessionProtocol} from '../lib/coaching/clarity-course-protocol.mjs'

const account = '12345678-1234-4234-8234-123456789012'
const runId = '12345678-1234-4234-8234-123456789010'
const protocolIds = [1,2,3].map(day=>'12345678-1234-4234-8234-12345678900'+day)
const chatLabel = {en:/let[’']s chat/i, ru:/поговорим/i, es:/hablemos/i}

function greetingWav() {
  const rate = 8000
  const body = Buffer.alloc(44 + 4 * rate * 2)
  body.write('RIFF', 0)
  body.writeUInt32LE(body.length - 8, 4)
  body.write('WAVEfmt ', 8)
  body.writeUInt32LE(16, 16)
  body.writeUInt16LE(1, 20)
  body.writeUInt16LE(1, 22)
  body.writeUInt32LE(rate, 24)
  body.writeUInt32LE(rate * 2, 28)
  body.writeUInt16LE(2, 32)
  body.writeUInt16LE(16, 34)
  body.write('data', 36)
  body.writeUInt32LE(body.length - 44, 40)
  return body
}

function assertDirectorAndDaybook(tuple, personaId, locale, checkpoints) {
  const {input, persona} = normalizeGenerativeCoachInput({
    courseSessionId:tuple.courseSessionId, dialogueRelease:tuple.dialogueRelease, personaId, locale, message:{ru:'Здравствуйте.',en:'Hello.',es:'Hola.'}[locale],
    consent:true, turns:[],
  })
  const directive = coachSessionDirective(input, persona)
  assert.equal(directive.courseScenarioFirst, true)
  assert.equal(directive.courseSessionId,tuple.courseSessionId)
  assert.equal(directive.dialogueRelease,tuple.dialogueRelease)
  // Clarity transport carries its release; the server resolves the scenario version from it.
  const directorContract = resolveCoachDialogueCourseContract(directive.courseSessionId,locale,directive.courseScenarioVersion,directive.dialogueRelease)
  assert.equal(directorContract.scenarioVersion,tuple.courseScenarioVersion)
  const snapshot = {
    ...tuple, id:protocolIds[0], courseRunId:runId, personaId, turns:[],
    provenance:'client_reviewed_dialogue', savedAt:'2026-11-30T12:00:00Z',
  }
  const daybook = claritySessionProtocol(snapshot, 1, locale)
  assert.equal(daybook.courseSessionId, tuple.courseSessionId)
  assert.equal(daybook.scenarioVersion, tuple.courseScenarioVersion)
  assert.equal(daybook.dialogueRelease, tuple.dialogueRelease)
  assert.deepEqual(daybook.rows.map(row=>row.id), checkpoints)
  assert.ok(daybook.rows.every(row=>row.status==='not_explored'))
  return daybook
}

export async function verifyMyCoachGreetingJourney(browser, origin, locale, {explicit=false,routeLocale=locale}={}) {
  const context = await browser.newContext({
    viewport:{width:390,height:844}, isMobile:true, hasTouch:true, serviceWorkers:'block',
  })
  const requests = []
  const starts = []
  const voice = []
  let savedView = null
  let releaseRecording
  const recordingReady = new Promise(resolve=>{releaseRecording=resolve})
  try {
    // Catch acquisition even if the product swallows a rejected permission request.
    await context.addInitScript(()=>{
      window.__hhCaptureAttempts = 0
      if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value:async()=>{ window.__hhCaptureAttempts++; throw new Error('Synthetic fixture has no microphone') },
      })
    })
    await context.routeWebSocket('**/*', socket=>{
      if (!socket.url().includes('/_next/')) voice.push(socket.url())
      socket.close()
    })
    await context.route('**/*', async route=>{
      const request = route.request()
      const url = new URL(request.url())
      if (url.origin!==origin) return route.abort()
      if (url.pathname.startsWith('/api/coaching/intro/')) {
        await recordingReady
        return route.fulfill({contentType:'audio/wav',body:greetingWav()})
      }
      if (!url.pathname.startsWith('/api/')) return request.method()==='GET'?route.continue():route.abort()
      requests.push(url.pathname + url.search)
      if (request.method()==='POST' && ['/api/app/clarity-course/runs','/api/app/my-coach/session'].includes(url.pathname)) starts.push(url.pathname)
      if (url.pathname==='/api/app/bootstrap') {
        return route.fulfill({json:{account:{id:account,onboardingState:'active'},results:[],runs:[],requests:[],consents:[],services:[]}})
      }
      if (savedView && ['/api/app/daybook-journal','/api/app/clarity-course','/api/app/clarity-course/runs'].includes(url.pathname)) {
        assert.equal(request.headers()['x-hh-account-id'],account)
        const run = savedView.run
        if (url.pathname.endsWith('/daybook-journal')) return route.fulfill({json:{entries:[],nextCursor:null}})
        if (url.pathname.endsWith('/clarity-course')) return route.fulfill({json:{results:[],grant:{},complete:false,runCatalog:{runs:[run],hasMore:false}}})
        assert.equal(url.searchParams.get('id'),runId)
        if (!url.searchParams.has('day')) return route.fulfill({json:{run}})
        assert.equal(url.searchParams.get('day'),'1')
        assert.equal(url.searchParams.get('locale'),locale)
        return route.fulfill({json:{courseRunId:runId,day:1,protocolId:protocolIds[0],
          sessionProtocol:savedView.protocol,transcript:{id:protocolIds[0],courseRunId:runId,turns:[],personaId:'merlin',reviewed:true,updatedAt:savedView.protocol.updatedAt}}})
      }
      if (url.pathname==='/api/app/clarity-course/runs') {
        assert.equal(request.headers()['x-hh-account-id'], account)
        return route.fulfill({json:{runs:[],hasMore:false}})
      }
      if (url.pathname==='/api/app/my-coach/protocol' && url.searchParams.get('view')==='greeting-identity') {
        assert.equal(request.headers()['x-hh-account-id'], account)
        return route.fulfill({json:{preferredName:'',hasPreviousProtocol:false,entryContext:{},entryMemoryEnabled:false}})
      }
      if (url.pathname==='/api/app/my-coach/draft' && request.method()==='GET') {
        return route.fulfill({json:url.searchParams.get('view')==='summary'?{drafts:[],nextCursor:null}:{}})
      }
      if (/\/(?:live-token|acquaintance|live-context|live-checkpoint|session)$/.test(url.pathname)) voice.push(url.pathname)
      return route.fulfill({status:503,json:{error:'SYNTHETIC_OFFLINE'}})
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror',error=>errors.push(error.message))
    const personaId = 'merlin'
    await page.goto(origin+'/'+routeLocale+'/coaching/sessions?coach='+personaId+(explicit?'&greetingProgram=clarity':''),{waitUntil:'domcontentloaded',timeout:90000})
    const gate = page.locator('[data-my-coach-greeting-gate="'+personaId+'"]')
    await gate.locator('[data-coach-greeting-play]:enabled').waitFor()
    assert.equal(await gate.locator('[data-coach-greeting-course]').getAttribute('data-coach-greeting-course'),'clarity')
    const language = page.locator('[data-coach-language-control] select')
    if (routeLocale!==locale) await language.selectOption(locale)
    const slot = gate.locator('[data-coach-greeting-cta-slot]')
    const primary = slot.getByRole('button',{name:chatLabel[locale]})
    assert.equal(await primary.count(),0,'The visible Clarity greeting must wait for Play')
    assert.equal(await slot.locator('#hh-greeting-acquaintance-consent').count(),0)
    const recording = page.waitForRequest(request=>new URL(request.url()).pathname.startsWith('/api/coaching/intro/'))
    await gate.locator('[data-coach-greeting-play]').click()
    const recordingUrl = new URL((await recording).url())
    assert.equal(recordingUrl.searchParams.get('archive'),'1','Play must use only the prerecorded archive')
    assert.ok(recordingUrl.pathname.includes('/'+locale+'/'))
    await primary.waitFor()
    releaseRecording()
    assert.equal(await primary.count(),1)
    assert.deepEqual(voice,[])
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    if (explicit) {
      await gate.locator('[data-coach-greeting-thematic]').click()
      await gate.locator('[data-coach-course-sheet="sessions"]').getByRole('button',{name:'Elige el tema de tu sesión'}).click()
      await gate.locator('[data-coach-topic-dialog] [data-coach-greeting-start]').click()
    } else if (locale==='en' && routeLocale===locale) {
      await slot.getByRole('button',{name:chatLabel.en,disabled:false}).waitFor()
      // Deliver both clicks in one JS turn, before any asynchronous guard settles.
      await primary.evaluate(button=>{button.click();button.click()})
    } else {
      await primary.click()
    }
    const rail = page.locator('[data-coach-progress-accordion]')
    await rail.waitFor({timeout:15000})
    assert.ok(requests.includes('/api/app/clarity-course/runs'),'Private run catalog must settle before launch')
    assert.equal(await page.locator('[data-coach-greeting-stage="session"]').count(),1)
    assert.equal(await rail.count(),1)
    assert.deepEqual(starts,[],'Selecting a protocol must not allocate a second run or start a provider')
    assert.equal(await rail.getAttribute('data-coach-contract-kind'),'course-ready')
    const tuple = {
      courseSessionId:await rail.getAttribute('data-coach-course-session-id'),
      courseScenarioVersion:await rail.getAttribute('data-coach-scenario-version'),
      dialogueRelease:await rail.getAttribute('data-coach-dialogue-release'),
    }
    assert.equal(tuple.courseSessionId,'clarity_day_1')
    const release = resolveClarityDialogueRelease(tuple.courseSessionId)
    assert.equal(tuple.dialogueRelease,release.id)
    const scenario = clarityReleaseScenario(tuple.courseSessionId,release.id,locale)
    assert.equal(tuple.courseScenarioVersion,scenario.version)
    const stages = await rail.locator('[data-group-progress]').evaluateAll(nodes=>nodes.map(node=>({
      id:node.dataset.stageId,label:node.title.split(' · ')[0],
    })))
    assert.deepEqual(stages,scenario.stages.map(({id,label})=>({id,label})))
    const opening = await rail.locator('[data-opening-step]').evaluateAll(nodes=>nodes.map(node=>node.dataset.openingStep))
    assert.deepEqual(opening,['invitation','name','continuity','focus','feelings','confirmation'])
    const checkpoints = scenario.fields.filter(field=>field.stage!=='contact').map(field=>field.id)
    const rendered = await rail.locator('[data-coach-course-progress] [data-course-field-status]').evaluateAll(nodes=>nodes.map(node=>node.dataset.stageId))
    assert.deepEqual(rendered,checkpoints)
    assert.equal(await rail.locator('[data-client-evidence]').count(),0,'Generic Key information must be absent')
    assert.equal(await rail.locator('[data-evidence-checked="true"]').count(),0,'No speech has been captured or verified')
    assert.equal(await rail.locator('[data-coach-minute-ruler]').getAttribute('aria-valuenow'),'0')
    if (routeLocale!==locale) {
      assert.ok(await language.isDisabled())
      assert.equal(await rail.getAttribute('lang'),locale)
    }
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    const protocol = assertDirectorAndDaybook(tuple,personaId,locale,checkpoints)
    savedView = {protocol,run:clarityRunSummary(createClarityRun({
      id:runId,ordinal:1,access:'free',protocolIds,createdAt:Date.parse(protocol.updatedAt),dialogueRelease:tuple.dialogueRelease,
    }))}
    await page.goto(origin+'/'+locale+'/app/daybook?program=clarity&courseRunId='+runId+'&clarityDay=1',{waitUntil:'domcontentloaded',timeout:90000})
    const document = page.locator('[data-clarity-run="'+runId+'"] [data-clarity-structured-protocol]')
    await document.waitFor({timeout:20000})
    assert.deepEqual(await document.locator('[data-clarity-protocol-status] dt strong').allTextContents(),protocol.rows.map(row=>row.label))
    assert.equal(await document.locator('[data-clarity-protocol-status="not_explored"]').count(),checkpoints.length)
    assert.deepEqual(errors,[])
    assert.deepEqual(voice,[])
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    return tuple
  } finally {
    releaseRecording()
    await context.close()
  }
}
