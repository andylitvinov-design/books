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
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {claritySessionTemplate} from '../lib/coaching/clarity-protocol-template.mjs'

const account = '12345678-1234-4234-8234-123456789012'
const runId = '12345678-1234-4234-8234-123456789010'
const protocolIds = [1,2,3].map(day=>'12345678-1234-4234-8234-12345678900'+day)
const sessionLabel = {en:/^Start coaching session/i, ru:/^Начать коучинг-сессию/i, es:/^Iniciar sesión de coaching/i}
const acquaintanceLabel = {en:'Let’s chat', ru:'Поболтать', es:'Charlar'}
const relaxLabel = {en:'Relax', ru:'Релакс', es:'Relajarse'}
const clarityRelease=resolveClarityDialogueRelease('clarity_day_1')
const clarityTemplate=authoredProtocolTemplates().find(({current,template})=>current&&template.sessionId==='clarity_day_1'&&template.releaseId===clarityRelease.id)?.template
assert.ok(claritySessionTemplate('clarity_day_1',clarityTemplate,clarityRelease.id),'Browser fixture uses the exact authored Clarity template')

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
  const sessionAudioRequests=[]
  const acquaintancePreviews=[]
  const voice = []
  let savedView = null
  let releaseRecording
  const recordingReady = new Promise(resolve=>{releaseRecording=resolve})
  try {
    // Catch acquisition even if the product swallows a rejected permission request.
    await context.addInitScript(()=>{
      window.__hhCaptureAttempts = 0
      window.__hhPlayedSessionAudio = []
      const play=HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play=function(...args){
        this.addEventListener('playing',()=>{
          if (this.currentSrc && new URL(this.currentSrc).searchParams.get('v')==='8') {
            window.__hhPlayedSessionAudio.push(new URL(this.currentSrc).pathname)
          }
        },{once:true})
        return play.apply(this,args)
      }
      if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value:async()=>{ window.__hhCaptureAttempts++; window.__hhMicGesture=navigator.userActivation?.isActive; throw new Error('Synthetic fixture has no microphone') },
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
        if (url.searchParams.get('v')==='8') sessionAudioRequests.push(url.pathname+url.search)
        await recordingReady
        return route.fulfill({contentType:'audio/wav',body:greetingWav()})
      }
      if (!url.pathname.startsWith('/api/')) return request.method()==='GET'?route.continue():route.abort()
      requests.push(url.pathname + url.search)
      if (request.method()==='POST' && url.pathname==='/api/app/my-coach/session') {
        const body=request.postDataJSON()
        if (body.entryKind==='acquaintance' && body.action==='prepare') {
          assert.equal(request.headers()['x-hh-account-id'],account)
          assert.equal(body.personaId,'merlin')
          assert.equal(body.locale,locale)
          acquaintancePreviews.push(body.action)
          return route.fulfill({json:{recovery:{proof:'isolated-preview',modes:['start'],facts:[]}}})
        }
      }
      if (request.method()==='POST' && ['/api/app/clarity-course/runs','/api/app/my-coach/session'].includes(url.pathname)) starts.push(url.pathname)
      if(url.pathname==='/api/app/my-coach/engines'&&routeLocale!==locale){
        return route.fulfill({json:{schema:'HH_MY_COACH_ENGINES_V1',clarity_live_ready:false,gemini_tts_free:true}})
      }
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
        assert.equal(request.headers()['x-hh-account-id'],account)
        const selected=url.searchParams.get('courseSessionId')
        if(selected){assert.equal(selected,'clarity_day_1');assert.equal(url.searchParams.get('personaId'),personaId)}
        return route.fulfill({json:url.searchParams.get('view')==='summary'?{
          drafts:[],nextCursor:null,...(selected?{clarityRegistryRequired:true,clarityProtocolTemplate:clarityTemplate}:{}),
        }:{}})
      }
      if (url.pathname==='/api/app/my-coach/acquaintance' && request.method()==='GET') {
        assert.equal(request.headers()['x-hh-account-id'], account)
        return route.fulfill({json:{encounter:null}})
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
    const primary = slot.getByRole('button',{name:sessionLabel[locale]})
    const meet = slot.locator('[data-coach-greeting-acquaintance]')
    const relax = slot.locator('[data-coach-greeting-relax]')
    assert.equal(await meet.count(),0)
    assert.equal(await relax.count(),0)
    assert.equal(await slot.locator('[data-coach-greeting-live-start]').count(),0,'All three actions must wait for portrait Play')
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
    assert.equal(await meet.count(),1)
    assert.equal(await relax.count(),1)
    assert.ok(await meet.isVisible())
    assert.ok(await relax.isVisible())
    assert.equal(await meet.locator('strong').innerText(),acquaintanceLabel[locale])
    assert.equal(await relax.locator('strong').innerText(),relaxLabel[locale])
    assert.equal(await meet.getAttribute('data-coach-greeting-action-seconds'),'180')
    assert.equal(await relax.getAttribute('data-coach-greeting-action-seconds'),'180')
    assert.equal(await relax.getAttribute('data-coach-greeting-action-session'),'anti_stress_mini')
    assert.equal(await relax.getAttribute('data-coach-greeting-action-version'),'hh-anti-stress-mini-v1')
    assert.equal(await relax.getAttribute('data-coach-greeting-action-mode'),'therapy')
    if(!explicit&&routeLocale===locale){
      for(const width of [320,390,430]){
        await page.setViewportSize({width,height:844})
        const [chatBox,relaxBox,mainBox]=await Promise.all([meet.boundingBox(),relax.boundingBox(),primary.boundingBox()])
        assert.ok(chatBox&&relaxBox&&mainBox)
        assert.ok(Math.abs(chatBox.width-relaxBox.width)<=1,'Compact controls must be equal width')
        assert.ok(Math.abs(chatBox.y-relaxBox.y)<=1,'Compact controls must share the top row')
        for(const box of [chatBox,relaxBox])assert.ok(box.height>=50&&box.height<=56,'Compact controls retain approved height')
        const gap=relaxBox.x-chatBox.x-chatBox.width
        assert.ok(gap>=7.5&&gap<=12.5,'Compact controls retain the approved gap')
        assert.ok(Math.abs(mainBox.x-chatBox.x)<=1)
        assert.ok(Math.abs(mainBox.x+mainBox.width-relaxBox.x-relaxBox.width)<=1,'Main action spans both controls')
        assert.ok(mainBox.y>=Math.max(chatBox.y+chatBox.height,relaxBox.y+relaxBox.height)+7.5)
        assert.ok(mainBox.x>=0&&mainBox.x+mainBox.width<=width+1,'Actions remain within the mobile viewport')
      }
      await page.setViewportSize({width:390,height:844})
    }
    const beforeMini=page.url()
    await relax.click()
    await slot.locator('[data-coach-greeting-mini-unavailable="true"]').waitFor()
    assert.equal(await gate.locator('[data-anti-stress-mini-preview]').getAttribute('open'),'')
    assert.equal(page.url(),beforeMini,'Unavailable Mini must not navigate into a full course or generic chat')
    assert.equal(await slot.locator('[data-coach-greeting-live-start]').getAttribute('data-coach-greeting-session-id'),'clarity_day_1')
    assert.deepEqual(starts,[])
    assert.deepEqual(voice,[])
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    const entryDocumentTime=await page.evaluate(()=>performance.timeOrigin)
    const expectSessionAudio=!explicit && (locale!=='en' || routeLocale!==locale)
    const shortAudio='/api/coaching/intro/'+locale+'/'+personaId+'?v=8'+(routeLocale!==locale?'':'&archive=1')
    const shortRequest=expectSessionAudio?page.waitForRequest(request=>{
      const url=new URL(request.url())
      return url.pathname+url.search===shortAudio && request.method()==='GET'
    }):null
    if (explicit) {
      await gate.locator('[data-coach-greeting-thematic]').click()
      await gate.locator('[data-coach-course-sheet="sessions"]').getByRole('button',{name:'Elige el tema de tu sesión'}).click()
      await gate.locator('[data-coach-topic-dialog] [data-coach-greeting-start]').click()
    } else if (locale==='en' && routeLocale===locale) {
      await slot.getByRole('button',{name:sessionLabel.en,disabled:false}).waitFor()
      // Deliver both clicks in one JS turn, before any asynchronous guard settles.
      await primary.evaluate(button=>{button.click();button.click()})
    } else {
      await primary.click()
    }
    if (shortRequest) {
      await shortRequest
      await page.waitForFunction(path=>window.__hhPlayedSessionAudio.includes(path),shortAudio.split('?')[0],{timeout:15000})
    }
    assert.deepEqual(sessionAudioRequests,expectSessionAudio?[shortAudio]:[])
    const rail = page.locator('[data-coach-progress-accordion]')
    await rail.waitFor({timeout:15000})
    assert.equal(await page.evaluate(()=>performance.timeOrigin),entryDocumentTime,'The one main action must not reload the document')
    assert.equal(new URL(page.url()).pathname,'/'+routeLocale+'/coaching/sessions','The main tap must retain the current document and selected language')
    assert.equal(new URL(page.url()).searchParams.has('clarityDay'),false,'Prepared generic entry must not reload through a second greeting')
    assert.ok(requests.some(path=>path.startsWith('/api/app/my-coach/draft?')&&new URL(path,origin).searchParams.get('courseSessionId')==='clarity_day_1'),'Selected Clarity template is read before entry')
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
    const course = resolveCoachDialogueCourseContract(tuple.courseSessionId,locale,undefined,tuple.dialogueRelease)
    const titles = await rail.locator('[data-course-field-status] > b').allTextContents()
    assert.deepEqual(titles.map(title=>title.split(' · ')[0]),course.schema.checkpoints.map(row=>row.label))
    assert.ok(titles.every(title=>!/[?¿]/.test(title)),'Checklist rows must show field titles')
    const autosave = await page.locator('[data-coach-autosave-status]').count()
    assert.equal(await rail.locator('[data-coach-draft-local-note]').count(),autosave?0:1)
    assert.equal(await rail.locator('[data-client-evidence]').count(),0,'Generic Key information must be absent')
    assert.equal(await rail.locator('[data-evidence-checked="true"]').count(),0,'No speech has been captured or verified')
    assert.equal(await rail.locator('[data-coach-minute-ruler]').getAttribute('aria-valuenow'),'0')
    if (routeLocale!==locale) {
      assert.ok(await language.isDisabled())
      assert.equal(await rail.getAttribute('lang'),locale)
    }
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    const protocol = assertDirectorAndDaybook(tuple,personaId,locale,checkpoints)
    if(locale==='ru'&&routeLocale===locale&&!explicit){
      const dock=page.locator('[data-coach-call-dock]')
      assert.equal(await dock.locator('[data-coach-course-opening-replay]').count(),1)
      assert.equal(await page.locator('[data-coach-hero-play]').count(),0)
      const composer=page.locator('[data-coach-composer-field]')
      await composer.fill('Да, я готов начать.')
      await composer.locator('..').locator('button[type=submit]').click()
      const textMode=dock.locator('[data-coach-course-text-only]')
      await textMode.waitFor({state:'attached'})
      // The mobile composer retains focus after Send and hides the voice
      // controls while typing. Dismiss it before checking the visible dock.
      await composer.blur()
      await textMode.waitFor()
      assert.equal(await dock.locator('[data-coach-course-opening-replay], [data-gemini-free-live-audio]').count(),0)
      assert.equal(await page.locator('[data-coach-hero-play]').count(),0)
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    }

    savedView = {protocol,run:clarityRunSummary(createClarityRun({
      id:runId,ordinal:1,access:'free',protocolIds,createdAt:Date.parse(protocol.updatedAt),dialogueRelease:tuple.dialogueRelease,
    }))}
    await page.goto(origin+'/'+locale+'/app/daybook?program=clarity&courseRunId='+runId+'&clarityDay=1',{waitUntil:'domcontentloaded',timeout:90000})
    const document = page.locator('[data-clarity-run="'+runId+'"] [data-clarity-structured-protocol]')
    await document.waitFor({timeout:20000})
    assert.deepEqual(await document.locator('[data-clarity-protocol-status] dt strong').allTextContents(),protocol.rows.map(row=>row.label))
    assert.equal(await document.locator('[data-clarity-protocol-status="not_explored"]').count(),checkpoints.length)
    if (routeLocale===locale && !explicit) {
      savedView=null
      // Even an explicit Clarity link can enter the native acquaintance flow
      // with the same coach and just one tap after portrait Play.
      await page.goto(origin+'/'+locale+'/coaching/sessions?coach='+personaId+'&clarityDay=1',{waitUntil:'domcontentloaded',timeout:90000})
      await gate.locator('[data-coach-greeting-play]').click()
      await meet.click()
      const startAcquaintance=page.locator('[data-coach-fresh-s00]').getByRole('button',{
        name:{en:'Start introduction',ru:'Начать знакомство',es:'Comenzar presentación'}[locale],exact:true,
      })
      await startAcquaintance.waitFor({timeout:15000})
      assert.deepEqual(acquaintancePreviews,['prepare'])
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.deepEqual(starts,[])
      await startAcquaintance.click()
      await page.locator('[data-coach-session-kind="acquaintance"]').waitFor({timeout:15000})
      assert.equal(await gate.count(),0)
      const destination=new URL(page.url())
      assert.equal(destination.searchParams.get('coach'),personaId)
      assert.equal(destination.searchParams.get('greetingProgram'),'acquaintance')
      assert.equal(destination.searchParams.has('clarityDay'),false)
      // A clean URL or reload carries no authority to reopen acquaintance
      // or the microphone. Its other button still identifies Goal Clarity.
      await page.reload({waitUntil:'domcontentloaded'})
      await gate.locator('[data-coach-greeting-play]:enabled').waitFor()
      assert.equal(await meet.count(),0)
      assert.equal(await relax.count(),0)
      assert.equal(await slot.locator('[data-coach-greeting-live-start]').count(),0)
      assert.equal(await page.locator('[data-coach-session-kind="acquaintance"]').count(),0)
      await gate.locator('[data-coach-greeting-play]').click()
      await primary.waitFor()
      assert.equal(await primary.getAttribute('data-coach-greeting-session-id'),'clarity_day_1')
      assert.match(await primary.getAttribute('aria-label'),sessionLabel[locale])
      assert.equal(await relax.count(),1)
      assert.equal(await meet.count(),1)
      assert.deepEqual(starts,[])
    }
    assert.deepEqual(errors,[])
    assert.deepEqual(voice,[])
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    if(locale==='en'&&routeLocale===locale&&!explicit){
      // The isolated server offers only the course relay. Its ordinary token
      // path stays disabled. Deny the synthetic mic before any external I/O.
      savedView=null
      await page.route('**/api/app/my-coach/engines',route=>route.fulfill({json:{
        schema:'HH_MY_COACH_ENGINES_V1',gemini_live_free:false,clarity_live_ready:true,
      }}))
      await page.goto(origin+'/en/coaching/sessions?coach='+personaId,{waitUntil:'domcontentloaded',timeout:90000})
      await gate.locator('[data-coach-greeting-play]').click()
      await gate.locator('#hh-greeting-course-voice').waitFor()
      assert.equal(await primary.getAttribute('aria-describedby'),'hh-greeting-course-voice')
      assert.match(await gate.locator('#hh-greeting-course-voice').innerText(),/Google Free may use inputs/)
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      await primary.click()
      await page.waitForFunction(()=>window.__hhCaptureAttempts===1)
      assert.notEqual(await page.evaluate(()=>window.__hhMicGesture),false,'Capture must start in the session tap')
      assert.equal(await rail.getAttribute('data-coach-course-session-id'),'clarity_day_1')
      assert.equal(await rail.locator('[data-coach-minute-ruler]').getAttribute('aria-valuenow'),'0')
      assert.deepEqual(starts,[])
      assert.deepEqual(voice,[])
      assert.deepEqual(errors,[])

      // A failed catalog lookup and a confirmed saved draft each have their
      // own action. Retrying must not start a new session or touch the mic.
      let catalogReady=false
      const run=clarityRunSummary(createClarityRun({id:runId,ordinal:1,access:'free',
        protocolIds,createdAt:Date.parse(protocol.updatedAt),dialogueRelease:tuple.dialogueRelease}))
      await page.route('**/api/app/clarity-course/runs',route=>{
        assert.equal(route.request().headers()['x-hh-account-id'],account)
        return catalogReady?route.fulfill({json:{runs:[run],hasMore:false}}):
          route.fulfill({status:503,json:{error:'SYNTHETIC_OFFLINE'}})
      })
      await page.route('**/api/app/my-coach/draft?view=summary*',route=>route.fulfill({json:{
        drafts:[{id:protocolIds[0],courseRunId:runId,courseSessionId:'clarity_day_1',personaId,turnCount:2,updatedAt:protocol.updatedAt}],
        nextCursor:null,
      }}))
      await page.goto(origin+'/en/coaching/sessions?coach='+personaId,{waitUntil:'domcontentloaded',timeout:90000})
      await gate.locator('[data-coach-greeting-play]').click()
      const retry=slot.getByRole('button',{name:/^Retry session lookup/i})
      await retry.waitFor()
      catalogReady=true
      await retry.click()
      await slot.getByRole('button',{name:/^Continue session/i}).waitFor()
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.equal(await gate.locator('#hh-greeting-course-voice').count(),0)
      assert.deepEqual(starts,[])
    }
    return tuple
  } finally {
    releaseRecording()
    await context.close()
  }
}
