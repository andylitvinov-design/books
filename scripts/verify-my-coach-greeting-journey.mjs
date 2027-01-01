import {STANDARD_SCENARIO_GROUP,ADDITIONAL_PROGRAM_GROUPS} from '../lib/coaching/standard-scenario-public.mjs'
import {COACH_MENU_IDS} from '../lib/coaching/my-coach-course-menu.mjs'
import {scenarioModuleIds} from '../lib/coaching/scenario-module-catalog.mjs'
import {verifyNewYearGuidedJourney} from './verify-new-year-dream-journey.mjs'
// Exercise the shipped route, React event handlers and pre-answer rail with an
// isolated account fixture. No customer record, microphone or provider is used.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {resolveClarityDialogueRelease} from '../lib/coaching/clarity-scenario-releases.mjs'
import {basicGoalChecklistLabel} from '../lib/coaching/basic-coaching-measurements.mjs'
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
const sessionLabel = {en:/^Coaching session/i, ru:/^Коучинг сессия/i, es:/^Sesión de coaching/i}
const acquaintanceLabel = {en:'Meet me', ru:'Знакомство', es:'Conóceme'}
const relaxLabel = {en:'Relax chat', ru:'Релакс-чат', es:'Chat de relajación'}
const clarityRelease=resolveClarityDialogueRelease('clarity_day_1')
const clarityTemplate=authoredProtocolTemplates().find(({current,template})=>current&&template.sessionId==='clarity_day_1'&&template.releaseId===clarityRelease.id)?.template
assert.ok(claritySessionTemplate('clarity_day_1',clarityTemplate,clarityRelease.id),'Browser fixture uses the exact authored Clarity template')

function greetingWav(seconds=12) {
  const rate = 8000
  const body = Buffer.alloc(44 + seconds * rate * 2)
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

// Exercise an expired account on a bookmarked bound entry. Authentication uses
// an intercepted HTTPS hop; no real Google account or private record is used.
export async function verifyDirectCoachingGuestEntry(browser,origin,locale){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const path='/'+locale+'/coaching/sessions?coach=merlin&clarityDay=2&courseRunId='+runId+'&entry=express-coaching'
  const oauthUrl='https://my-coach-oauth.invalid/return'
  let signedIn=false
  const authorizations=[],starts=[],errors=[]
  try{
    await context.addInitScript(()=>{
      window.__hhCaptureAttempts=0
      if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{
        value:async()=>{window.__hhCaptureAttempts++;throw new Error('Synthetic fixture has no microphone')},
      })
    })
    await context.routeWebSocket('**/*',socket=>{if(!socket.url().includes('/_next/'))starts.push(socket.url());socket.close()})
    await context.route('**/*',route=>{
      const request=route.request(),url=new URL(request.url())
      if(request.url()===oauthUrl&&request.method()==='GET'){
        signedIn=true
        return route.fulfill({status:302,headers:{location:origin+path+'&hh_resume=my-coach-action'}})
      }
      if(url.origin!==origin)return route.abort()
      if(!url.pathname.startsWith('/api/'))return request.method()==='GET'?route.continue():route.abort()
      if(url.pathname==='/api/app/bootstrap')return signedIn?
        route.fulfill({json:{account:{id:account,onboardingState:'active'},results:[],runs:[],requests:[],consents:[],services:[]}}):
        route.fulfill({status:401,json:{error:'AUTH_REQUIRED'}})
      if(url.pathname==='/api/app/auth/status')return signedIn?route.fulfill({json:url.searchParams.get('view')==='my-coach'?{authenticated:true,onboardingState:'active'}:{authenticated:true}}):route.fulfill({status:401,json:{error:'AUTH_REQUIRED'}})
      if(url.pathname==='/api/app/auth/start'){
        assert.equal(request.method(),'POST')
        const body=request.postDataJSON()
        assert.equal(body.returnPath,path,'Google continuation must retain the exact bound entry')
        assert.equal(body.locale,locale)
        assert.equal(body.continueTo,'my-coach-action')
        assert.equal(body.provider,'google')
        authorizations.push(body.returnPath)
        return route.fulfill({json:{redirectUrl:oauthUrl}})
      }
      if(url.pathname==='/api/app/my-coach/engines')return route.fulfill({json:{
        schema:'HH_MY_COACH_ENGINES_V1',native_free_owner:false,native_practice_access:signedIn,
        standard_module_live:signedIn,clarity_live_ready:false,
      }})
      if(/\/(?:live-token|live-context|live-checkpoint|session)$/.test(url.pathname)||request.method()!=='GET'&&/^\/api\/app\/(?:my-coach\/|clarity-course)/.test(url.pathname))starts.push(url.pathname)
      return route.fulfill({status:503,json:{error:'SYNTHETIC_OFFLINE'}})
    })
    const page=await context.newPage()
    page.on('pageerror',error=>errors.push(error.message))
    // Owner regression: Samir's upper Chat must be a real, independent touch
    // target, not the lower course's Express Analysis intake or a stale RSC view.
    await page.goto(origin+'/'+locale+'/coaching/sessions?coach=genie&greetingProgram=clarity&greetingTopic=introductory',{waitUntil:'domcontentloaded',timeout:90000})
    const shortcut=page.locator('a[data-coach-open-written-chat]')
    await shortcut.waitFor({state:'attached',timeout:20000})
    await page.locator('[data-coach-portrait-mode-switch]').waitFor({state:'visible'})
    assert.equal(await shortcut.isVisible(),false,'No upper Chat on general portrait')
    const href=new URL(await shortcut.getAttribute('href'),origin)
    assert.equal(href.pathname,'/'+locale+'/coaching/sessions')
    assert.equal(href.searchParams.get('coach'),'genie')
    assert.equal(href.searchParams.get('entry'),'written-chat')
    assert.equal(href.searchParams.has('greetingTopic'),false)
    assert.equal(href.searchParams.has('express'),false)
    await page.goto(href.href,{waitUntil:'domcontentloaded',timeout:20000})
    await page.locator('[data-my-coach-live-dialogue="genie"][data-coach-written-chat="true"] [data-coach-channel-entry="written-chat"]').waitFor({state:'visible',timeout:20000})
    assert.equal(await page.locator('[data-my-coach-greeting-gate]').count(),0)
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    assert.deepEqual(starts,[],'Opening written chat is not consent to start voice or a provider')
    assert.deepEqual(authorizations,[])
    await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:90000})
    const signIn=page.locator('[data-coach-direct-coaching-sign-in]')
    await signIn.waitFor({timeout:20000})
    await page.waitForFunction(()=>!document.querySelector('[data-coach-direct-coaching-sign-in]')?.disabled)
    assert.equal(await page.locator('[data-coach-greeting-cinema]').count(),0)
    assert.equal(await page.locator('[data-coach-direct-coaching-start]').count(),0)
    assert.deepEqual(authorizations,[])
    assert.deepEqual(starts,[])
    await signIn.click()
    const dialog=page.locator('[data-hh-google-join="coach"]')
    await dialog.waitFor()
    const returned=page.waitForNavigation({waitUntil:'domcontentloaded',timeout:20000})
    await dialog.locator('[data-hh-google-join-action]').click()
    await returned
    await page.locator('[data-coach-direct-coaching-start]').waitFor({timeout:20000})
    await page.waitForFunction(()=>!new URL(location.href).searchParams.has('hh_resume'))
    assert.equal(page.url(),origin+path)
    assert.equal(await signIn.count(),0)
    assert.equal(await page.locator('[data-coach-greeting-cinema]').count(),0)
    assert.deepEqual(authorizations,[path])
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    assert.deepEqual(starts,[],'Signing in cannot start or resume a session or provider')
    if(locale!=='es'){
      // The same signed-in member can see the disclosure and start control on
      // Dion's Tarot page. Merely opening the page cannot grant mic consent.
      await page.route('**/api/app/my-coach/protocol?view=greeting-identity*',route=>route.fulfill({json:{
        preferredName:'',hasPreviousProtocol:false,entryContext:{},entryMemoryEnabled:false,
      }}))
      await page.route('**/api/app/my-coach/draft?view=summary*',route=>route.fulfill({json:{drafts:[],nextCursor:null}}))
      await page.goto(origin+'/'+locale+'/coaching/sessions?coach=dion&goalCourse=module_tarot_session_v1',{waitUntil:'domcontentloaded'})
      await page.locator('#hh-profile-live-voice-notice').waitFor({state:'visible',timeout:20000})
      const start=page.locator('[data-coach-profile-chat][data-coach-selected-format="module_tarot_session_v1"]:enabled')
      await start.waitFor({state:'visible',timeout:20000})
      assert.equal(await start.getAttribute('aria-describedby'),'hh-profile-live-voice-notice')
      // Exercise the same member switching from Tarot to New Year. Both
      // formats must keep the voice disclosure and the one Chat control.
      await page.locator('button[data-coach-greeting-course-badge]').click()
      await page.locator('[data-coach-session-option="new-year-dream-session"] [data-coach-session-option-choose]').click()
      const meditation=page.locator('[data-coach-profile-chat][data-coach-selected-format="new-year-dream-session"]:enabled')
      await meditation.waitFor({state:'visible',timeout:20000})
      assert.equal((await meditation.innerText()).trim(),locale==='ru'?'Чат':'Chat')
      assert.equal(await meditation.getAttribute('aria-describedby'),'hh-profile-live-voice-notice')
      assert.ok(await page.locator('p#hh-profile-live-voice-notice').isVisible())
      assert.equal(await page.locator('[data-coach-portrait-voice-status],[data-new-year-dream-practice]').count(),0)
      assert.equal(await page.locator('[data-coach-direct-coaching]').count(),0)
      assert.equal(await signIn.count(),0)
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.deepEqual(starts,[])
    }
    assert.deepEqual(errors,[])
  }finally{await context.close()}
}

// Only the exact current portrait and its explicit next destination may read
// the synthetic Clarity draft during the arrow transition. Never authorize
// a POST, different lesson, account, or arbitrary persona through this rule.
function greetingDraftReadScope(selected, requestedCoach, activeCoach, pendingCoach, practice=false) {
  const otherCoach=practice?'mira':'harry'
  return selected==='clarity_day_1'&&(requestedCoach===activeCoach||(
    pendingCoach!==null&&requestedCoach===pendingCoach&&
    ((activeCoach==='merlin'&&pendingCoach===otherCoach)||(activeCoach===otherCoach&&pendingCoach==='merlin'))
  ))
}


export async function verifyMyCoachGreetingJourney(browser, origin, locale, {explicit=false,routeLocale=locale}={}) {
  const context = await browser.newContext({
    viewport:{width:390,height:844}, isMobile:true, hasTouch:true, serviceWorkers:'block',
  })
  const requests = []
  const starts = []
  const sessionAudioRequests=[]
  const practiceAudioRequests=[]
  const practiceVideoRequests=[]
  const merlinPracticeUrl='https://carmen-diaries-media.pages.dev/practice/ru/merlin-c4374a0d.mp4'
  const acquaintancePreviews=[]
  const voice = []
  const errors = []
  const personaId = 'merlin'
  let activeDraftCoach=personaId,pendingDraftCoach=null,practiceDraftRead=false
  let page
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
          if (this.currentSrc) {
            const url=new URL(this.currentSrc)
            if (url.pathname.startsWith('/api/coaching/intro/')&&['7','8','9','11','12','13','14'].includes(url.searchParams.get('v'))&&url.searchParams.get('archive')==='1') window.__hhPlayedSessionAudio.push(url.pathname+url.search)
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
      if (url.href===merlinPracticeUrl) practiceVideoRequests.push(url.href)
      if (url.origin!==origin) return route.abort()
      if (url.pathname.startsWith('/api/coaching/intro/')) {
        if (['7','8','9','11','12','13','14'].includes(url.searchParams.get('v'))&&url.searchParams.get('archive')==='1') sessionAudioRequests.push(url.pathname+url.search)
        await recordingReady
        return route.fulfill({contentType:'audio/wav',body:greetingWav(['7','8','9','11','12','13','14'].includes(url.searchParams.get('v'))?4:12)})
      }
      if(url.pathname.startsWith('/api/coaching/profile-meditation/')){
        practiceAudioRequests.push(url.pathname+url.search)
        return route.fulfill({status:404,json:{error:'PRACTICE_AUDIO_UNAVAILABLE'}})
      }
      if (!url.pathname.startsWith('/api/')) return request.method()==='GET'?route.continue():route.abort()
      requests.push(url.pathname + url.search)
      if (request.method()==='POST' && url.pathname==='/api/app/my-coach/session') {
        const body=request.postDataJSON()
        if (body.entryKind==='acquaintance' && body.action==='prepare-text') {
          assert.equal(request.headers()['x-hh-account-id'],account)
          assert.equal(body.personaId,'merlin')
          assert.equal(body.locale,locale)
          acquaintancePreviews.push(body.action)
          return route.fulfill({json:{recovery:{proof:'isolated-preview',modes:['start'],facts:[]}}})
        }
      }
      if (request.method()==='POST' && ['/api/app/clarity-course/runs','/api/app/my-coach/session'].includes(url.pathname)) starts.push(url.pathname)
      if(url.pathname==='/api/app/my-coach/engines'){
        // Keep the private fallback fixture isolated from the public voice flow.
        return route.fulfill({json:{schema:'HH_MY_COACH_ENGINES_V1',native_free_owner:false,native_practice_access:false,clarity_live_ready:false,gemini_tts_free:routeLocale!==locale}})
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
        if(selected)assert.ok(greetingDraftReadScope(selected,url.searchParams.get('personaId'),activeDraftCoach,pendingDraftCoach,practiceDraftRead),'Draft GET must bind to the current or explicitly requested adjacent portrait')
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
    page = await context.newPage()
    page.on('pageerror',error=>errors.push(error.message))
    // The unbound portrait is a distinct public quick-action entry. Retain the
    // full course journey below by opening its explicit program selection.
    if(!explicit)for(const suffix of ['', '&greetingProgram=clarity&greetingTopic=introductory']){
      await page.goto(origin+'/'+routeLocale+'/coaching/sessions?coach='+personaId+suffix,{waitUntil:'domcontentloaded',timeout:90000})
      const quick=page.locator('[data-my-coach-greeting-gate="'+personaId+'"] [data-coach-approved-quick-actions]')
      await quick.waitFor({state:'attached'})
      assert.equal(await quick.locator('[data-coach-greeting-relax]').count(),1)
      assert.equal(await quick.locator('button[data-coach-greeting-relax], button[data-coach-quick-goal], a').count(),4)
      assert.equal(await quick.locator('[data-coach-quick-pro-relax]').getAttribute('href'),'/'+routeLocale+'/my-coach/programs/advanced-anti-stress?coach='+personaId)
      assert.equal(await quick.locator('[data-coach-quick-pro-dreams]').getAttribute('href'),'/'+routeLocale+'/my-coach/programs/dreams-coaching?coach='+personaId)
      assert.equal(await page.locator('[data-coach-greeting-player], [data-coach-greeting-tiles]').count(),0)
      assert.equal(await quick.locator('button[data-coach-quick-goal]').count(),1)
      assert.equal(await quick.locator('[data-coach-quick-goal]').getAttribute('href'),null)
      assert.equal(await quick.getAttribute('aria-hidden'),'true')
      assert.equal(await quick.getAttribute('data-greeting-actions-visible'),'false')
      // Owner 13 Dec: centered Play, avatar profile, Coach / Practice switch,
      // independent conversation entry and original hidden course offers.
      const profile=page.locator('[data-coach-profile-v2="true"]')
      await profile.waitFor({state:'visible'})
      const presentationPlay=profile.locator('[data-coach-greeting-play]')
      const sideRail=profile.locator('[data-coach-profile-rail]')
      const chat=profile.locator('[data-coach-profile-chat]')
      assert.equal(await presentationPlay.count(),1)
      assert.equal((await presentationPlay.innerText()).trim(),'','Play has no visible text')
      assert.ok(await presentationPlay.getAttribute('aria-label'),'Icon-only Play has an accessible name')
      const profileLanguage=await page.locator('[data-coach-language-control] select').inputValue()
      const avatar=profile.locator('[data-coach-profile-avatar]')
      const replay=profile.locator('[data-coach-portrait-mode-switch]')
      const toolbarLabels={en:['Categories','Coach','Practice'],ru:['Категории','Коуч','Практика'],es:['Categorías','Coach','Práctica']}[profileLanguage]
      const category=profile.locator('[data-coach-feed-category-trigger]')
      const coachView=replay.locator('[data-coach-portrait-view="coach"]')
      const practiceView=replay.locator('[data-coach-portrait-view="practice"]')
      await coachView.and(replay.locator('button:enabled')).waitFor()
      const toolbarControls=[category,coachView,practiceView]
      for(const [index,control] of toolbarControls.entries()){
        assert.equal(await control.getAttribute('aria-label'),toolbarLabels[index])
        assert.equal((await control.innerText()).trim(),'','The portrait toolbar uses icons without visible text')
        const target=await control.boundingBox()
        assert.ok(target&&target.width>=44&&target.height>=44,'Each icon has a separate 44px touch target')
      }
      const visibleHeight=await replay.evaluate(node=>parseFloat(getComputedStyle(node,'::before').height))
      assert.ok(visibleHeight>=36&&visibleHeight<=39,'The visible track is approximately 38px high')
      await category.focus()
      await category.press('Enter')
      const categorySheet=page.getByRole('dialog',{name:toolbarLabels[0]})
      await categorySheet.waitFor()
      assert.equal(await category.getAttribute('aria-expanded'),'true')
      assert.equal(await categorySheet.locator('[data-coach-feed-category-choice]').count(),4)
      await page.keyboard.press('Escape')
      await categorySheet.waitFor({state:'hidden'})
      await page.waitForFunction(()=>{
        const trigger=document.querySelector('[data-coach-feed-category-trigger]')
        return document.activeElement===trigger&&trigger.getAttribute('aria-expanded')==='false'
      })
      assert.equal(await profile.locator('[data-coach-profile-replay], [data-coach-resume-trigger]').count(),0)
      assert.equal(await page.locator('[data-coach-open-written-chat]').isVisible(),false)
      assert.equal(await page.locator('[data-coach-inline-profile]').count(),0)
      assert.equal(await avatar.count(),1)
      assert.equal(await avatar.getAttribute('href'),'/'+routeLocale+'/my-coach/profile/'+personaId)
      assert.equal(await replay.count(),1)
      assert.equal(await profile.getAttribute('data-coach-profile-swipe'),'true')
      assert.equal(await profile.locator('[data-coach-settings-trigger]').count(),1)
      assert.equal(await sideRail.locator('[data-coach-profile-share]').count(),1)
      assert.equal(await chat.isVisible(),true)
      assert.equal(await chat.getAttribute('data-coach-selected-format'),'smart-start')
      // click() scrolls automatically and can hide an offscreen primary action.
      assert.ok(await chat.evaluate(button=>{
        const r=button.getBoundingClientRect()
        return r.left>=innerWidth/2&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
          button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
      }),'Chat must be fully visible and tappable on the right before scrolling')
      await chat.click()
      const smartDialog=page.locator('[data-coach-smart-start-session]')
      await smartDialog.waitFor({state:'visible'})
      assert.equal(await page.locator('[data-coach-smart-start-dialog]').count(),0)
      assert.equal(await smartDialog.locator('[data-smart-start-step]').getAttribute('data-smart-start-step'),'intent')
      assert.equal(await smartDialog.getByRole('checkbox').count(),0)
      const smartBefore=page.url()
      // This public/unauthenticated journey has no approved voice; manual selection is explicit.
      await smartDialog.locator('[data-smart-start-manual]').click()
      await smartDialog.locator('[data-smart-start-text]').fill('Express Relax')
      await smartDialog.locator('[data-smart-start-text-choose]').click()
      assert.equal(await smartDialog.locator('[data-smart-start-step]').getAttribute('data-smart-start-step'),'confirm')
      assert.ok(await smartDialog.locator('[data-smart-start-confirm]').isVisible())
      assert.equal(page.url(),smartBefore);assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      await smartDialog.locator('[data-native-hero-back]').click();await smartDialog.waitFor({state:'hidden'})
      assert.equal(page.url(),smartBefore)
      const [frame,playBox,railBox,chatBox]=await Promise.all([
        profile.locator('[data-coach-greeting-media-frame]').boundingBox(),
        presentationPlay.boundingBox(),sideRail.boundingBox(),chat.boundingBox(),
      ])
      assert.ok(frame&&playBox&&railBox&&chatBox,'Profile controls have rendered geometry')
      const card=await profile.boundingBox()
      const motionFrame=await profile.locator('[data-coach-motion-context="greeting"]').boundingBox()
      const viewportFrameHeight=await profile.evaluate(el=>{
        const probe=document.createElement('div')
        probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;height:max(620px,var(--hh-coach-visible-height,100dvh))'
        el.append(probe)
        const height=probe.getBoundingClientRect().height
        probe.remove()
        return height
      })
      assert.ok(card&&Math.abs(frame.y-card.y)<=2&&Math.abs(frame.x-card.x)<=2&&Math.abs(frame.width-card.width)<=2,'The media begins at the top of the full-width profile')
      assert.ok(viewportFrameHeight>=600&&Math.abs(frame.height-viewportFrameHeight)<=2,'Media fills the visible profile and does not grow with hidden course actions')
      assert.ok(motionFrame&&Math.abs(motionFrame.height-frame.height)<=2&&Math.abs(motionFrame.width-frame.width)<=2,'Actual motion fills the stable viewport frame')
      const poster=profile.locator('[data-coach-motion-context="greeting"] > img').first()
      assert.equal(await poster.getAttribute('fetchpriority'),'high')
      assert.equal(await poster.getAttribute('loading'),'eager')
      const [nameBox,avatarBox,replayBox]=await Promise.all([profile.locator('[data-coach-profile-identity-row] h2').boundingBox(),avatar.boundingBox(),replay.boundingBox()])
      assert.ok(nameBox&&avatarBox&&replayBox,'Identity and Replay have rendered geometry')
      assert.ok(playBox.height>=64&&Math.abs(playBox.x+playBox.width/2-frame.x-frame.width/2)<=3&&Math.abs(playBox.y+playBox.height/2-nameBox.y-nameBox.height/2)<=3,'Play is centered at name height')
      assert.ok(avatarBox.width>=44&&avatarBox.x+avatarBox.width<=nameBox.x+1&&replayBox.width>=44&&replayBox.x>frame.x+frame.width/2&&replayBox.y<railBox.y,'Avatar is left of name; Replay is above right rail')
      assert.ok(chatBox.height>=44&&chatBox.x+chatBox.width<=frame.x+frame.width+2,'Talk touch target fits inside profile')
      const favorite=sideRail.locator('[data-coach-profile-favorite]')
      if(await favorite.count()){
        // A server-visible button must wait for the real client handler and
        // restored storage; the first enabled tap must persist without a retry.
        await sideRail.locator('[data-coach-profile-favorite]:enabled').waitFor({state:'visible'})
        const was=await favorite.getAttribute('aria-pressed')
        for(const expected of [was==='true'?'false':'true',was]){
          await favorite.click()
          await sideRail.locator('[data-coach-profile-favorite][aria-pressed="'+expected+'"]').waitFor({state:'attached',timeout:5000})
          assert.equal(await favorite.getAttribute('aria-pressed'),expected)
          assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem('hh-my-coach-favorites-v1')||'[]').includes(id),personaId),expected==='true')
        }
      }
      // Check both arrow controls and React touch-event wiring in Chromium/WebKit.
      // These are synthetic DOM touch sequences, not a physical iPhone gesture.
      const dispatchSwipe=async(surface,dx,dy)=>{
        await surface.evaluate((target,{dx,dy})=>{
          const box=target.getBoundingClientRect()
          const x=box.left+box.width/2-dx/2,y=box.top+box.height/2
          const point=(clientX,clientY)=>({identifier:7,target,clientX,clientY})
          const start=point(x,y),end=point(x+dx,y+dy)
          const send=(type,touches,changedTouches)=>{
            const event=new Event(type,{bubbles:true,cancelable:true})
            Object.defineProperties(event,{touches:{value:touches},changedTouches:{value:changedTouches}})
            target.dispatchEvent(event)
          }
          send('touchstart',[start],[start])
          send('touchmove',[end],[end])
          send('touchend',[],[end])
        },{dx,dy})
      }
      await profile.locator('[data-coach-portrait-view="practice"]:enabled').click()
      const practiceMode=page.locator('[data-coach-portrait-mode="practice"]')
      await practiceMode.waitFor()
      assert.equal(await profile.locator('[data-coach-portrait-view="practice"]').getAttribute('aria-pressed'),'true')
      assert.equal(await profile.locator('[data-coach-profile-chat]').count(),0)
      const practiceVideo=practiceMode.locator('[data-coach-greeting-media-frame] video')
      if(profileLanguage==='ru'){
        await practiceVideo.waitFor({state:'attached'})
        assert.equal(await practiceVideo.getAttribute('src'),null)
        assert.equal(await practiceVideo.getAttribute('preload'),'none')
        assert.deepEqual(practiceVideoRequests,[])
        const request=page.waitForRequest(req=>req.url()===merlinPracticeUrl)
        await profile.locator('[data-coach-practice-play]:enabled').click()
        await request
        assert.equal(await practiceVideo.getAttribute('src'),merlinPracticeUrl)
        assert.equal(await practiceVideo.evaluate(video=>video.muted),false)
      }else assert.equal(await profile.locator('[data-coach-practice-play]').isDisabled(),true)
      if(profileLanguage!=='ru')assert.equal(await practiceMode.getAttribute('data-coach-feed-empty'),'true')
      practiceDraftRead=profileLanguage==='ru'
      for(const destination of practiceDraftRead?['mira',personaId]:[]){
        const current=page.locator('[data-coach-portrait-mode="practice"]')
        pendingDraftCoach=destination
        await dispatchSwipe(current.locator('[data-coach-greeting-portrait-space]'),8,destination==='mira'?-120:120)
        await page.waitForURL(url=>url.searchParams.get('coach')===destination&&url.hash.includes('practice'))
        const next=page.locator('[data-my-coach-greeting-gate="'+destination+'"] [data-coach-portrait-mode="practice"]')
        await next.waitFor()
        const nextVideo=next.locator('[data-coach-greeting-media-frame] video')
        await nextVideo.waitFor({state:'attached'})
        assert.equal(await nextVideo.getAttribute('src'),null)
        assert.equal(await nextVideo.getAttribute('poster'),'/images/my-coach/practice/ru/'+destination+'.webp')
        activeDraftCoach=destination;pendingDraftCoach=null
      }
      practiceDraftRead=false
      assert.deepEqual(practiceAudioRequests,[])
      await profile.locator('[data-coach-portrait-view="coach"]').click()
      await profile.locator('[data-coach-greeting-play]').waitFor()
      assert.equal(await practiceMode.count(),0)
      let activeCoach=personaId
      for(const [mode,direction,destination] of [['arrow','next','harry'],['arrow','previous',personaId],['swipe','next','harry'],['swipe','previous',personaId],['vertical','next','harry'],['vertical','previous',personaId]]){
        const portrait=page.locator('[data-my-coach-greeting-gate="'+activeCoach+'"]')
        await portrait.locator('[data-coach-greeting-play]:enabled').waitFor()
        pendingDraftCoach=destination
        if(mode==='arrow')await portrait.locator('[data-coach-greeting-'+direction+']').click()
        else if(mode==='vertical')await dispatchSwipe(portrait.locator('[data-coach-greeting-portrait-space]'),8,direction==='next'?-120:120)
        else await dispatchSwipe(portrait.locator(direction==='next'?'[data-coach-greeting-portrait-space]':'[data-coach-profile-v2] h2'),direction==='next'?-120:120,8)
        await page.waitForURL(url=>url.pathname==='/'+routeLocale+'/coaching/sessions'&&url.searchParams.get('coach')===destination)
        const url=new URL(page.url())
        assert.equal(url.searchParams.get('coach'),destination)
        activeCoach=destination
        assert.equal(url.searchParams.get('greetingProgram'),suffix?'clarity':null)
        assert.equal(url.searchParams.get('greetingTopic'),suffix?'introductory':null)
        const nextPortrait=page.locator('[data-my-coach-greeting-gate="'+activeCoach+'"]')
        const nextQuick=nextPortrait.locator('[data-coach-approved-quick-actions]')
        await nextQuick.waitFor({state:'attached'})
        await nextPortrait.locator('[data-coach-greeting-play]:enabled').waitFor()
        assert.equal(await nextQuick.locator('button[data-coach-greeting-relax], button[data-coach-quick-goal], a').count(),4)
        assert.equal(await nextQuick.locator('[data-coach-quick-pro-relax]').getAttribute('href'),'/'+routeLocale+'/my-coach/programs/advanced-anti-stress?coach='+destination)
        assert.equal(await nextQuick.locator('[data-coach-quick-pro-dreams]').getAttribute('href'),'/'+routeLocale+'/my-coach/programs/dreams-coaching?coach='+destination)
        assert.equal(await nextPortrait.locator('[data-coach-greeting-main-actions], [data-coach-greeting-course], [data-coach-greeting-tiles], [data-coach-greeting-player]').count(),0)
        assert.equal(await nextQuick.locator('button[data-coach-quick-goal]').count(),1)
        assert.equal(await nextQuick.locator('[data-coach-quick-goal]').getAttribute('href'),null)
        activeDraftCoach=destination
        pendingDraftCoach=null
      }
      assert.equal(activeCoach,personaId)
      assert.equal(activeDraftCoach,personaId)
      assert.equal(pendingDraftCoach,null)
      assert.deepEqual(starts,[])
      assert.deepEqual(acquaintancePreviews,[])
      await page.locator('[data-my-coach-greeting-gate="'+personaId+'"] [data-coach-greeting-play]:enabled').waitFor()
      const menuGate=page.locator('[data-my-coach-greeting-gate="'+personaId+'"]')
      const menuTrigger=menuGate.locator('button[data-coach-greeting-course-badge]')
      const menu=menuGate.locator('[data-coach-session-menu]')
      const talk=menuGate.locator('[data-coach-profile-chat]')
      assert.equal(await menu.count(),0,'Session options must not mount automatically')
      await menuTrigger.scrollIntoViewIfNeeded()
      const talkBefore=await talk.boundingBox()
      await menuTrigger.click()
      await menu.waitFor({state:'visible'})
      assert.equal(await menuTrigger.getAttribute('aria-expanded'),'true')
      const expectedMenuIds=[...COACH_MENU_IDS,...scenarioModuleIds.filter(id=>!COACH_MENU_IDS.includes(id)),...STANDARD_SCENARIO_GROUP.sessions.map(s=>s.id),...ADDITIONAL_PROGRAM_GROUPS.map(g=>g.id)]
      assert.deepEqual(await menu.locator('[data-coach-session-option]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-coach-session-option'))),['smart-start',...expectedMenuIds])
      assert.equal(await menu.locator('[data-coach-session-details]').count(),0)
      assert.equal(await menu.locator('button[aria-expanded=false]').count(),expectedMenuIds.length+1)
      // Compact portrait picker: readable independent Details and Choose actions, price under the title.
      const compactRows=await menu.locator('[data-coach-session-option]').evaluateAll(rows=>rows.map(row=>{
        const details=row.querySelector('[data-coach-session-option-details]'),label=row.querySelector('[data-coach-session-details-label]'),choose=row.querySelector('[data-coach-session-option-choose]'),price=row.querySelector('[data-coach-session-option-price]')
        if(!details||!label||!choose||!price)return null
        const d=details.getBoundingClientRect(),c=choose.getBoundingClientRect(),l=label.getBoundingClientRect(),p=price.getBoundingClientRect()
        const pill=choose.firstElementChild,range=document.createRange();range.selectNode(pill.firstChild)
        const textBox=range.getBoundingClientRect(),pillBox=pill.getBoundingClientRect()
        return {id:row.dataset.coachSessionOption,label:label.textContent.trim(),price:price.textContent.trim(),independent:details.contains(price)&&!choose.contains(price)&&d.right<=c.left+1,touch:d.width>=44&&d.height>=44&&c.width>=44&&c.height>=44,contained:l.right<=d.right+1&&p.right<=d.right+1&&row.scrollWidth<=row.clientWidth+1,oneLine:range.getClientRects().length===1&&textBox.left>=pillBox.left-1&&textBox.right<=pillBox.right+1}
      }))
      for(const row of compactRows){assert.ok(row&&row.label&&row.price&&row.independent&&row.touch&&row.contained&&row.oneLine,'Compact Details and Choose must fit independently with an unbroken Choose label')}
      assert.equal(compactRows.find(row=>row.id==='dreams-coaching')?.price,({ru:'Бесплатно',en:'Free',es:'Gratis'})[profileLanguage])
      for(const [id,amount] of [['advanced-anti-stress',20]]){
        const expectedPrice=new Intl.NumberFormat(profileLanguage==='en'?'en-IE':profileLanguage,{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(amount)
        assert.equal(compactRows.find(row=>row.id===id)?.price,expectedPrice)
      }
      assert.equal(compactRows.find(row=>row.id==='erotic-fantasies')?.price,'US$40')
      const panelBefore=await menu.boundingBox(),buttonBefore=await menuTrigger.boundingBox()
      assert.ok(panelBefore.y+panelBefore.height<=buttonBefore.y+1,'Popover must open above the original CTA')
      assert.ok(panelBefore.width<await menuGate.locator('[data-coach-greeting-cinema]').evaluate(el=>el.clientWidth)*.9,'Popover must not span the full portrait')
      assert.ok(Math.abs((await talk.boundingBox()).y-talkBefore.y)<=1,'Talk must not move on open')
      const firstOption=menu.locator('[data-coach-session-option="express-coaching"] [data-coach-session-option-details]')
      await firstOption.click()
      assert.equal(await firstOption.getAttribute('aria-expanded'),'true')
      assert.equal(await menu.locator('[data-coach-session-details]').count(),1)
      assert.equal(await menu.locator('[data-coach-session-option="express-coaching"] [data-coach-session-option-choose]').getAttribute('aria-pressed'),'false','Details must not select Express Coaching')
      assert.equal(await menu.locator('[data-coach-session-option="smart-start"] [data-coach-session-option-choose]').getAttribute('aria-pressed'),'true','The unbound presentation defaults to Smart Start')
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0,'Details must not open a microphone')
      assert.ok(Math.abs((await menuTrigger.boundingBox()).y-buttonBefore.y)<=1,'Course CTA must remain fixed during disclosure')
      assert.ok(Math.abs((await talk.boundingBox()).y-talkBefore.y)<=1,'Talk must remain fixed during disclosure')
      await menu.locator('[data-coach-session-option="new-year-dream-session"] [data-coach-session-option-details]').click()
      assert.ok(await menu.locator('[data-coach-session-option="new-year-dream-session"] [data-coach-session-option-choose]').isEnabled(),'Registered New Year practice can be selected')
      assert.equal((await menu.locator('[data-coach-session-option="new-year-dream-session"] [data-coach-session-option-price]').textContent()).trim(),({en:'Free',ru:'Бесплатно',es:'Gratis'})[profileLanguage])
      await menu.locator('[data-coach-session-option="life-coaching"] [data-coach-session-option-details]').click()
      assert.equal(await menuGate.locator('[data-coach-profile-write]').count(),1,'Details preserves the separate written fallback for this verified non-owner')
      assert.equal(await talk.getAttribute('data-coach-selected-format'),'smart-start','Details must preserve the default Smart Start selection')
      await menu.locator('[data-coach-session-option="dreams-coaching"] [data-coach-session-option-details]').click()
      assert.equal(await firstOption.getAttribute('aria-expanded'),'false')
      assert.equal(await menu.locator('[data-coach-session-details]').count(),1)
      await page.keyboard.press('Escape')
      await menu.waitFor({state:'hidden'})
      await menuTrigger.click()
      assert.equal(await menu.locator('[data-coach-session-details]').count(),0)
      const beforeChoice=page.url()
      await menu.locator('[data-coach-session-option="new-year-dream-session"] [data-coach-session-option-choose]').click()
      await menu.waitFor({state:'hidden'})
      assert.equal(await talk.getAttribute('data-coach-selected-format'),'new-year-dream-session')
      assert.ok(await talk.isEnabled())
      // This fixture explicitly disables native practice access. A missing
      // live channel offers an inline retry and cannot start a silent session.
      assert.equal((await talk.innerText()).trim(),({ru:'Повторить',en:'Retry',es:'Práctica'})[profileLanguage])
      if(profileLanguage!=='es'){
        assert.ok(await menuGate.locator('[data-coach-portrait-voice-status]').isVisible())
        assert.equal(await menuGate.locator('[data-coach-standard-explicit-text],[data-new-year-guided-entry]').count(),0)
      }
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      await menuTrigger.click()
      await menu.locator('[data-coach-session-option="life-coaching"] [data-coach-session-option-choose]').click()
      await menu.waitFor({state:'hidden'})
      const expectedChoice=new URL(beforeChoice);expectedChoice.searchParams.set('coachFormat','life-coaching')
      assert.equal(page.url(),expectedChoice.href,'Choosing only updates the presentation preference')
      assert.deepEqual(starts,[]);assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.equal(await talk.getAttribute('data-coach-selected-format'),'life-coaching')
      assert.equal(await talk.getAttribute('data-coach-profile-write'),null,'An explicit choice preserves the chosen format')
       assert.equal((await talk.innerText()).trim(),{ru:'Чат',en:'Chat',es:'Chat'}[profileLanguage])
      assert.equal(await menuTrigger.innerText(),'Basic Coaching')
      await menuTrigger.click()
      assert.equal(await menu.locator('[data-coach-session-option][data-selected=true]').getAttribute('data-coach-session-option'),'life-coaching')
      await menu.locator('[data-coach-session-option="erotic-fantasies"] [data-coach-session-option-choose]').click()
      await menu.waitFor({state:'hidden'})
      assert.equal(await talk.getAttribute('data-coach-selected-format'),'erotic-fantasies')
      assert.ok(await talk.isDisabled(),'A held Love voice course must never open a landing via Chat')
       assert.equal((await talk.innerText()).trim(),{ru:'Чат',en:'Chat',es:'Chat'}[profileLanguage])
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0,'Choosing Love must not start microphone capture')
      await menuTrigger.click()
      await menu.locator('[data-coach-session-option="express-relax"] [data-coach-session-option-choose]').click()
      await menu.waitFor({state:'hidden'})
      assert.equal(await talk.getAttribute('data-coach-selected-format'),'express-relax')
      await menuTrigger.click()
      await menu.locator('[data-coach-session-option="life-coaching"] [data-coach-session-option-choose]').click()
      await menu.waitFor({state:'hidden'})
      await menuTrigger.click()
      await menu.locator('[data-coach-session-all-courses]').click()
      const programs=page.locator('[data-coach-course-sheet="courses"]')
      await programs.waitFor({state:'visible'})
      const rows=programs.locator('[data-coach-course-menu-item]')
      assert.equal(await rows.count(),expectedMenuIds.length)
      assert.deepEqual(await rows.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-coach-course-menu-item'))),expectedMenuIds)
      for(const row of await rows.all()){
        assert.equal(await row.locator('[data-coach-course-menu-details]').count(),1)
        assert.equal(await row.locator('[data-coach-course-menu-choose]').count(),1)
        assert.equal((await row.locator('[data-coach-course-menu-summary]').innerText()).split(' · ').length,3)
        assert.ok(await row.locator('[data-coach-course-menu-details]').evaluate(node=>node.getBoundingClientRect().height>=44))
      }
      const meditation=programs.locator('[data-coach-course-menu-item="new-year-dream-session"]')
      assert.equal(await meditation.locator('[data-coach-course-menu-choose]').getAttribute('href'),'/'+profileLanguage+'/my-coach/programs/new-year-dream-session?coach='+personaId)
      const beforeDetails=page.url()
      await meditation.locator('[data-coach-course-menu-details]').click()
      assert.equal(await meditation.locator('[data-coach-course-menu-details]').getAttribute('aria-expanded'),'true')
      const first=programs.locator('[data-coach-course-menu-item="express-coaching"]')
      await first.locator('[data-coach-course-menu-details]').click()
      assert.equal(await meditation.locator('[data-coach-course-menu-details]').getAttribute('aria-expanded'),'false')
      assert.equal(await first.locator('[data-coach-course-menu-details]').getAttribute('aria-expanded'),'true')
      assert.equal(page.url(),beforeDetails,'Details must not navigate or start a session')
      assert.equal(await programs.locator('[data-coach-course-menu-variant="relaxed-style"]').count(),1)
      const analysis=programs.locator('a[data-coach-course-express-analysis]')
      assert.equal(await analysis.getAttribute('href'),'/'+routeLocale+'/coaching/intake?express=1&coach='+personaId)
      assert.equal(await analysis.getAttribute('data-coach-greeting-action-seconds'),'340')
      await programs.locator('header button').click()
      await programs.waitFor({state:'hidden'})
      const beforeLifeStarts=starts.length,beforeLifeVoice=voice.length
      await talk.click()
      await page.waitForURL(url=>url.pathname==='/'+routeLocale+'/coaching/sessions'&&
        url.searchParams.get('coach')===personaId&&url.searchParams.get('greetingProgram')==='clarity'&&
        url.searchParams.get('start')==='life-coaching')
      await page.locator('[data-coach-direct-coaching]').waitFor({state:'visible'})
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.equal(starts.length,beforeLifeStarts,'Entering the direct Basic Coaching route preserves explicit session start')
      assert.equal(voice.length,beforeLifeVoice,'Entering Basic Coaching preserves explicit voice admission')
      const meditationEntry=origin+'/'+routeLocale+'/my-coach/programs/new-year-dream-session?coach='+personaId
      await page.goto(meditationEntry,{waitUntil:'domcontentloaded',timeout:90000})
      if(routeLocale==='es'){
        await page.locator('[data-coach-module-voice-unavailable]').waitFor({state:'visible'})
      }else{
        const exactVoice=new URL(page.url())
        assert.equal(exactVoice.pathname,'/'+routeLocale+'/coaching/sessions')
        assert.equal(exactVoice.searchParams.get('coach'),personaId)
        assert.equal(exactVoice.searchParams.get('coachFormat'),'new-year-dream-session')
        await page.locator('[data-coach-profile-chat][data-coach-selected-format="new-year-dream-session"]').waitFor({state:'visible'})
        assert.equal(await page.locator('[data-coach-direct-coaching]').count(),0)
      }
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0,'Navigation cannot grant microphone access')
      await page.goto(meditationEntry+'&view=archive',{waitUntil:'domcontentloaded',timeout:90000})
      await page.locator(routeLocale==='es'?'[data-coach-module-voice-unavailable]':'[data-coach-profile-chat][data-coach-selected-format="new-year-dream-session"]').waitFor({state:'visible'})
      assert.equal(await page.locator('[data-new-year-dream-practice],[data-coach-direct-coaching]').count(),0)
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0,'Private archive does not request the microphone')
      await page.goto(origin+'/'+routeLocale+'/my-coach/programs/erotic-fantasies?coach='+personaId,{waitUntil:'domcontentloaded',timeout:90000})
      const loveLanding=page.locator('[data-course-landing="erotic-fantasies"]')
      const chooseCoach=loveLanding.locator('[data-course-landing-start]').first()
      await chooseCoach.waitFor({state:'visible'})
      assert.equal(await chooseCoach.innerText(),{en:'Choose your coach',ru:'Выбери своего коуча',es:'Elige a tu coach'}[routeLocale])
      const feedHref='/'+routeLocale+'/coaching/sessions?coach='+personaId+'#coach-feed'
      assert.equal(await chooseCoach.getAttribute('href'),feedHref)
      assert.equal(await loveLanding.locator('[id^="course-session-erotic_fantasies_"]').count(),8)
      assert.deepEqual(await loveLanding.locator('a[href*="/coaching/sessions"]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),[feedHref,feedHref])
      assert.ok((await chooseCoach.boundingBox()).height>=44)
      const beforeLoveStarts=starts.length,beforeLoveVoice=voice.length
      await chooseCoach.click()
      await page.waitForURL(url=>url.pathname==='/'+routeLocale+'/coaching/sessions'&&url.hash==='#coach-feed'&&url.searchParams.get('coach')===personaId)
      const feed=page.locator('[data-my-coach-greeting-gate="'+personaId+'"] [data-coach-profile-context="general"]')
      await feed.waitFor({state:'visible'})
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.equal(starts.length,beforeLoveStarts)
      assert.equal(voice.length,beforeLoveVoice)
      const feedProfile=feed.locator('[data-coach-profile-avatar]')
      await feedProfile.waitFor({state:'visible'})
      const profileHref=await feedProfile.getAttribute('href')
      await feedProfile.click()
      await page.waitForURL(url=>url.pathname===profileHref)

    }
    await page.goto(origin+'/'+routeLocale+'/coaching/sessions?coach='+personaId+'&greetingProgram=clarity',{waitUntil:'domcontentloaded',timeout:90000})
    const gate = page.locator('[data-my-coach-greeting-gate="'+personaId+'"]')
    await gate.locator('[data-coach-greeting-play]:enabled').waitFor()
    assert.equal(await gate.locator('[data-coach-profile-v2="true"]').getAttribute('data-coach-profile-context'),'course')
    assert.equal(await gate.locator('[data-coach-greeting-course]').getAttribute('data-coach-greeting-course'),'clarity')
    const language = page.locator('[data-coach-language-control] select')
    if (routeLocale!==locale) await language.selectOption(locale)
    const badge = gate.locator('[data-coach-greeting-course-badge]')
    const title = gate.locator('[data-coach-greeting-course] h1')
    const coursePrefix = {en:'Course: ',ru:'Курс: ',es:'Curso: '}[locale]
    assert.equal(await badge.innerText(),(await title.innerText()).slice(coursePrefix.length),'Badge uses the actual selected course title')
    const assertCleanPortrait = async()=>{
      assert.equal(await gate.locator('[data-coach-express-start]').count(),0,'No duplicate Free chat badge')
      assert.equal(await gate.getByText({en:'The greeting is free.',ru:'Приветствие бесплатно.',es:'La bienvenida es gratuita.'}[locale],{exact:false}).count(),0,'No duplicate greeting notice')
      assert.equal(await gate.locator('[data-anti-stress-mini-preview]').count(),0,'No duplicate Mini preview card')
      assert.equal(await gate.locator('[data-coach-resume-choices]:visible').count(),0,'No unsolicited saved-session form')
      assert.equal(await gate.locator('[data-coach-method-choice]:visible').count(),0,'No unsolicited method form')
    }
    await assertCleanPortrait()
    if(explicit){
      await gate.locator('[data-coach-greeting-course-next]').click()
      assert.equal(await badge.innerText(),(await title.innerText()).slice(coursePrefix.length))
      await gate.locator('[data-coach-greeting-course-previous]').click()
      assert.equal(await gate.locator('[data-coach-greeting-course]').getAttribute('data-coach-greeting-course'),'clarity')
      assert.equal(await badge.innerText(),(await title.innerText()).slice(coursePrefix.length))
    }
    const slot = gate.locator('[data-coach-greeting-cta-slot]')
    const primary = slot.getByRole('button',{name:sessionLabel[locale]})
    const meet = slot.locator('[data-coach-greeting-quick-stack] [data-coach-greeting-acquaintance]')
    const relax = slot.locator('[data-coach-greeting-relax]')
    assert.equal(await meet.isVisible(),false)
    assert.equal(await relax.isVisible(),false)
    assert.equal(await slot.locator('[data-coach-greeting-live-start]').isVisible(),false,'Both portrait actions must wait for Play')
    assert.equal(await primary.count(),0,'The visible Clarity greeting must wait for Play')
    assert.equal(await slot.locator('#hh-greeting-acquaintance-consent').count(),0)
    // Compare layout coordinates relative to the card (clicks may scroll).
    // The actual media, portrait space and coach name must not jump when
    // the previously absent session actions and disclosures appear.
    const greetingGeometry = () => gate.locator('[data-coach-greeting-cinema]').evaluate(card=>{
      const origin=card.getBoundingClientRect()
      return ['[data-coach-greeting-media-frame]','[data-coach-greeting-portrait-space]','[data-coach-motion-context="greeting"]'].map(selector=>{
        const element=card.querySelector(selector)
        if(!element)throw Error('Missing greeting geometry: '+selector)
        const r=element.getBoundingClientRect()
        return [r.x-origin.x,r.y-origin.y,r.width,r.height]
      })
    })
    const previewGeometry=await greetingGeometry()
    // 06 Dec owner-approved immersive presentation: the frame fills the
    // available screen below the mobile navigation, independent of CTA content.
    const expectedPortraitHeight=await gate.locator('[data-coach-greeting-cinema]').evaluate(card=>{
      const probe=document.createElement('div')
      probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;height:max(620px,var(--hh-coach-visible-height,100dvh))'
      card.append(probe)
      const height=probe.getBoundingClientRect().height
      probe.remove()
      return height
    })
    assert.ok(expectedPortraitHeight>=600,'Mobile greeting reserves a nearly full-screen portrait')
    assert.ok(Math.abs(previewGeometry[0][3]-expectedPortraitHeight)<=1.5,
      'Initial greeting uses the approved immersive viewport-height portrait')
    assert.ok(Math.abs(previewGeometry[2][3]-expectedPortraitHeight)<=1.5,
      'The actual motion-media element fills the immersive frame')
    assert.ok(Math.abs(previewGeometry[0][2]-previewGeometry[2][2])<=1.5,
      'Motion media fills the entire frame width')
    const settingsTrigger=gate.locator('[data-coach-settings-trigger]')
    const [frameBox,settingsBox]=await Promise.all([gate.locator('[data-coach-greeting-media-frame]').boundingBox(),settingsTrigger.boundingBox()])
    assert.ok(frameBox&&settingsBox&&settingsBox.width>=44&&settingsBox.height>=44,'Settings has a usable touch target')
    const playBox=await gate.locator('[data-coach-greeting-play]').boundingBox()
    const identityNameBox=await gate.locator('[data-coach-profile-identity-row] h2').boundingBox()
    const replayBox=await gate.locator('[data-coach-profile-replay], [data-coach-portrait-mode-switch]').boundingBox()
    assert.ok(playBox&&identityNameBox&&replayBox&&playBox.height>=64&&Math.abs(playBox.x+playBox.width/2-frameBox.x-frameBox.width/2)<=3&&Math.abs(playBox.y+playBox.height/2-identityNameBox.y-identityNameBox.height/2)<=3,'Centered presentation control at identity height')
    assert.ok(replayBox.y<settingsBox.y&&replayBox.x>frameBox.x+frameBox.width/2,'Replay is upper right')
    assert.ok(settingsBox.x>=frameBox.x+frameBox.width/2&&settingsBox.y>=frameBox.y&&settingsBox.x+settingsBox.width<=frameBox.x+frameBox.width+2,'Settings is on the right portrait rail')
    await settingsTrigger.click()
    const settingsDialog=gate.locator('[data-coach-settings-dialog]')
    await settingsDialog.waitFor()
    const dialogBox=await settingsDialog.boundingBox()
    assert.ok(dialogBox&&Math.abs(dialogBox.width-390)<=1.5,'Settings dialog spans the mobile screen')
    const quickSettings=settingsDialog.locator('[data-coach-settings-quick]')
    assert.equal(await quickSettings.isVisible(),true,'Key settings open directly without a tab')
    assert.deepEqual(await quickSettings.locator('[data-coach-quick-skill]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-coach-quick-skill'))),['emotion','sexuality','empathy','humor','structure'])
    assert.deepEqual(await quickSettings.locator('[data-coach-quick-score]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-coach-quick-score'))),['depth','action','imagery','reply_length','voice-pace','voice-warmth'])
    for(const control of await quickSettings.locator('input,select').all()){
      const box=await control.boundingBox();assert.ok(box&&box.height>=44,'Quick control has a mobile touch target');assert.equal(await control.isDisabled(),true,'Unavailable account settings cannot be edited')
    }
    assert.equal(await settingsDialog.locator('[data-coach-settings-tab="skills"]').isVisible(),false)
    await settingsDialog.locator('[data-coach-settings-advanced]').click()
    assert.equal(await quickSettings.count(),0)
    const settingsTabs=['skills','characteristics','voice']
    assert.deepEqual(await settingsDialog.getByRole('tab').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-coach-settings-tab'))),settingsTabs)
    const assertSettingsTab=async selected=>{
      assert.equal(await settingsDialog.getByRole('tab',{selected:true}).count(),1)
      for(const id of settingsTabs){
        const tab=settingsDialog.locator('[data-coach-settings-tab="'+id+'"]')
        const panel=settingsDialog.locator('[data-coach-settings-section="'+id+'"]')
        const tabId=await tab.getAttribute('id'),panelId=await panel.getAttribute('id')
        assert.ok(tabId&&panelId,'Each settings tab and panel has an ARIA identity')
        assert.equal(await tab.getAttribute('aria-controls'),panelId)
        assert.equal(await panel.getAttribute('aria-labelledby'),tabId)
        assert.equal(await panel.getAttribute('role'),'tabpanel')
        assert.equal(await tab.getAttribute('aria-selected'),String(id===selected))
        assert.equal(await tab.getAttribute('tabindex'),id===selected?'0':'-1')
        assert.equal(await panel.isVisible(),id===selected)
      }
    }
    await assertSettingsTab('skills')
    assert.equal(await settingsDialog.locator('[data-coach-settings-section="skills"]').isVisible(),true)
    await settingsDialog.locator('[data-coach-settings-tab="characteristics"]').click()
    await assertSettingsTab('characteristics')
    assert.equal(await settingsDialog.locator('[data-coach-settings-section="skills"]').isVisible(),false)
    assert.equal(await settingsDialog.locator('[data-coach-settings-section="characteristics"]').isVisible(),true)
    const characterFields=['archetype','style','workStyle','mission','emotionalTone','signatureQuestion','philosophy','values','relationshipRole','expression']
    assert.deepEqual(await settingsDialog.locator('[data-coach-character-field]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-coach-character-field'))),characterFields,'All ten editable V4 character fields must appear in order')
    for(const field of characterFields){
      const select=settingsDialog.locator('[data-coach-character-field="'+field+'"]')
      assert.equal(await select.isVisible(),true,'Missing V4 field '+field)
      assert.ok(await select.locator('option').count()>=8,'Missing reviewed character options '+field)
    }
    await settingsDialog.locator('[data-coach-settings-tab="voice"]').click()
    await assertSettingsTab('voice')
    const voicePanel=settingsDialog.locator('[data-coach-settings-section="voice"]')
    const voiceFields=['warmth','energy','pace','expression','volume']
    assert.equal(await voicePanel.getByRole('slider').count(),5)
    const voiceControls=await voicePanel.locator('[data-coach-voice-field]').evaluateAll(nodes=>nodes.map(input=>({
      field:input.getAttribute('data-coach-voice-field'),type:input.type,min:input.min,max:input.max,step:input.step,
      value:input.value,disabled:input.disabled,labelled:!!input.getAttribute('aria-label')?.trim(),
    })))
    // This signed-in fixture leaves settings GET unavailable (503). Defaults
    // may be inspected, but neither sliders nor reset may edit an unloaded profile.
    assert.deepEqual(voiceControls,voiceFields.map(field=>({field,type:'range',min:'0',max:'10',step:'1',value:'5',disabled:true,labelled:true})))
    const voiceReset=voicePanel.locator('[data-coach-voice-settings] > button')
    assert.equal(await voiceReset.count(),1)
    assert.equal(await voiceReset.isDisabled(),true)
    for(const [key,next] of [['Home','skills'],['ArrowRight','characteristics'],['ArrowRight','voice'],['ArrowRight','skills'],['ArrowLeft','voice'],['End','voice']]){
      await settingsDialog.getByRole('tab',{selected:true}).press(key)
      await assertSettingsTab(next)
      assert.equal(await settingsDialog.locator('[data-coach-settings-tab="'+next+'"]').evaluate(node=>node===document.activeElement),true,'Settings keyboard navigation moves focus')
    }
    await settingsDialog.locator('header button').click()
    await settingsDialog.waitFor({state:'hidden'})
    assert.equal(await settingsTrigger.getAttribute('aria-expanded'),'false')
    // Separate synthetic ready-account visit: no production writes or provider calls.
    let settingsRecord=null
    await page.route('**/api/app/my-coach/dialogue-skills?*',async route=>{
      const request=route.request(),url=new URL(request.url()),mode=url.searchParams.get('mode')
      assert.equal(request.headers()['x-hh-account-id'],account)
      const identity={accountId:account,personaId:url.searchParams.get('personaId'),mode}
      if(request.method()==='POST'){
        const body=request.postDataJSON()
        assert.equal(body.action,'save');assert.equal(body.expectedVersion,null)
        assert.equal(body.settings.depth,9);assert.equal(body.voicePreferences.pace,7)
        settingsRecord={version:'11111111-1111-4111-8111-111111111111',settings:body.settings,characteristics:body.characteristics,voicePreferences:body.voicePreferences}
        return route.fulfill({json:{...identity,...settingsRecord,saved:true}})
      }
      return route.fulfill({json:{...identity,...(settingsRecord||{version:null,settings:null,characteristics:{},voicePreferences:{}})}})
    })
    await settingsTrigger.click()
    await settingsDialog.locator('[data-coach-skill-save]:enabled').waitFor()
    // Normal account view at an iPhone-like browser viewport; small screens
    // retain scrolling rather than reducing touch targets.
    const geometry=await settingsDialog.evaluate(el=>{
      const q=el.querySelector('[data-coach-settings-quick]').getBoundingClientRect(),a=el.querySelector('[data-coach-settings-actions]').getBoundingClientRect(),d=el.getBoundingClientRect()
      return {quickBottom:q.bottom,actionsTop:a.top,actionsBottom:a.bottom,dialogBottom:d.bottom,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}
    })
    assert.ok(geometry.quickBottom<=geometry.actionsTop+1&&geometry.actionsBottom<=geometry.dialogBottom+1,'Normal quick editor fits the initial viewport: '+JSON.stringify(geometry))
    assert.ok(geometry.scrollWidth<=geometry.clientWidth+1,'No horizontal settings overflow')
    await settingsDialog.locator('[data-coach-quick-score="depth"]').selectOption('9')
    await settingsDialog.locator('[data-coach-quick-score="voice-pace"]').selectOption('7')
    await settingsDialog.locator('[data-coach-skill-save]').click()
    await settingsDialog.locator('[data-coach-skill-save]:enabled').waitFor()
    assert.ok(settingsRecord,'Quick controls save through existing account route')
    await settingsDialog.locator('header button').click()
    await settingsDialog.waitFor({state:'hidden'})
    await settingsTrigger.click()
    await settingsDialog.locator('[data-coach-skill-save]:enabled').waitFor()
    assert.equal(await settingsDialog.locator('[data-coach-quick-score="depth"]').inputValue(),'9')
    assert.equal(await settingsDialog.locator('[data-coach-quick-score="voice-pace"]').inputValue(),'7')
    await settingsDialog.locator('header button').click()
    await settingsDialog.waitFor({state:'hidden'})
    await page.unroute('**/api/app/my-coach/dialogue-skills?*')
    const assertStableGreetingGeometry=async()=>{
      const actual=await greetingGeometry()
      for(let i=0;i<actual.length;i++)for(let j=0;j<4;j++){
        assert.ok(Math.abs(actual[i][j]-previewGeometry[i][j])<=1.5,
          'Play must preserve greeting media and portrait geometry: '+JSON.stringify({preview:previewGeometry,actual}))
      }
    }
    const recording = page.waitForRequest(request=>new URL(request.url()).pathname.startsWith('/api/coaching/intro/'))
    await gate.locator('[data-coach-greeting-play]').click()
    const recordingUrl = new URL((await recording).url())
    assert.equal(recordingUrl.searchParams.get('archive'),'1','Play must use only the prerecorded archive')
    assert.ok(recordingUrl.pathname.includes('/'+locale+'/'))
    await assertCleanPortrait()
    assert.equal(await meet.isVisible(),false,'A Play tap while audio is loading cannot reveal actions')
    await assertStableGreetingGeometry()
    // The real visible-height variable can change when iOS browser chrome
    // hides during playback. Keep the frame and spacer dimensions at the
    // captured preview size; explicit expand remains a separate action.
    const lockedCard=gate.locator('[data-coach-greeting-cinema]')
    assert.equal(await lockedCard.getAttribute('data-coach-greeting-frame-locked'),'true')
    const priorVisibleHeight=await lockedCard.evaluate((card,height)=>{
      const prior={value:card.style.getPropertyValue('--hh-coach-visible-height'),priority:card.style.getPropertyPriority('--hh-coach-visible-height')}
      card.style.setProperty('--hh-coach-visible-height',(height+90)+'px')
      return prior
    },previewGeometry[0][3])
    const changedChromeGeometry=await greetingGeometry()
    for(let i=0;i<changedChromeGeometry.length;i++)for(const j of [2,3])assert.ok(Math.abs(changedChromeGeometry[i][j]-previewGeometry[i][j])<=1.5,'Browser chrome change must not resize the locked portrait '+JSON.stringify({preview:previewGeometry,actual:changedChromeGeometry}))
    await lockedCard.evaluate((card,prior)=>{if(prior.value)card.style.setProperty('--hh-coach-visible-height',prior.value,prior.priority);else card.style.removeProperty('--hh-coach-visible-height')},priorVisibleHeight)
    await assertStableGreetingGeometry()
    releaseRecording()
    await page.waitForFunction(()=>Number(document.querySelector('[data-coach-greeting-player] input')?.value)>=2)
    assert.equal(await meet.isVisible(),false,'Actions stay hidden during the first eight seconds')
    await assertStableGreetingGeometry() // Also check the initial decoded-video handoff, before CTA reveal.
    assert.equal(await gate.locator('[data-coach-greeting-cinema]').evaluate(el=>getComputedStyle(el.querySelector('[aria-hidden="true"] + [aria-hidden="true"]')).backgroundImage),'none','Playing greeting must not tint the portrait')
    assert.equal(await slot.evaluate(el=>Math.round(el.getBoundingClientRect().height)),0,'Hidden actions must not reserve an empty panel')
    await primary.waitFor({timeout:20000})
    await assertStableGreetingGeometry()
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
        const [meetBox,chatBox,mainBox]=await Promise.all([meet.boundingBox(),relax.boundingBox(),primary.boundingBox()])
        assert.ok(meetBox&&chatBox&&mainBox)
        assert.equal(await slot.locator('[data-coach-greeting-quick-stack] > button').count(),2)
        assert.equal(await slot.locator('[data-coach-greeting-main-actions] > :is(button,a)').count(),1)
        assert.match(await primary.locator('small').innerText(),/20\s*(min|мин)/i)
        for(const b of [meetBox,chatBox,mainBox]){
          assert.ok(b.height>=44,'Each action remains usable')
          assert.ok(Math.abs(b.x-meetBox.x)<=1&&Math.abs(b.width-meetBox.width)<=1,'All three actions have identical column width')
          assert.ok(b.x>=0&&b.x+b.width<=width+1)
        }
        assert.ok(chatBox.y>=meetBox.y+meetBox.height+5,'Relax follows acquaintance')
        assert.ok(mainBox.y>=chatBox.y+chatBox.height+5,'Coaching follows Relax')
      }
      await page.setViewportSize({width:390,height:844})
    }
    await assertStableGreetingGeometry()
    const beforeMini=page.url()
    await relax.click()
    await slot.locator('[data-coach-greeting-mini-unavailable="true"]').waitFor()
    await assertCleanPortrait() // The concise unavailable notice is sufficient; never recreate the removed card.
    assert.equal(page.url(),beforeMini,'Unavailable Mini must not navigate into a full course or generic chat')
    assert.equal(await slot.locator('[data-coach-greeting-live-start]').getAttribute('data-coach-greeting-session-id'),'clarity_day_1')
    assert.deepEqual(starts,[])
    assert.deepEqual(voice,[])
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    const entryDocumentTime=await page.evaluate(()=>performance.timeOrigin)
    const expectSessionAudio=!explicit && (locale!=='en' || routeLocale!==locale)
    const openingVersion=['clarity-20261204-goal','clarity-20261205-measured-goal'].includes(clarityRelease.id)?14:(locale==='ru'?12:8)
    const shortAudio='/api/coaching/intro/'+locale+'/'+personaId+'?v='+openingVersion+'&archive=1'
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
      await page.waitForFunction(path=>window.__hhPlayedSessionAudio.includes(path),shortAudio,{timeout:15000})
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
    const titles = await rail.locator('[data-course-field-status] > summary > b').allTextContents()
    assert.deepEqual(titles.map(title=>title.split(' · ')[0]),course.schema.checkpoints.map(row=>basicGoalChecklistLabel(row.id,row.label,locale,tuple.courseScenarioVersion)))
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
      // Exercise the new presentation itself, not only its attributes.
      await page.goto(origin+'/'+locale+'/coaching/sessions?coach='+personaId+'&greetingProgram=clarity&greetingTopic=introductory',{waitUntil:'domcontentloaded',timeout:90000})
      await gate.locator('[data-coach-greeting-play]').click()
      const direct=gate.locator('button[data-coach-quick-goal]')
      await direct.waitFor({timeout:20000})
      const directDocument=await page.evaluate(()=>performance.timeOrigin)
      const directUrl=page.url()
      await direct.click()
      await rail.waitFor({timeout:15000})
      assert.equal(await rail.getAttribute('data-coach-course-session-id'),'clarity_day_1')
      assert.equal(page.url(),directUrl,'Basic Coaching must enter the scenario without a second portrait')
      assert.equal(await page.evaluate(()=>performance.timeOrigin),directDocument)
      assert.equal(await page.locator('[data-coach-greeting-main-actions], [data-coach-greeting-player], [data-coach-greeting-tiles]').count(),0)
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.deepEqual(starts,[])
      // An unavailable private voice offer keeps the same coach and exposes
      // the explicit working text path; it cannot silently change providers.
      // Use the real Basic Coaching landing CTA instead of navigating directly to a constructed profile URL.
      await page.goto(origin+'/'+locale+'/my-coach/programs/basic-coaching?coach='+personaId,{waitUntil:'domcontentloaded',timeout:90000})
      const landingStart=page.locator('[data-course-landing="basic-coaching"] [data-course-landing-start]').first()
      await landingStart.waitFor({state:'visible'})
      const intended=new URL(await landingStart.getAttribute('href'),origin)
      assert.equal(intended.searchParams.get('coach'),personaId)
      assert.equal(intended.searchParams.get('clarityDay'),'1')
      await landingStart.click()
      await gate.locator('[data-coach-profile-v2="true"][data-coach-profile-context="course"]').waitFor({state:'visible'})
      assert.equal(new URL(page.url()).searchParams.get('clarityDay'),'1')
      assert.equal(await gate.locator('[data-coach-greeting-play]').count(),1)
      assert.equal(await gate.locator('[data-coach-greeting-live-start]').isVisible(),false)
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      await gate.locator('[data-coach-greeting-play]').click()
      await meet.click()
      const setup=page.locator('[data-coach-fresh-s00]')
      const chooseText=setup.getByRole('button',{name:{en:'Choose text mode',ru:'Выбрать текстовый режим',es:'Elegir modo de texto'}[locale],exact:true})
      await chooseText.waitFor({timeout:15000})
      assert.equal(await setup.locator('[role="alert"]').count(),1,'Unavailable voice must be explicit')
      assert.deepEqual(acquaintancePreviews,[],'A voice request must not initialize a private text encounter')
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.deepEqual(starts,[])
      await chooseText.click()
      const startAcquaintance=page.locator('[data-coach-fresh-s00]').getByRole('button',{
        name:{en:'Start introduction',ru:'Начать знакомство',es:'Comenzar presentación'}[locale],exact:true,
      })
      await startAcquaintance.waitFor({timeout:15000})
      assert.deepEqual(acquaintancePreviews,['prepare-text'])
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
      assert.equal(await meet.isVisible(),false)
      assert.equal(await relax.isVisible(),false)
      assert.equal(await slot.locator('[data-coach-greeting-live-start]').isVisible(),false)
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
    assert.ok(!requests.some(path=>path.startsWith('/api/app/my-coach/voice/synthesize')),'No stale TTS capability may generate dynamic My Coach speech')
    assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
    if(locale==='en'&&routeLocale===locale&&!explicit){
      // The isolated server offers only the course relay. Its ordinary token
      // path stays disabled. Deny the synthetic mic before any external I/O.
      savedView=null
      await page.route('**/api/app/my-coach/engines',route=>route.fulfill({json:{
        schema:'HH_MY_COACH_ENGINES_V1',native_free_owner:false,native_practice_access:false,gemini_live_free:false,clarity_live_ready:true,
      }}))
      await page.goto(origin+'/en/coaching/sessions?coach='+personaId+'&greetingProgram=clarity',{waitUntil:'domcontentloaded',timeout:90000})
      await gate.locator('[data-coach-greeting-play]').click()
      await gate.locator('#hh-greeting-course-voice').waitFor()
      assert.equal(await primary.getAttribute('aria-describedby'),'hh-greeting-course-voice')
      const voiceTerms=gate.locator('#hh-greeting-course-voice')
      assert.equal(await voiceTerms.getAttribute('open'),null,'Terms remain collapsed by default')
      await voiceTerms.locator('summary').click()
      assert.match(await voiceTerms.innerText(),/Google Free may use inputs/)
      await voiceTerms.locator('summary').click()
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      await primary.click()
      await page.waitForFunction(()=>window.__hhCaptureAttempts===1)
      assert.notEqual(await page.evaluate(()=>window.__hhMicGesture),false,'Capture must start in the session tap')
      assert.equal(await rail.getAttribute('data-coach-course-session-id'),'clarity_day_1')
      assert.equal(await rail.locator('[data-coach-minute-ruler]').getAttribute('aria-valuenow'),'0')
      assert.deepEqual(starts,[])
      assert.deepEqual(voice,[])
      assert.deepEqual(errors,[])

      // Mini uses the existing private audio control after owner S00. This
      // fixture admits metadata only; the real denied mic prevents any start,
      // socket, provider credential or durable server clock.
      const miniRequests=[]
      const miniTemplate=authoredProtocolTemplates().find(row=>row.current&&row.template.sessionId==='anti_stress_mini').template
      await page.route('**/api/app/my-coach/anti-stress-mini',async route=>{
        assert.equal(route.request().method(),'POST')
        assert.equal(route.request().headers()['x-hh-account-id'],account)
        const body=route.request().postDataJSON();miniRequests.push(body.action)
        assert.equal(body.action,'prepare','Denied mic must precede durable Mini start')
        assert.deepEqual(body,{action:'prepare',personaId,locale:'en'})
        return route.fulfill({json:{recovery:{
          runId:'12345678-1234-4234-8234-123456789091',
          protocolId:'12345678-1234-4234-8234-123456789092',
          personaId,locale:'en',templateVersion:miniTemplate.templateVersion,mode:'start',
          expectedRevision:null,remainingSeconds:180,proof:Date.now()+'.'+'a'.repeat(64),
        }}})
      })
      await page.goto(origin+'/en/coaching/sessions?coach='+personaId+'&greetingProgram=clarity',{waitUntil:'domcontentloaded',timeout:90000})
      await gate.locator('[data-coach-greeting-play]').click()
      const miniDocument=await page.evaluate(()=>performance.timeOrigin)
      await relax.click()
      const mini=page.locator('[data-coach-mini-live]')
      await mini.locator('[data-coach-mini-s00-confirm]').waitFor({timeout:15000})
      assert.deepEqual(miniRequests,['prepare'])
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.equal(await mini.locator('[data-gemini-private-live-audio]').count(),0)
      assert.equal(await page.evaluate(()=>performance.timeOrigin),miniDocument)
      const miniConfirm=mini.locator('[data-coach-mini-s00-confirm]')
      await miniConfirm.evaluate(button=>button.click())
      assert.equal(await miniConfirm.count(),1,'Untrusted confirmation must not arm voice')
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.deepEqual(miniRequests,['prepare'])
      await miniConfirm.click()
      const miniAudio=mini.locator('[data-gemini-private-live-audio="true"]')
      await miniAudio.waitFor()
      assert.match(await mini.locator('#coach-mini-private-notice').innerText(),/private-memory, sensitive-data and provider permissions/)
      await page.waitForFunction(()=>window.__hhCaptureAttempts===1)
      assert.notEqual(await page.evaluate(()=>window.__hhMicGesture),false,'Mini capture must use the actual trusted S00 consent without a second Play')
      assert.deepEqual(miniRequests,['prepare'],'Denied capture cannot allocate Mini or consume allowance')
      assert.deepEqual(starts,[],'Relax cannot fall through to Clarity or Acquaintance')
      assert.deepEqual(voice,[],'Denied capture cannot open a provider or same-origin relay')
      assert.equal(await mini.locator('[data-anti-stress-progress]').count(),0,'No ACK means no fabricated server progress')
      await mini.getByRole('button',{name:'Close',exact:true}).click()
      await mini.waitFor({state:'detached'})
      await primary.waitFor()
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
      await page.goto(origin+'/en/coaching/sessions?coach='+personaId+'&greetingProgram=clarity',{waitUntil:'domcontentloaded',timeout:90000})
      await gate.locator('[data-coach-greeting-play]').click()
      const retry=slot.getByRole('button',{name:/^Retry session lookup/i})
      await retry.waitFor()
      catalogReady=true
      await retry.click()
      await slot.getByRole('button',{name:/^Continue session/i}).waitFor()
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.equal(await gate.locator('#hh-greeting-course-voice').isVisible(),false)
      assert.deepEqual(starts,[])

      await page.route('**/api/app/my-coach/engines',route=>route.fulfill({json:{
        schema:'HH_MY_COACH_ENGINES_V1',native_free_owner:true,native_practice_access:true,gemini_live_free:false,clarity_live_ready:false,
      }}))
      let readinessChecks=0
      await page.route('**/api/app/my-coach/live-relay?mode=smart-start-native',route=>{
        readinessChecks++
        return route.fulfill({json:{available:true,model:'gemini-3.1-flash-live-preview',voiceWindow:{busy:readinessChecks===1}}})
      })
      await page.goto(origin+'/en/coaching/sessions?coach='+personaId,{waitUntil:'domcontentloaded',timeout:90000})
      const smartChat=page.locator('[data-coach-profile-chat][data-coach-smart-start="true"]')
      await smartChat.waitFor()
      const profileDisclosure=page.locator('#hh-profile-smart-start-voice')
      await profileDisclosure.waitFor({state:'visible'})
      assert.equal(await smartChat.getAttribute('aria-describedby'),'hh-profile-smart-start-voice')
      assert.match(await profileDisclosure.innerText(),/microphone audio to Google Gemini Free/)
      await smartChat.scrollIntoViewIfNeeded()
      assert.ok(await profileDisclosure.evaluate(element=>{
        const {top,bottom,left,right,width,height}=element.getBoundingClientRect()
        const viewport=document.documentElement
        const x=left+width/2
        return width>0&&height>0&&top>=0&&left>=0&&bottom<=viewport.clientHeight&&right<=viewport.clientWidth&&
          [top+1,bottom-1].every(y=>element.contains(document.elementFromPoint(x,y)))
      }),'The original Chat voice disclosure is fully visible and not clipped')
      assert.equal(readinessChecks,0,'Mount does not request voice readiness')
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      await smartChat.evaluate(button=>button.click())
      assert.equal(readinessChecks,0,'Synthetic Chat click cannot consent')
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      await smartChat.click()
      const smartGuide=page.locator('[data-coach-smart-start-session][data-smart-guide="voice"]')
      const dock=smartGuide.locator('[data-native-immersive-call] [data-coach-call-dock]')
      await dock.waitFor()
      assert.equal(await smartGuide.locator('[data-my-coach-voice]').count(),1)
      assert.equal(await dock.locator('[data-my-coach-voice]').count(),1)
      assert.equal(await page.locator('[data-coach-open-written-chat]:visible').count(),0)
      for(const marker of ['data-native-hero-back','data-native-session-type-trigger','data-native-hero-expand','data-coach-dock-chat','data-coach-dock-video','data-coach-native-hangup']){
        assert.ok(await smartGuide.locator('['+marker+']').isVisible(),marker)
      }
      await smartGuide.getByRole('alert').filter({hasText:'Gemini is unavailable'}).waitFor()
      assert.equal(readinessChecks,1,'One fully disclosed trusted Chat tap starts voice preflight, without a second Play')
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0,'Busy voice window blocks capture')
      assert.equal(await smartGuide.locator('[data-coach-first-screen-suggestions]').count(),0,'No premature suggestions before a recommendation or manual chat')
      const smartPlay=smartGuide.getByRole('button',{name:'Start live conversation',exact:true})
      await smartPlay.waitFor({state:'visible'})
      const disclosureId=await smartPlay.getAttribute('aria-describedby')
      assert.ok(disclosureId,'Voice retry names its disclosure')
      const disclosure=smartGuide.locator('[id='+JSON.stringify(disclosureId)+']')
      assert.ok(await disclosure.isVisible(),'Consent disclosure is visible next to voice retry')
      assert.match(await disclosure.innerText(),/microphone audio to Google Gemini Free/)
      await smartPlay.evaluate(button=>button.click())
      assert.equal(readinessChecks,1,'Synthetic microphone click cannot consent')
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.equal(await smartGuide.getByRole('checkbox').count(),0)
      assert.ok(await smartPlay.isEnabled())
      await smartPlay.click()
      await page.waitForFunction(()=>window.__hhCaptureAttempts===1)
      assert.equal(readinessChecks,2)
      assert.deepEqual(voice,[],'Denied capture cannot open the provider relay')

      // Simulate an actually clipped/hidden notice. A Chat tap must still
      // open the guide, but may not grant voice until the guide discloses it.
      await page.goto(origin+'/en/coaching/sessions?coach='+personaId,{waitUntil:'domcontentloaded',timeout:90000})
      await profileDisclosure.waitFor({state:'visible'})
      await profileDisclosure.evaluate(element=>{element.style.visibility='hidden'})
      const beforeHidden=readinessChecks
      await smartChat.click()
      await dock.waitFor()
      const fallbackPlay=smartGuide.getByRole('button',{name:'Start live conversation',exact:true})
      await fallbackPlay.waitFor({state:'visible'})
      assert.equal(readinessChecks,beforeHidden,'Hidden portrait disclosure cannot authorize a voice connection')
      assert.equal(await page.evaluate(()=>window.__hhCaptureAttempts),0)
      assert.equal(await smartGuide.locator('[data-coach-first-screen-suggestions]').count(),0,'Idle fallback does not show premature hints')
      const fallbackId=await fallbackPlay.getAttribute('aria-describedby')
      assert.ok(fallbackId)
      assert.ok(await smartGuide.locator('[id='+JSON.stringify(fallbackId)+']').isVisible())
      await fallbackPlay.click()
      await page.waitForFunction(()=>window.__hhCaptureAttempts===1)
      assert.equal(readinessChecks,beforeHidden+1,'Explicit disclosed fallback Play authorizes exactly one preflight')
      assert.deepEqual(voice,[],'Denied fallback capture cannot open the provider relay')
    }
    if(routeLocale===locale&&!explicit){
      await verifyDirectCoachingGuestEntry(browser,origin,locale)
    }
    if(!explicit)await verifyNewYearGuidedJourney(browser,origin,locale)
    return tuple
  } catch(error) {
    // Preserve the actual failed synthetic document before context cleanup.
    // The existing Design Guard artifact step already uploads this directory.
    if(page&&!page.isClosed()){
      const output=resolve(process.env.HH_DESIGN_ARTIFACTS||'artifacts/my-coach-design')
      const id=['greeting-failure',routeLocale,locale,explicit?'explicit':'default'].join('-')
      await mkdir(output,{recursive:true}).then(()=>Promise.allSettled([
        page.screenshot({path:resolve(output,id+'.png'),animations:'disabled',caret:'hide',timeout:5000}),
        page.content().then(html=>writeFile(resolve(output,id+'.html'),html)),
        writeFile(resolve(output,id+'.json'),JSON.stringify({
          locale,routeLocale,explicit,url:page.url(),error:{name:error?.name,message:error?.message,stack:error?.stack},
          requests,starts,voice,errors,
        },null,2)+'\n'),
      ])).catch(()=>{})
    }
    throw error
  } finally {
    releaseRecording()
    await context.close()
  }
}
